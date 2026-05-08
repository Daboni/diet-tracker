**Current strengths**

- The current exercise data model is intentionally minimal: [`src/types.ts` line 11](/Users/jangdabin/diet-tracker/src/types.ts#L11) stores `id`, `name`, required `duration`, and optional `memo`. Daily exercise entries are just an array saved under a date-scoped localStorage key in [`src/storage.ts` line 28](/Users/jangdabin/diet-tracker/src/storage.ts#L28). That keeps retrieval and persistence simple.
- The form is fast for cardio-style logging. In [`src/components/ExerciseLog.tsx` line 48](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L48), the user only needs name + minutes, with optional memo and a single `Add` action. For personal daily use on mobile, that low field count is a real strength.
- The current UX has a few good properties worth preserving:
  - Exercise lives directly on the main “Today” screen with no extra navigation beyond the existing tab structure in [`src/App.tsx` line 71](/Users/jangdabin/diet-tracker/src/App.tsx#L71).
  - Entries append immediately to a visible list and update a simple total minutes summary in [`src/components/ExerciseLog.tsx` line 43](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L43).
  - Inputs and delete actions are reasonably touch-friendly because the app uses 16px inputs and a 44px-tall delete target in [`src/index.css` line 119](/Users/jangdabin/diet-tracker/src/index.css#L119) and [`src/index.css` line 239](/Users/jangdabin/diet-tracker/src/index.css#L239).
  - Date scoping is automatic, and the app reloads by current day in [`src/App.tsx` line 51](/Users/jangdabin/diet-tracker/src/App.tsx#L51), which matches a daily habit tracker.

**Current limitations**

- The data shape is duration-first, not exercise-type-first. There is no `type`, no cardio-specific fields like distance, and no strength-specific fields like sets/reps/weight. That means strength logging cannot be represented structurally at all.
- `duration` is required for every entry in [`src/components/ExerciseLog.tsx` line 17](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L17). That fits walking/running/cycling, but it makes common strength entries awkward because many strength logs care more about sets/reps/load than minutes.
- `memo` is the only flexible field. If strength support is added without changing the model, users would have to type things like `3x5 80kg` manually each time, which is slow, inconsistent, and hard to scan later.
- The list UI only presents one compact metric on the right: `{duration} min` in [`src/components/ExerciseLog.tsx` line 86](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L86). There is no list pattern yet for showing different metric types per exercise.
- The total summary is also single-metric: total minutes. That is meaningful for cardio, but not a universal summary for mixed exercise logging.
- Validation is silent. If `name` is empty or minutes are invalid, `handleAdd` just returns in [`src/components/ExerciseLog.tsx` line 18](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L18). That keeps the UI clean, but it can also make failures feel confusing.
- There is no edit flow, duplicate/recent picker, or prefill shortcut for exercise. Food already has a “Recent” shortcut in [`src/components/FoodLog.tsx` line 52](/Users/jangdabin/diet-tracker/src/components/FoodLog.tsx#L52), so exercise currently requires full re-entry every time.

**Risks to avoid**

- Avoid making exercise logging branch into a heavy multi-step flow before the user can enter anything. Extra taps to choose a mode, sub-mode, template, and metric will hurt daily mobile use.
- Avoid requiring all users to see all possible cardio and strength fields at once. A large universal form will feel slower than the current experience.
- Avoid forcing strength logging into free-text memo only. That preserves simplicity short-term but makes repeated logging inconsistent and annoying.
- Avoid turning a single exercise entry into a full workout-builder with many nested set rows by default. That is powerful, but it is much slower on a phone.
- Avoid losing the current “open app, enter, add, done” pattern. The present form is valuable because it is local, direct, and visible on the Today screen.
- Avoid summaries that try to normalize cardio and strength into one misleading total. “Total minutes” is clear today; a mixed-mode replacement should not become vague or noisy.

**Design constraints for the next sprint**

- Keep the exercise feature on the existing Today screen and preserve the single-card mental model in [`src/components/ExerciseLog.tsx`](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx).
- Preserve a fast path for duration-based cardio: name + one key metric + add. Cardio should not get slower just because strength is added.
- Support both cardio and strength with a small structured core, not memo-only parsing.
- The next data shape needs an explicit exercise kind/type so the form and row display can vary predictably.
- The next form should reveal only the minimum required fields for the chosen type. Mobile-first means low field count, large tap targets, and no dense grid unless necessary.
- The list row must keep being compact and scannable. A mixed exercise list should still let the user understand an entry in one line or one line plus a small secondary line.
- Daily use should optimize for repeat entry. Any design that makes repeated exercises require full retyping will regress the experience.
- Keep storage and interaction local/simple. Current exercise persistence is straightforward and working in [`src/storage.ts` line 34](/Users/jangdabin/diet-tracker/src/storage.ts#L34); the next sprint should not add complexity that fights the app’s lightweight nature.
- Keep delete simple and immediate. For personal logging, quick correction matters more than heavy confirmation flows.

**Manual test steps**

1. Run `npm run dev`, open the app in a mobile viewport, and stay on the `Today` tab.
2. Inspect the exercise card layout: confirm the first row is `Exercise name` + `min`, and the second row is `Memo (optional)` + `Add`.
3. Try adding a normal cardio entry like `Walk`, `30`, optional memo. Confirm it appears immediately and total minutes updates.
4. Try invalid adds: empty name, blank minutes, `0`, negative number, and non-numeric input. Confirm nothing is added and note that failure is silent.
5. Press Enter from each field instead of tapping `Add`. Confirm keyboard submission behavior is consistent.
6. Add two exercise entries and verify ordering is append-only, not grouped or sorted.
7. Add a long exercise name and a long memo. Check whether the row stays readable on a narrow screen and whether text truncation makes important info disappear.
8. Delete one entry and confirm the list and total minutes update immediately.
9. Refresh the page and confirm exercise entries persist for the same date.
10. Compare exercise with food logging: note that food has recent-item shortcuts but exercise does not, which affects repeat-entry speed.
11. Try imagining a strength log in the current form, such as squat `3x5 80kg`. Record exactly where that information would have to go today and how much typing it requires.
12. If possible, leave the app open across a date change or change the device date in a test environment and confirm the app reloads the new day’s exercise list via the date rollover logic in [`src/App.tsx` line 30](/Users/jangdabin/diet-tracker/src/App.tsx#L30).

Build passed. Lint also passed with two warnings, but they are outside the exercise flow.