Let me read the relevant files before writing the proposal.

---

## Exercise Logging Design Proposal

---

### 1. Recommended data model

The core change is adding an explicit `type` discriminant, then making the metric fields type-specific rather than universal. The current `duration` field does not go away — it stays as the cardio metric — but it becomes optional at the type level, with strength getting its own fields.

```ts
// types.ts

export type ExerciseType = 'cardio' | 'strength'

export interface ExerciseEntry {
  id: string
  name: string
  type: ExerciseType

  // cardio only
  duration?: number   // minutes

  // strength only
  sets?: number
  reps?: number
  weight?: number     // kg or lb — user's choice, not stored as a unit

  memo?: string
}
```

**Why this shape:**

- `type` is the discriminant that drives both the form and the list row. Everything else flows from it.
- No nested union types or sub-arrays. A single flat object stays easy to serialize into localStorage using the existing `saveExerciseEntries` / `getExerciseEntries` pattern in `storage.ts` — no migration logic is needed beyond handling the new optional fields gracefully on old entries (they will simply be `undefined`).
- `sets`, `reps`, and `weight` are all optional on the interface. This means a strength entry like "pull-ups 3×10" can omit weight entirely, and a rough log like "bench" can omit reps if the user just wants to mark it done.
- `memo` is preserved for both types. It remains the escape hatch — useful for noting effort level, side notes, or anything the structured fields don't cover.
- No distance field in this sprint. Distance matters for running/cycling, but it adds a third cardio sub-type decision. Defer it. Memo handles "5 km" fine for now.

---

### 2. Recommended form UI

The form stays inside `ExerciseLog.tsx` on the Today screen — no new tabs, no modal, no navigation. The card gains one small segmented control at the top that switches between **Cardio** and **Strength**. Everything else adapts below it.

```
┌─────────────────────────────────────┐
│ Exercise                            │
│                                     │
│  [  Cardio  ] [  Strength  ]        │  ← type toggle, persists last choice
│                                     │
│  [  Exercise name      ] [  min  ]  │  ← cardio form
│  [  Memo (optional)    ] [  Add  ]  │
│                                     │
└─────────────────────────────────────┘
```

```
┌─────────────────────────────────────┐
│ Exercise                            │
│                                     │
│  [  Cardio  ] [  Strength  ]        │
│                                     │
│  [  Exercise name   ] [sets] [reps] │  ← strength form
│  [  Weight (kg)     ] [  Add  ]     │
└─────────────────────────────────────┘
```

**Segmented control details:**

- Two pill-shaped buttons, full-width of the form, styled like the tab strip already in the app.
- The selected state uses a simple background highlight — no icons, no labels beyond "Cardio" and "Strength".
- The last-used type is remembered in component state and optionally in `localStorage` under a non-date-scoped key like `exercise_default_type` so it survives page reloads. Most users will default to one type most of the time.

**Field layout for cardio (identical to today):**

```
Row 1: [name — grows] [min — short]
Row 2: [memo — grows] [Add]
```

**Field layout for strength:**

```
Row 1: [name — grows] [sets — narrow] [reps — narrow]
Row 2: [weight — medium, kg] [Add]
```

`sets` and `reps` use the same `input-short` class as `min` does today. `weight` is a slightly wider numeric input. The Add button stays anchored to the second row's trailing edge, just like the current form and FoodLog.

---

### 3. How the form changes based on exercise type

The toggle is the only user action that changes what fields are visible. There are no conditional reveals within a type — once you pick Cardio you see the cardio fields; once you pick Strength you see the strength fields. No progressive disclosure within a type in this sprint.

| State | Visible required fields | Visible optional fields |
|---|---|---|
| Cardio selected | name, duration (min) | memo |
| Strength selected | name | sets, reps, weight, memo |

For strength, `name` is the only truly required field to submit. Sets/reps/weight are all optional (see section 4). That means a quick log is still just: type name → tap Add. The form never blocks on partially-structured strength data.

When the user switches types, the fields clear. Keeping stale `min` values in the strength form (or vice versa) would cause confusing submits. Name can optionally be preserved across a type switch since it doesn't conflict — but clearing everything is simpler and avoids bugs.

---

### 4. What should remain optional

**For cardio:** only `duration` is required alongside `name`. Memo stays optional as it is today.

**For strength:** everything except `name` is optional. This is the most important design decision in the whole proposal.

- A user logging "pull-ups" doesn't always know their reps in advance, or may not care to log weight.
- Making sets/reps/weight all optional means the strength form degrades gracefully to "name + Add" — still faster than free-text memo, still structured in storage.
- Users who log all three fields get full structure. Users who log none get a minimal name-only record. Both are valid.

**`memo` is optional for both types.** It should not appear in the list row unless populated, same as the current behavior for the existing memo field.

---

### 5. What should be avoided to keep logging fast

**Avoid a type-selection step that precedes the name field.** The toggle should be at the top of the card and pre-set to the last-used type. The user should be able to open the app and start typing a name immediately, with the correct form already showing.

**Avoid requiring all strength fields before the Add button becomes active.** Any validation that blocks submission until sets + reps + weight are all filled will slow down partial logs and discourage use.

**Avoid clearing the type selection on Add.** After adding a cardio entry, the form should reset the name/duration/memo fields but stay on Cardio. After adding a strength entry, stay on Strength. The user is likely logging the same type repeatedly in one session.

**Avoid a nested set-builder UI.** Logging "3 sets of squats" as three separate rows in a structured set-table is powerful but slow. One flat entry with sets/reps/weight is 90% of the value at 10% of the complexity. A multi-set builder can be a future sprint feature.

**Avoid renaming or restructuring `saveExerciseEntries` / `getExerciseEntries`.** The storage layer is already the right shape. New fields serialize naturally into the existing JSON array under `exercise_YYYY-MM-DD`.

**Avoid a different summary strategy for this sprint.** The total-minutes line is meaningful for cardio. Rather than trying to unify cardio and strength into one metric, show separate summaries per type only when entries of that type exist. More on this in the tradeoffs section.

---

### 6. Tradeoffs of the design

**Flat optional fields vs. strict union types**

The proposed model uses a single flat interface rather than a discriminated union (`CardioEntry | StrengthEntry`). A union would be more type-safe: TypeScript could enforce that `duration` is only present on cardio entries. But it adds complexity to storage (type narrowing on read), to the list render (type guards on each entry), and to future migrations. For a personal localStorage app, the flat optional model is a better fit. The `type` field is the discriminant in practice, even if TypeScript doesn't enforce it strictly.

**Optional strength fields vs. requiring at least sets**

Making all strength fields optional means some entries are just a name. This is intentional: a name-only strength entry still beats a memo string like `"squat"` because it's tagged as strength, appears in a strength-style list row, and doesn't require any parsing. The tradeoff is that the data can be sparse. For personal use this is fine — the user knows what they logged.

**Single summary line per type vs. unified total**

Showing `{n} min cardio · {m} sets strength` risks being noisy on days with mixed logs. The safer option for this sprint is: show the cardio total only when cardio entries exist, and show a count-only summary for strength (`3 strength entries`). This avoids inventing a fake unified metric while still giving a glanceable daily summary.

**No recent-exercise shortcut in this sprint**

`FoodLog.tsx` has a recent-items chip row via `getRecentFoodEntries`. Exercise doesn't. This is an existing gap that the Codex review correctly flags. Adding a `getRecentExerciseEntries` helper to `storage.ts` would be a natural companion to this sprint — but it should be treated as optional scope, not a blocker, to keep the sprint small. If added, it would work identically to the food version: scan the last 7 days, deduplicate by lowercase name, surface the 6–8 most recent exercises as chips that prefill the form including type.

**Type toggle persistence**

Remembering the last-used type in localStorage (`exercise_default_type`) makes the app feel smarter for a user who mostly logs one type. The tradeoff is a very minor storage write on every toggle. This is negligible in practice and worth doing.

---

### 7. Smallest safe implementation plan for the next sprint

This is scoped to what can be done without breaking the existing cardio flow and without touching unrelated files.

**Step 1 — Update `types.ts`**

Add `ExerciseType`, add `type` to `ExerciseEntry`, make `duration` optional, add `sets?`, `reps?`, `weight?`. No changes to `FoodEntry` or any other type.

**Step 2 — No changes needed to `storage.ts`**

`saveExerciseEntries` and `getExerciseEntries` are already generic. New fields serialize automatically. Old entries without `type` will read back with `type: undefined` — the component should default those to `'cardio'` at render time to preserve backward compatibility.

**Step 3 — Rewrite `ExerciseLog.tsx`**

This is the only component that changes.

- Add a `type` state variable defaulting to `'cardio'` (or loaded from `localStorage`).
- Add a two-button segmented control that sets `type`.
- Keep the existing cardio form rows exactly as they are today, conditioned on `type === 'cardio'`.
- Add a new strength form conditioned on `type === 'strength'`: name + sets + reps on row 1, weight + Add on row 2.
- Update `handleAdd` to build the correct entry shape based on `type`.
- Update validation: cardio still requires `name` + positive `duration`. Strength requires only `name`.
- Update the list row to show `{duration} min` for cardio entries, and `{sets}×{reps} @ {weight}kg` (with graceful omission of missing fields) for strength entries.
- Update the summary: keep `{n} min total` for cardio; add `{m} exercises` for strength (or omit if zero).

**Step 4 — Smoke test**

Following the manual test steps in the Codex review:
- Existing cardio entries from before the sprint should still display correctly (backward compat via `type` defaulting to `'cardio'`).
- New cardio entries should behave identically to the current form.
- New strength entries should save and restore all populated fields.
- Entries with partial strength data (name only, or name + sets only) should display without errors.
- The type toggle should persist across a page reload.

**Out of scope for this sprint:** recent-exercise chips, distance field, multi-set builder, edit flow, unit selection (kg vs lb).

---

**Summary of what changes and what doesn't:**

| | Changes | Stays the same |
|---|---|---|
| `types.ts` | ✅ Add `type`, make `duration` optional, add strength fields | `FoodEntry` untouched |
| `storage.ts` | ✅ None needed | All read/write functions unchanged |
| `ExerciseLog.tsx` | ✅ Type toggle + conditional form rows + updated list row | Card placement, Add/Delete pattern, enter-to-submit |
| `App.tsx` | ✅ None needed | Tab structure, date scoping, all other logs |
| `index.css` | ✅ Minor: segmented control styles only | All existing classes untouched |