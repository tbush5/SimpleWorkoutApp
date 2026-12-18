import { colors } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeExercise, type Routine } from './model';
import { isWorkoutIcon, WorkoutSymbol } from './WorkoutIconPicker';

type Props = {
  plan: Routine;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
};

export function PlanCard({ plan, expanded, onToggle, onEdit }: Props) {
  const count = plan.exercises.length;
  const cardio = count > 0 && plan.exercises.every(exercise => exercise.mode === 'cardio');

  return (
    <View style={[card.card, expanded && card.expanded]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [card.header, pressed && card.pressed]}
      >
        <View style={card.symbol}>
          <WorkoutSymbol icon={isWorkoutIcon(plan.icon) ? plan.icon : cardio ? 'run' : 'dumbbell'} size={27} color={colors.primary} />
        </View>
        <View style={card.fill}>
          <Text style={card.title}>{plan.name}</Text>
          <Text style={card.caption}>{count} {count === 1 ? 'exercise' : 'exercises'}</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'}
          color={expanded ? colors.primary : colors.textSecondary} size={22} />
      </Pressable>
      {expanded ? plan.exercises.map((exercise, index) => {
        const summary = describeExercise(exercise);
        return (
          <View key={index} style={card.exercise}>
            <Text style={card.number}>{String(index + 1).padStart(2, '0')}</Text>
            <View style={card.fill}>
              <Text style={card.exerciseName}>{exercise.name}</Text>
              {!!summary && <Text style={card.summary}>{summary}</Text>}
            </View>
          </View>
        );
      }) : (
        <View style={card.details}>
          <View style={card.dates}>
            {['Last Date', 'Next Date'].map(label => (
              <View key={label} style={card.fill}>
                <Text style={card.dateLabel}>{label}</Text>
                <Text style={card.date}>—</Text>
              </View>
            ))}
          </View>
          <View style={card.actions}>
            <Pressable disabled accessibilityState={{ disabled: true }} accessibilityRole="button"
              accessibilityLabel={`Start Workout: ${plan.name}`} style={[card.button, card.start]}>
              <Ionicons name="play" size={16} color={colors.primary} />
              <Text style={card.startText}>Start</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Edit Workout: ${plan.name}`}
              onPress={onEdit} style={({ pressed }) => [card.button, pressed && card.pressed]}>
              <Ionicons name="pencil-outline" size={20} color={colors.text} />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const card = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider,
    borderRadius: 20, paddingHorizontal: 16 },
  expanded: { borderColor: colors.primary },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 18 },
  symbol: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.navigation,
    alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  title: { fontSize: 23, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  caption: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  details: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12,
    paddingVertical: 15, borderTopWidth: 1, borderTopColor: colors.divider },
  dates: { flexDirection: 'row', flexGrow: 1, flexBasis: 130, gap: 6 },
  dateLabel: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  date: { fontSize: 16, color: colors.text, marginTop: 3 },
  actions: { flexDirection: 'row', gap: 8, marginLeft: 'auto' },
  button: { height: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: 13, backgroundColor: colors.navigation },
  start: { flexDirection: 'row', gap: 6, backgroundColor: 'rgba(101,239,186,0.11)', paddingHorizontal: 13 },
  startText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  pressed: { opacity: 0.65 },
  exercise: { flexDirection: 'row', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  number: { color: colors.primary, fontSize: 14, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  exerciseName: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.text },
  summary: { marginTop: 5, fontSize: 14, lineHeight: 21, color: colors.textSecondary },
});
