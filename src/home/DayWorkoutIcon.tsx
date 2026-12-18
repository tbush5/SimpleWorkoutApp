import { useEffect, useState } from 'react';
import { isWorkoutIcon, WorkoutSymbol } from '@/workouts/WorkoutIconPicker';
import type { Routine } from '@/workouts/model';
import { findScheduledPlan, type ScheduledExercise } from './exerciseSchedule';

export function DayWorkoutIcon({ entries, plans, color, size = 20 }: {
  entries: ScheduledExercise[]; plans: Routine[]; color: string; size?: number;
}) {
  const [index, setIndex] = useState(0);
  const entryKey = entries.map(entry => entry.id).join(',');
  useEffect(() => {
    setIndex(0);
    if (entries.length < 2) return;
    const timer = setInterval(() => setIndex(previous => (previous + 1) % entries.length), 2000);
    return () => clearInterval(timer);
  }, [entryKey, entries.length]);
  const entry = entries[index % entries.length];
  if (!entry) return null;
  const plan = findScheduledPlan(entry, plans);
  return <WorkoutSymbol icon={isWorkoutIcon(plan?.icon) ? plan.icon : 'dumbbell'} size={size} color={color} />;
}
