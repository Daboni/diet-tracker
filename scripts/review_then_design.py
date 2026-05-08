import asyncio
import subprocess
from pathlib import Path

from claude_agent_sdk import query, ClaudeAgentOptions

ROOT = Path(__file__).resolve().parent.parent
AI_DIR = ROOT / ".ai"

CODEX_PROMPT_FILE = ROOT / "scripts" / "codex_exercise_design_review_prompt.txt"
CODEX_REVIEW_FILE = AI_DIR / "latest_codex_exercise_review.md"
DESIGN_FILE = AI_DIR / "latest_exercise_design.md"
RAW_LOG_FILE = AI_DIR / "latest_exercise_design_raw.log"


def run_codex_review() -> str:
    prompt = CODEX_PROMPT_FILE.read_text(encoding="utf-8")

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
    CODEX_REVIEW_FILE.write_text(review, encoding="utf-8")
    return review


def build_claude_prompt(codex_review: str) -> str:
    return f"""
Read the repository and the Codex review below.

Do not implement anything.
Do not edit files.
Do not propose backend/auth.
Do not overengineer.

I want a design proposal for improving exercise logging.

Goal:
Support both cardio and strength training in a simple, mobile-friendly, low-friction way.

Requirements:
- cardio workouts where duration matters
- strength workouts where sets, reps, and weight matter
- keep input fast and simple
- preserve the app's current lightweight feel
- localStorage only

Please provide:

1. Recommended data model
2. Recommended form UI
3. How the form should change based on exercise type
4. What should remain optional
5. What should be avoided to keep logging fast
6. Tradeoffs of the design
7. Smallest safe implementation plan for the next sprint

Codex review:
{codex_review}
""".strip()


async def run_claude_design(codex_review: str) -> str:
    prompt = build_claude_prompt(codex_review)

    options = ClaudeAgentOptions(
        allowed_tools=["Read", "Bash"],
        setting_sources=["project"],
    )

    raw_parts: list[str] = []
    text_parts: list[str] = []
    seen: set[str] = set()

    async for message in query(prompt=prompt, options=options):
        raw_parts.append(repr(message))

        content = getattr(message, "content", None)
        if not content:
            continue

        for block in content:
            text = getattr(block, "text", None)
            if text and text not in seen:
                print(text)
                text_parts.append(text)
                seen.add(text)

    raw_text = "\n\n".join(raw_parts)
    final_text = "\n\n".join(text_parts).strip()

    RAW_LOG_FILE.write_text(raw_text, encoding="utf-8")
    DESIGN_FILE.write_text(final_text, encoding="utf-8")

    return final_text


async def main():
    print("== Running Codex exercise design review ==")
    codex_review = run_codex_review()
    print(f"== Codex review saved to {CODEX_REVIEW_FILE} ==")

    if not codex_review:
        print("No Codex review output received. Stopping.")
        return

    print("== Running Claude design pass ==")
    design = await run_claude_design(codex_review)
    print(f"== Design proposal saved to {DESIGN_FILE} ==")
    print(f"== Raw log saved to {RAW_LOG_FILE} ==")

    if not design:
        print("No design output received.")
        return

    print("== Done ==")


if __name__ == "__main__":
    asyncio.run(main())