import { colors } from '@/styles/global';
import { styles } from './styles';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import type { useExerciseOrder } from '@/components/useExerciseOrder';
import type { ExerciseDraft } from './model';
type Props = {
  row: ExerciseDraft;
  index: number;
  total: number;
  order: ReturnType<typeof useExerciseOrder>;
  move: (from: number, to: number) => void;
  update: (changes: Partial<ExerciseDraft>) => void;
};
export function ExerciseHeader({ row, index: i, total, order, move, update }: Props) {
  const cardio = row.mode === 'cardio';
  return (
    <View style={[styles.row, { gap: 8 }]}>
      {total > 1 && (
        <View
          {...order.handle(i)}
          accessible
          accessibilityRole='adjustable'
          accessibilityLabel={`Reorder ${row.name.trim() || 'exercise ' + (i + 1)}`}
          accessibilityValue={{ min: 1, max: total, now: i + 1 }}
          accessibilityActions={[
            { name: 'increment', label: 'Move down' },
            { name: 'decrement', label: 'Move up' },
          ]}
          onAccessibilityAction={({ nativeEvent }) =>
            move(i, i + (nativeEvent.actionName === 'increment' ? 1 : -1))
          }
          hitSlop={{ left: 10, right: 10, top: 4, bottom: 4 }}
          style={styles.dragHandle}
        >
          <MaterialCommunityIcons
            name='drag'
            size={28}
            color={order.active === i ? colors.primary : colors.textSecondary}
          />
        </View>
      )}
      <Pressable
        style={{ flexShrink: 1, minHeight: 36, marginLeft: total > 1 ? 2 : 0 }}
        hitSlop={4}
        accessibilityRole='button'
        accessibilityState={{ expanded: !row.collapsed }}
        accessibilityLabel={`${row.collapsed ? 'Expand' : 'Collapse'} ${row.name.trim() || 'exercise ' + (i + 1)}`}
        onPress={() => update({ collapsed: !row.collapsed })}
      >
        <Text
          style={[
            styles.label,
            {
              color: colors.primary,
              fontSize: 24,
              fontWeight: '600',
              lineHeight: 36,
              includeFontPadding: false,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {row.collapsed && row.name.trim() ? row.name.trim() : `Exercise ${i + 1}`}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`Exercise ${i + 1} style: ${cardio ? 'Cardio' : 'Standard'}`}
        accessibilityHint={`Switch to ${cardio ? 'Standard' : 'Cardio'}`}
        style={[styles.headerButton, styles.compactButton, { marginLeft: 'auto' }]}
        hitSlop={4}
        onPress={() => update({ mode: cardio ? 'standard' : 'cardio' })}
      >
        <MaterialCommunityIcons name={cardio ? 'run' : 'dumbbell'} size={24} color={colors.primary} />
      </Pressable>
      <Pressable
        style={[styles.headerButton, styles.compactButton, { marginLeft: 2 }]}
        hitSlop={4}
        accessibilityRole='button'
        accessibilityState={{ expanded: !row.collapsed }}
        accessibilityLabel={`${row.collapsed ? 'Expand' : 'Collapse'} exercise ${i + 1}`}
        onPress={() => update({ collapsed: !row.collapsed })}
      >
        <Ionicons
          name={row.collapsed ? 'chevron-down' : 'chevron-up'}
          size={24}
          color={colors.primary}
        />
      </Pressable>
    </View>
  );
}
