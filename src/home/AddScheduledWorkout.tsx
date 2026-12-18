import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/styles/global';
import { loadWorkouts } from '@/storage/workoutRepository';
import { WorkoutScheduleForm, type WorkoutScheduleDraft } from './WorkoutScheduleForm';
import { ScheduledDayCard } from './ScheduledDayCard';
import { addScheduledExercise, dateKey, exercisesOnDate, parseExerciseSchedule, weekCells } from './exerciseSchedule';

type Props = {
  date: Date;
  value: string;
  onChange: (value: string) => boolean;
};

export function AddScheduledWorkout({ date, value, onChange }: Props) {
  const [visibleWeek, setVisibleWeek] = useState(date);
  const [adding, setAdding] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(() => new Set());
  const [plans] = useState(() => {
    try {
      return loadWorkouts();
    } catch {
      return [];
    }
  });
  const entries = useMemo(() => parseExerciseSchedule(value), [value]);
  const week = useMemo(() => weekCells(visibleWeek), [visibleWeek]);

  function addWorkout(draft: WorkoutScheduleDraft) {
    const next = addScheduledExercise(
      entries, draft.date, draft.plan.name, draft.weekly, draft.plan.id, draft.repeatDays,
    );
    if (!onChange(JSON.stringify(next))) return;
    setVisibleWeek(draft.date);
    setExpandedDays(previous => new Set(previous).add(dateKey(draft.date)));
    setAdding(false);
  }

  function toggleDay(key: string) {
    setExpandedDays(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function removeWorkout(id: string) {
    onChange(JSON.stringify(entries.filter(entry => entry.id !== id)));
  }

  return <View style={styles.container}>
    {!adding && <View style={styles.buttonRow}>
      <Pressable accessibilityRole='button' accessibilityLabel='Left button' style={styles.rowButton}>
        <Ionicons name='chevron-back' size={22} color={colors.text} />
      </Pressable>
      <Pressable accessibilityRole='button' accessibilityLabel='Right button' style={styles.rowButton}>
        <Ionicons name='chevron-forward' size={22} color={colors.text} />
      </Pressable>
    </View>}
    {!adding && <Pressable accessibilityRole='button' style={styles.addButton} onPress={() => setAdding(true)}>
      <Ionicons name='add' size={22} color={colors.background} />
      <Text style={styles.addText}>Add Workout</Text>
    </Pressable>}
    {adding && <WorkoutScheduleForm initialDate={visibleWeek} plans={plans}
      onAdd={addWorkout} onCancel={() => setAdding(false)} />}
    {week.map(day => {
      const key = dateKey(day);
      return <ScheduledDayCard key={key} day={day} entries={exercisesOnDate(entries, day)} plans={plans}
        expanded={expandedDays.has(key)} onToggle={() => toggleDay(key)} onRemove={removeWorkout} />;
    })}
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  buttonRow: { flexDirection: 'row', gap: 8 },
  rowButton: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.divider,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  addButton: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    minHeight: 48, backgroundColor: colors.primary, borderRadius: 12 },
  addText: { color: colors.background, fontWeight: '700', fontSize: 16 },
});
