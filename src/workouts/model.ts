export type Exercise = {
  mode?: 'standard' | 'cardio';
  miles?: string;
  minutes?: string;
  name: string;
  sets: string;
  reps: string;
  weight?: string;
  setWeights?: string[];
  setReps?: string[];
  dropSetReps?: (string | null)[];
  supersetReps?: (string | null)[];
  superset?: (string | null)[];
  supersetName?: string;
  dropSet?: (string | null)[];
};
export const techniques = [
  { key: 'dropSet', label: 'Drop Set', icon: 'chevron-double-down' },
  { key: 'superset', label: 'Super Set', icon: 'layers-outline' },
] as const;
export type Technique = (typeof techniques)[number]['key'];
type TechniqueDraft = {
  enabled: boolean;
  weights: string[];
  reps: string[];
  hidden?: Record<number, boolean>;
};
export type ExerciseDraft = Omit<Exercise, 'dropSet' | 'superset' | 'dropSetReps' | 'supersetReps'> & {
  draftId: number;
  split?: boolean;
  collapsed?: boolean;
  collapsedSets?: Record<number, boolean>;
  extras?: Partial<Record<Technique, TechniqueDraft>>;
};
export type Routine = {
  id: string;
  name: string;
  exercises: Exercise[];
  icon?: WorkoutIcon;
};

// Protect entered values even when a field is hidden by a mode change.
export function hasExerciseData(row: ExerciseDraft) {
  const filled = (value?: string) => !!value?.trim();
  return (
    [row.name, row.sets, row.reps, row.weight, row.minutes, row.miles, row.supersetName].some(filled) ||
    row.setReps?.some(filled) ||
    row.setWeights?.some(filled) ||
    techniques.some(({ key }) => {
      const extra = row.extras?.[key];
      return extra?.weights.some(filled) || extra?.reps.some(filled);
    })
  );
}

export function validExercise(row: ExerciseDraft) {
  if (!row.name.trim()) return false;
  if (row.mode === 'cardio') {
    return (!row.minutes || Number(row.minutes) > 0) && (!row.miles || Number(row.miles) > 0);
  }
  if (row.sets && !/^[1-9]\d?$/.test(row.sets)) return false;
  const count = row.split && row.sets ? Number(row.sets) : 1;
  for (let j = 0; j < count; j++) {
    const reps = repsForSet(row, j);
    if (reps && !/^[1-9]\d{0,2}$/.test(reps)) return false;
  }
  return true;
}

export function emptyExercise(draftId: number): ExerciseDraft {
  return { draftId, name: '', sets: '', reps: '' };
}

export function editExercise(item: Exercise, draftId: number): ExerciseDraft {
  const extras: ExerciseDraft['extras'] = {};
  for (const { key } of techniques) {
    const weights = item[key];
    if (!weights) continue;
    const hidden: Record<number, boolean> = {};
    weights.forEach((weight, index) => {
      if (weight === null) hidden[index] = true;
    });
    extras[key] = {
      enabled: true,
      hidden,
      weights: weights.map(weight => weight ?? ''),
      reps: weights.map((_, index) => item[`${key}Reps`]?.[index] ?? ''),
    };
  }
  return {
    draftId, name: item.name, mode: item.mode, minutes: item.minutes, miles: item.miles,
    sets: item.sets, reps: item.setReps?.[0] ?? item.reps, weight: item.setWeights?.[0] ?? item.weight,
    split: !!item.setReps?.length, setReps: item.setReps?.slice(), setWeights: item.setWeights?.slice(),
    supersetName: item.supersetName, extras,
  };
}

// Keep the previous numeric value in the draft even when a card is collapsed.
export function savedWeight(value = '') {
  return value.startsWith('BW:') ? 'BW' : value;
}

export function repsForSet(row: Exercise, index: number) {
  return index === 0 ? row.reps : (row.setReps?.[index] ?? row.reps);
}

export function toggleSplit(row: ExerciseDraft): Partial<ExerciseDraft> {
  const count = Number(row.sets);
  if (row.split || count < 2 || !Number.isInteger(count)) return { split: false };
  // Retain per-set edits if the user temporarily switches to a shared weight.
  const expand = (values?: string[], fallback = '') =>
    Array.from({ length: count }, (_, j) => values?.[j] ?? fallback);
  const extras = { ...row.extras };
  for (const { key } of techniques) {
    const extra = extras[key];
    if (extra)
      extras[key] = {
        ...extra,
        weights: expand(extra.weights, extra.weights[0]),
        reps: expand(extra.reps, extra.reps[0]),
      };
  }
  return {
    split: true,
    setReps: expand(row.setReps, row.reps),
    setWeights: expand(row.setWeights, row.weight),
    extras,
  };
}

export function savedExercise(row: ExerciseDraft): Exercise {
  const { split, setWeights, extras, supersetName, miles, minutes } = row;
  if (row.mode === 'cardio') {
    return { mode: 'cardio', name: row.name.trim(), minutes, miles, sets: '', reps: '' };
  }
  // Only persist workout data, never editor state or hidden numeric weight drafts.
  const exercise: Exercise = {
    name: row.name.trim(),
    sets: row.sets,
    reps: row.reps,
    weight: savedWeight(row.weight),
  };
  for (const { key } of techniques) {
    const extra = extras?.[key];
    if (extra?.enabled) {
      const count = split && exercise.sets ? Number(exercise.sets) : 1;
      // Keep set indexes aligned. A blank weight is valid, null means the row was removed.
      const weights = Array.from({ length: count }, (_, j) =>
        count > 1 && extra.hidden?.[j] ? null : savedWeight(extra.weights[j] ?? extra.weights[0]),
      );
      if (weights.every((weight) => weight === null)) continue;
      exercise[key] = weights;
      exercise[`${key}Reps`] = weights.map((weight, j) =>
        weight === null ? null : (extra.reps[j] ?? ''),
      );
    }
  }
  if (exercise.superset && supersetName?.trim()) exercise.supersetName = supersetName.trim();
  if (!split || Number(row.sets) < 2) return exercise;
  const weights = Array.from({ length: Number(row.sets) }, (_, index) =>
    savedWeight(index === 0 ? row.weight : (setWeights?.[index] ?? row.weight)),
  );
  const reps = weights.map((_, index) => repsForSet(row, index));
  return {
    ...exercise,
    weight: undefined,
    reps: '',
    setReps: reps,
    setWeights: weights,
  };
}

function formatSet(reps?: string | null, weight?: string | null) {
  const load = weight === 'BW' ? 'Body Weight' : weight ? weight + ' lb' : '';
  return [reps && reps + ' reps', load].filter(Boolean).join(' · ');
}

export function describeExercise(item: Exercise) {
  if (item.mode === 'cardio') {
    return ['Cardio', item.minutes && item.minutes + ' min', item.miles && item.miles + ' mi']
      .filter(Boolean)
      .join(' · ');
  }
  const lines: string[] = [];
  const count = item.setReps?.length ?? 0;
  for (let j = 0; j < (count || 1); j++) {
    const reps = count ? item.setReps?.[j] : item.reps;
    const weight = count ? item.setWeights?.[j] : item.weight;
    const prefix = count
      ? 'Set ' + (j + 1)
      : item.sets
        ? item.sets + (item.sets === '1' ? ' set' : ' sets')
        : '';
    const summary = [prefix, formatSet(reps, weight)].filter(Boolean).join(' · ');
    if (summary) lines.push(summary);
    for (const { key, label } of techniques) {
      const load = item[key]?.[j];
      if (load == null) continue;
      const name = key === 'superset' ? item.supersetName : '';
      lines.push([label, name, formatSet(item[`${key}Reps`]?.[j], load)].filter(Boolean).join(' · '));
    }
  }
  return lines.join('\n');
}
import type { WorkoutIcon } from './WorkoutIconPicker';
