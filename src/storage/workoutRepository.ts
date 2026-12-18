import type { Exercise, Routine } from '../workouts/model';
import type { WorkoutIcon } from '../workouts/WorkoutIconPicker';
import { readWorkouts, writeWorkouts } from './workouts';

function isExercise(value: unknown): value is Exercise {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.name === 'string' &&
    ['sets', 'reps', 'weight', 'minutes', 'miles', 'supersetName'].every(
      (key) => item[key] === undefined || typeof item[key] === 'string',
    ) &&
    ['setWeights', 'setReps', 'dropSet', 'dropSetReps', 'superset', 'supersetReps'].every((key) => {
      const values = item[key];
      return (
        values === undefined ||
        (Array.isArray(values) && values.every((entry) => entry === null || typeof entry === 'string'))
      );
    })
  );
}

export function loadWorkouts(): Routine[] {
  const data: unknown = JSON.parse(readWorkouts());
  if (
    !Array.isArray(data) ||
    !data.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Array.isArray(item.exercises) &&
        item.exercises.every(isExercise),
    )
  )
    throw new Error('Unrecognized workout data');
  return data;
}

export function saveWorkout(name: string, exercises: Exercise[], planId?: string, icon?: WorkoutIcon): Routine[] {
  if (!name.trim() || !exercises.length || exercises.some((item) => !item.name.trim())) {
    throw new Error('A workout and its exercises need names');
  }
  // Re-read so edits preserve other saved plans and their order.
  const previous = loadWorkouts();
  if (planId !== undefined) {
    const index = previous.findIndex(plan => plan.id === planId);
    if (index < 0) throw new Error('Workout plan no longer exists');
    previous[index] = { ...previous[index], name: name.trim(), exercises, icon };
    writeWorkouts(JSON.stringify(previous));
    return previous;
  }
  let id = Date.now();
  while (previous.some((item) => item.id === String(id))) id++;
  const next = [{ id: String(id), name: name.trim(), exercises, icon }, ...previous];
  writeWorkouts(JSON.stringify(next));
  return next;
}
