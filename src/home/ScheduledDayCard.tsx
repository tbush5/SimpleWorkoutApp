import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/styles/global';
import type { Routine } from '@/workouts/model';
import { isWorkoutIcon, WorkoutSymbol } from '@/workouts/WorkoutIconPicker';
import { DayWorkoutIcon } from './DayWorkoutIcon';
import { findScheduledPlan, type ScheduledExercise } from './exerciseSchedule';

type Props = {
  day: Date;
  entries: ScheduledExercise[];
  plans: Routine[];
  expanded: boolean;
  onToggle: () => void;
  onRemove: (id: string) => void;
};

export function ScheduledDayCard({ day, entries, plans, expanded, onToggle, onRemove }: Props) {
  const weekday = day.toLocaleDateString('en-US', { weekday: 'long' });
  const description = entries.length ? entries.map(item => item.name).join(', ') : 'Rest day';

  return <View style={styles.card}>
    <Pressable accessibilityRole='button' accessibilityState={{ expanded }}
      accessibilityLabel={`${weekday}, ${description}`} onPress={onToggle}
      style={[styles.header, expanded && styles.divider]}>
      {entries.length ? <DayWorkoutIcon entries={entries} plans={plans} color={colors.primary} size={22} /> :
        <MaterialCommunityIcons name='sleep' size={22} color={colors.textSecondary} />}
      <Text style={styles.title}>{weekday}</Text>
      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={19} color={colors.textSecondary} />
    </Pressable>
    {expanded && !entries.length && <Text style={styles.empty}>No workouts planned.</Text>}
    {expanded && entries.map(entry => <WorkoutRow key={entry.id} entry={entry} day={day} plans={plans} onRemove={onRemove} />)}
  </View>;
}

function WorkoutRow({ entry, day, plans, onRemove }: {
  entry: ScheduledExercise; day: Date; plans: Routine[]; onRemove: (id: string) => void;
}) {
  const plan = findScheduledPlan(entry, plans);
  const frequency = entry.repeatWeekly ? 'Repeats weekly' : entry.repeatEveryDays
    ? `Repeats every ${entry.repeatEveryDays} ${entry.repeatEveryDays === 1 ? 'day' : 'days'}`
    : day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return <View style={styles.row}>
    <View style={styles.icon}>
      <WorkoutSymbol icon={isWorkoutIcon(plan?.icon) ? plan.icon : 'dumbbell'} size={22} color={colors.primary} />
    </View>
    <Text style={styles.workoutTitle}>{entry.name}<Text style={styles.frequency}>{` - ${frequency}`}</Text></Text>
    <Pressable accessibilityRole='button' accessibilityLabel={'Remove ' + entry.name}
      style={styles.removeButton} onPress={() => onRemove(entry.id)} hitSlop={6}>
      <Ionicons name='close' size={20} color={colors.textSecondary} />
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  divider: { paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  title: { flex: 1, color: colors.text, fontSize: 20, fontWeight: '700' },
  empty: { color: colors.textSecondary, fontSize: 14, paddingTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  icon: { width: 40, height: 40, borderRadius: 11, backgroundColor: colors.navigation, alignItems: 'center', justifyContent: 'center' },
  workoutTitle: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  frequency: { color: colors.textSecondary, fontSize: 13 },
  removeButton: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, borderColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
});
