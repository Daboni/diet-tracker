**Status**

`npm run build` passed. `npm run lint` passed with 3 non-blocking `useMemo` dependency warnings. `npm run dev -- --host 127.0.0.1 --port 4173` started successfully.

I could not directly drive the browser UI in this sandbox, so the issues below are based on code-path review and local runtime/build inspection, not full automated UI interaction.

1. issue: Tapping a recent exercise chip can carry over hidden draft state and log sets under the wrong exercise name or type. Relevant code: [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L44), [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L147)
why it matters: This is a real state bug. If a user has strength sets drafted and then taps a recent chip, the name/type changes but the drafted sets are not reset, so the next log can save the old sets under a different exercise. That makes daily logging error-prone and slow to correct.
likely root cause: Recent-chip clicks call `setName` and sometimes `setType` directly instead of using the existing `switchType()` reset path.
smallest safe fix: Route recent-chip type changes through `switchType(r.type)` and clear draft-only fields before applying the prefilled name.
how to verify manually: Start a strength draft with 2 sets for Exercise A, tap a recent chip for Exercise B, then log. Confirm the app does not keep A’s pending sets under B and that hidden cardio/strength draft state is cleared consistently.

2. issue: Recent exercise chips do not stay in sync across tabs when another tab writes exercise data. Relevant code: [App.tsx](/Users/jangdabin/diet-tracker/src/App.tsx#L79), [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L42)
why it matters: This is a localStorage consistency problem. Food recents are refreshed on cross-tab writes, but exercise recents are not. A user logging in two tabs can see stale exercise shortcuts and lose the speed benefit of recents.
likely root cause: `App` bumps `recentsVersion` only for `food_` storage events. `ExerciseLog` recomputes recents only from current `entries`, so writes to other dates or other tabs do not refresh the recent exercise list.
smallest safe fix: Add an exercise recents version counter driven by `exercise_` storage events and pass it into `ExerciseLog`, or recompute recent exercises on an explicit storage-triggered state bump.
how to verify manually: Open two tabs. In tab A, view the log page. In tab B, add a new exercise on today’s date. Return to tab A and confirm the recent exercise chips update without reload.

3. issue: Strength entries merge by exact case-sensitive name, which can create duplicate records for the same exercise. Relevant code: [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L82), [storage.ts](/Users/jangdabin/diet-tracker/src/storage.ts#L63)
why it matters: This creates data inconsistency inside a single day. `Bench Press` and `bench press` become separate strength entries, while recent-item deduping is case-insensitive. That makes history and recents disagree and slows logging cleanup.
likely root cause: Merge logic compares `e.name === trimmedName`, but recent-entry deduping normalizes with `toLowerCase()`.
smallest safe fix: Normalize both sides when finding an existing strength entry, using trimmed lowercase comparison.
how to verify manually: Log a strength entry as `Bench Press`, then log more sets as `bench press`. Confirm the app appends sets to the existing entry instead of creating a second one.

4. issue: Long strength summaries are likely to overflow or become unreadable on narrow mobile screens. Relevant code: [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L16), [ExerciseLog.tsx](/Users/jangdabin/diet-tracker/src/components/ExerciseLog.tsx#L260), [index.css](/Users/jangdabin/diet-tracker/src/index.css#L230), [index.css](/Users/jangdabin/diet-tracker/src/index.css#L255)
why it matters: Mobile usability is a core path here. A long summary like multiple heavy sets sits in the right-hand meta area, which is non-shrinking and non-wrapping, so it can crowd out the exercise name or push layout awkwardly.
likely root cause: `.entry-right` uses `flex-shrink: 0`, and the strength summary is rendered inline in that area instead of below the title.
smallest safe fix: Allow the summary/meta to wrap or move the strength summary onto its own line under the exercise name for small widths.
how to verify manually: On a phone-sized viewport, log a strength entry with 5-6 sets and long values. Confirm the row stays readable, does not clip text, and keeps the delete button accessible.

If you want, I can do a second pass focused only on manual test cases and a prioritized checklist for phone-sized verification.