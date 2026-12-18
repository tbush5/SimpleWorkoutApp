import { colors } from '@/styles/global';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { exercisesOnDate, type ScheduledExercise } from './exerciseSchedule';
import type { Routine } from '@/workouts/model';
import { DayWorkoutIcon } from './DayWorkoutIcon';

export function WeeklyPlanStrip({ today, entries, plans }: { today: Date; entries: ScheduledExercise[]; plans: Routine[] }) {
  return (
    <View style={s.week}>
      {Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() + index - 3);
        const current = index === 3;
        const exercises = exercisesOnDate(entries, date);
        const foreground = current ? colors.background : colors.text;
        return (
          <View key={index} style={[s.day, current && s.today]} accessible
            accessibilityLabel={date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
              + (current ? ', today' : '') + ', ' + (exercises.length ? exercises.map(item => item.name).join(', ') : 'Rest day')}>
            <Text style={[s.weekday, current && s.currentText]}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getDay()]}</Text>
            <Text style={[s.number, { color: foreground }]}>{date.getDate()}</Text>
            {exercises.length ? (
              <DayWorkoutIcon entries={exercises} plans={plans} color={current ? colors.background : colors.primary} />
            ) : <MaterialCommunityIcons name='sleep' size={20}
              color={current ? colors.background : colors.textSecondary} />}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  week: { flexDirection: 'row', gap: 5 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 6, borderRadius: 12, backgroundColor: colors.navigation },
  today: { backgroundColor: colors.primary },
  weekday: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
  number: { fontSize: 16, fontWeight: '700' },
  currentText: { color: colors.background },
});
