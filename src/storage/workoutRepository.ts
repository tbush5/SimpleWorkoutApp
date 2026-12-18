import type { Exercise, Routine } from '../workouts/model';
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

export function addWorkout(name: string, exercises: Exercise[]): Routine[] {
  if (!name.trim() || !exercises.length || exercises.some((item) => !item.name.trim())) {
    throw new Error('A workout and its exercises need names');
  }
  // Re-read before appending so a stale editor cannot replace newer saves.
  const previous = loadWorkouts();
  let id = Date.now();
  while (previous.some((item) => item.id === String(id))) id++;
  const next = [{ id: String(id), name: name.trim(), exercises }, ...previous];
  writeWorkouts(JSON.stringify(next));
  return next;
}
