import asyncio
import re
import subprocess
import sys
from pathlib import Path
import argparse
from claude_agent_sdk import query, ClaudeAgentOptions

ROOT = Path(__file__).resolve().parent.parent
PROMPT_FILE = ROOT / "scripts" / "codex_review_prompt.txt"
AI_DIR = ROOT / ".ai"
REVIEW_FILE = AI_DIR / "latest_codex_review.md"
FILTERED_REVIEW_FILE = AI_DIR / "latest_filtered_review.md"
CLAUDE_LOG_FILE = AI_DIR / "latest_claude_run.log"

def load_filtered_review() -> str:
    if not FILTERED_REVIEW_FILE.exists():
        raise FileNotFoundError(
            f"Filtered review not found: {FILTERED_REVIEW_FILE}\n"
            "Run review mode first or use --mode all."
        )
    return FILTERED_REVIEW_FILE.read_text(encoding="utf-8").strip()

def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--mode",
        choices=["all", "review", "fix"],
        default="all",
        help="all: run review + fix, review: run Codex review/filter only, fix: run Claude fix from saved filtered review",
    )
    return parser.parse_args()

def safe_confirm(prompt: str, default: bool = False) -> bool:
    suffix = "[Y/n]" if default else "[y/N]"

    while True:
        try:
            raw = input(f"{prompt} {suffix}: ")
        except UnicodeDecodeError:
            print("\nInput decoding failed. Please type plain ASCII only: y or n")
            continue
        except EOFError:
            print("\nNo input received. Using default.")
            return default
        except KeyboardInterrupt:
            print("\nCancelled by user.")
            return False

        if raw is None:
            return default

        value = raw.strip().lower()

        if value == "":
            return default
        if value in {"y", "yes"}:
            return True
        if value in {"n", "no"}:
            return False

        print("Please enter y or n.")

def run_codex_review() -> str:
    prompt = PROMPT_FILE.read_text(encoding="utf-8")

    result = subprocess.run(
        ["codex", "exec", "--skip-git-repo-check", prompt],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )

    if result.returncode != 0:
        raise RuntimeError(
            f"Codex review failed.\nSTDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
        )

    review = result.stdout.strip()
    AI_DIR.mkdir(parents=True, exist_ok=True)
    REVIEW_FILE.write_text(review, encoding="utf-8")
    return review


def normalize_issue_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    return text


def classify_priority(issue_block: str) -> str:
    block = issue_block.lower()

    high_keywords = [
        "regression",
        "stale state",
        "date change",
        "midnight",
        "wrong day",
        "lint",
        "build",
        "crash",
        "corrupt",
        "fails safe",
        "not update immediately",
        "data accuracy",
    ]

    medium_keywords = [
        "usability",
        "slow",
        "friction",
        "tap target",
        "summary missing",
        "optional",
        "visual bug",
    ]

    if any(keyword in block for keyword in high_keywords):
        return "high"
    if any(keyword in block for keyword in medium_keywords):
        return "medium"
    return "low"


def should_fix_now(issue_block: str) -> bool:
    block = issue_block.lower()

    now_keywords = [
        "lint",
        "build",
        "regression",
        "midnight",
        "today",
        "date change",
        "stale state",
        "not update immediately",
        "wrong day",
        "data accuracy",
        "fail safe",
        "crash",
    ]
    later_keywords = [
        "nice to have",
        "cosmetic",
        "refactor",
        "cleanup",
        "duplication",
        "low risk",
        "later",
    ]

    if any(keyword in block for keyword in later_keywords):
        return False
    return any(keyword in block for keyword in now_keywords)


def extract_issue_blocks(review: str) -> list[str]:
    """
    Splits markdown-ish review text into issue blocks.
    Assumes issues start with '- issue' or numbered/heading issue sections.
    """
    lines = review.splitlines()
    blocks: list[list[str]] = []
    current: list[str] = []

    for line in lines:
        stripped = line.strip()

        if stripped.startswith("- issue") or stripped.startswith("### ") or stripped.startswith("## "):
            if current:
                blocks.append(current)
                current = []
        if stripped:
            current.append(line)

    if current:
        blocks.append(current)

    joined_blocks = ["\n".join(block).strip() for block in blocks if block]
    return joined_blocks


def extract_manual_test_section(review: str) -> str:
    match = re.search(
        r"(manual test steps.*)$",
        review,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if match:
        return match.group(1).strip()
    return ""


def summarize_issue_block(issue_block: str) -> dict[str, str]:
    def find_field(name: str) -> str:
        pattern = rf"- {re.escape(name)}\s*(.*?)(?=\n- [a-z].*|\Z)"
        match = re.search(pattern, issue_block, flags=re.IGNORECASE | re.DOTALL)
        if not match:
            return ""
        return normalize_issue_text(match.group(1))

    issue = find_field("issue")
    why = find_field("why it matters")
    cause = find_field("likely root cause")
    fix = find_field("smallest safe fix")

    if not issue:
        first_line = issue_block.splitlines()[0].strip()
        issue = normalize_issue_text(first_line)

    return {
        "issue": issue,
        "why": why,
        "cause": cause,
        "fix": fix,
        "priority": classify_priority(issue_block),
        "fix_now": "yes" if should_fix_now(issue_block) else "no",
    }


def filter_review(review: str) -> str:
    blocks = extract_issue_blocks(review)
    issues = [summarize_issue_block(block) for block in blocks]

    # Keep only actionable issues
    actionable = [
        issue for issue in issues
        if issue["issue"] and issue["fix"] and issue["fix_now"] == "yes"
    ]

    # Sort by priority
    priority_order = {"high": 0, "medium": 1, "low": 2}
    actionable.sort(key=lambda x: priority_order.get(x["priority"], 99))

    manual_tests = extract_manual_test_section(review)

    parts: list[str] = []
    parts.append("# Filtered Codex Review")
    parts.append("")
    parts.append("## Fix Now")
    parts.append("")

    if not actionable:
        parts.append("- No high-confidence fix-now items were extracted.")
    else:
        for idx, item in enumerate(actionable, start=1):
            parts.append(f"### {idx}. {item['issue']}")
            parts.append(f"- Priority: {item['priority']}")
            if item["why"]:
                parts.append(f"- Why it matters: {item['why']}")
            if item["cause"]:
                parts.append(f"- Likely root cause: {item['cause']}")
            parts.append(f"- Smallest safe fix: {item['fix']}")
            parts.append("")

    if manual_tests:
        parts.append("## Manual Test Steps")
        parts.append("")
        parts.append(manual_tests)

    filtered = "\n".join(parts).strip()
    FILTERED_REVIEW_FILE.write_text(filtered, encoding="utf-8")
    return filtered


def build_claude_prompt(filtered_review: str) -> str:
    return f"""
Read the repository and the filtered Codex review below.

Your task:
- implement only the "Fix Now" items
- keep implementation minimal
- do not refactor unrelated code
- preserve current UX patterns unless necessary
- after changes, run npm run lint and npm run build
- summarize what changed
- provide manual test steps

Important:
- ignore non-actionable observations
- ignore cosmetic cleanup unless required to complete a fix
- prefer the smallest safe fix over broader restructuring

Filtered Codex review:
{filtered_review}
""".strip()


async def run_claude_fix(filtered_review: str) -> None:
    prompt = build_claude_prompt(filtered_review)

    options = ClaudeAgentOptions(
        allowed_tools=["Read", "Edit", "Write", "Bash"],
        setting_sources=["project"],
    )

    full_log_parts: list[str] = []
    printed_texts: set[str] = set()

    async for message in query(prompt=prompt, options=options):
        full_log_parts.append(repr(message))

        content = getattr(message, "content", None)
        if not content:
            continue

        for block in content:
            text = getattr(block, "text", None)
            if text and text not in printed_texts:
                print(text)
                printed_texts.add(text)

    CLAUDE_LOG_FILE.write_text("\n\n".join(full_log_parts), encoding="utf-8")


async def main():
    args = parse_args()

    if args.mode in {"all", "review"}:
        print("== Running Codex review ==")
        review = run_codex_review()
        print(f"== Codex review saved to {REVIEW_FILE} ==")

        if not review:
            print("No review output received. Stopping.")
            return

        print("== Filtering review ==")
        filtered_review = filter_review(review)
        print(f"== Filtered review saved to {FILTERED_REVIEW_FILE} ==")
    else:
        print("== Loading existing filtered review ==")
        filtered_review = load_filtered_review()
        print(f"== Loaded filtered review from {FILTERED_REVIEW_FILE} ==")

    if args.mode == "review":
        print("== Review-only mode complete ==")
        return

    print("\n== Filtered review preview ==")
    print(filtered_review)

    confirm = safe_confirm("Apply these fixes with Claude?", default=False)
    if not confirm:
        print("Stopped before Claude fix pass.")
        return

    try:
        print("== Running Claude fix pass ==")
        await run_claude_fix(filtered_review)
    except Exception as e:
        error_file = AI_DIR / "latest_claude_error.log"
        error_file.write_text(str(e), encoding="utf-8")
        print(f"Claude fix pass failed: {e}")
        print(f"Error log saved to {error_file}")
        print("You can retry with --mode fix")
        return

    print(f"== Claude raw log saved to {CLAUDE_LOG_FILE} ==")
    print("== Done ==")
    print("== Running Codex review ==")
    review = run_codex_review()
    print(f"== Codex review saved to {REVIEW_FILE} ==")

    if not review:
        print("No review output received. Stopping.")
        return

    print("== Filtering review ==")
    filtered_review = filter_review(review)
    print(f"== Filtered review saved to {FILTERED_REVIEW_FILE} ==")

    print(filtered_review)
    confirm = safe_confirm("Apply these fixes with Claude?", default=False)
    if not confirm:
        print("Stopped before Claude fix pass.")
        return

    print("== Running Claude fix pass ==")
    await run_claude_fix(filtered_review)
    print(f"== Claude raw log saved to {CLAUDE_LOG_FILE} ==")
    print("== Done ==")


if __name__ == "__main__":
    asyncio.run(main())