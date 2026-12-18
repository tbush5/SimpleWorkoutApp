import type { Routine } from '@/workouts/model';

export type ScheduledExercise = {
  id: string;
  name: string;
  date: string;
  repeatWeekly: boolean;
  repeatEveryDays?: number;
  workoutId?: string;
};

export const scheduleStorageKey = 'exercise-schedule-v1';

export function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseExerciseSchedule(raw?: string): ScheduledExercise[] {
  if (!raw) return [];
  const entries: unknown = JSON.parse(raw);
  if (
    !Array.isArray(entries) ||
    !entries.every(
      (entry) =>
        entry &&
        typeof entry.id === 'string' &&
        typeof entry.name === 'string' &&
        typeof entry.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
        typeof entry.repeatWeekly === 'boolean' &&
        (entry.workoutId === undefined || typeof entry.workoutId === 'string') &&
        (entry.repeatEveryDays === undefined || (Number.isSafeInteger(entry.repeatEveryDays) && entry.repeatEveryDays > 0)),
    )
  )
    throw new Error('Invalid exercise schedule');
  return entries;
}

export function exercisesOnDate(entries: ScheduledExercise[], date: Date) {
  const key = dateKey(date);
  return entries.filter(entry => entry.date === key ||
    isRepeatDate(entry.date, key, entry.repeatEveryDays ?? (entry.repeatWeekly ? 7 : undefined)));
}

export function isRepeatDate(start: string, date: string, interval?: number) {
  if (!interval || date <= start) return false;
  const elapsedDays = (Date.parse(date) - Date.parse(start)) / 86_400_000;
  return Number.isInteger(elapsedDays) && elapsedDays % interval === 0;
}

export function findScheduledPlan(entry: ScheduledExercise, plans: Routine[]) {
  return entry.workoutId
    ? plans.find(plan => plan.id === entry.workoutId)
    : plans.find(plan => plan.name === entry.name);
}

export function addScheduledExercise(
  entries: ScheduledExercise[],
  date: Date,
  name: string,
  repeatWeekly: boolean,
  workoutId?: string,
  repeatEveryDays?: number,
) {
  const title = name.trim();
  if (!title) return entries;
  let id = Date.now();
  while (entries.some((entry) => entry.id === String(id))) id++;
  const entry: ScheduledExercise = { id: String(id), name: title, date: dateKey(date), repeatWeekly };
  if (workoutId !== undefined) entry.workoutId = workoutId;
  if (repeatEveryDays !== undefined) entry.repeatEveryDays = repeatEveryDays;
  return [...entries, entry];
}

export function weekCells(date: Date) {
  const sunday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay(), 12);
  return Array.from({ length: 7 }, (_, index) =>
    new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index, 12),
  );
}
