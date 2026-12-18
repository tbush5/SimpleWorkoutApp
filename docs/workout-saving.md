# How workouts are saved

The app stores a local library of reusable workouts. It has no accounts, server API, or cross-device sync.
Each installation or browser origin has its own library. Clearing app or browser data can erase it.

## From editor to storage

1. `src/workouts/WorkoutEditor.tsx` holds the draft in memory. The workout and every exercise need a name.
   Other fields are optional. Closing the app before saving can lose the draft.
2. `src/workouts/model.ts` validates exercises and converts the draft into saved records. It preserves the
   exercise order and excludes drag identifiers, collapsed states, hidden values and inactive exercise modes.
3. `src/storage/workoutRepository.ts` reads the latest library, checks its structure, gives the new workout
   an ID, and writes the entire updated array as JSON, newest workout first. A fresh installation starts
   empty. The example workouts in `tests/fixtures` are only test data.
4. The editor closes only after the write succeeds. A save error leaves the draft open for retry.
   Invalid library data stops a save so it cannot silently replace existing records with an empty list.

## Platform storage

| Platform | Location | Failure handling |
| --- | --- | --- |
| Android and iOS | Expo app documents directory, `workouts-v1.json` | Write and read back a pending file, move the current file to `workouts-v1.previous.json`, then move the pending file into place. If the primary file is missing, load the previous snapshot. |
| Web | Browser localStorage key `block-it.workouts.v1` | Replace the value in one operation. A blocked or full store can prevent saving. |

The native snapshot is on the same device. It cannot recover an uninstall or a cleared app directory.
An unreadable primary file triggers an error instead of automatically reverting to an older library.
Writes are synchronous and intended for a small library. Concurrent edits across browser tabs can conflict.

## Data conventions

- Standard exercises use `sets`, `reps`, and `weight`. Split exercises use ordered `setReps` and `setWeights` arrays.
- Numeric inputs are strings. An empty string means no value was entered. `BW` means body weight.
- Drop Set and Super Set arrays use the same set indexes. A removed row uses `null` so later sets keep their positions.
- Cardio uses `mode: 'cardio'`, `minutes`, and `miles`.

Run `npm test` to check conversion, validation, ordering, older records, and simulated storage failures.
Run `npx tsc --noEmit` to check TypeScript. For a device check, save a mixed workout, close the app,
reopen it, and verify the exercise order and individual set values.
