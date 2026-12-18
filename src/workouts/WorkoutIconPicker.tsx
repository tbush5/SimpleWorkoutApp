import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { colors } from '@/styles/global';

export const workoutIcons = [
  'kettlebell', 'boxing-glove', 'trending-up',
  'chest-day', 'back-day', 'leg-day',
  'dumbbell', 'run', 'arm-flex', 'heart-pulse', 'weight-lifter',
  'bike', 'swim', 'yoga', 'lightning-bolt', 'target', 'meditation', 'walk',
] as const;
export type WorkoutIcon = typeof workoutIcons[number];

export function WorkoutSymbol({ icon, size, color }: { icon: WorkoutIcon; size: number; color: string }) {
  const symbols = { 'chest-day': 'human-handsup', 'back-day': 'human', 'leg-day': 'walk' } as const;
  const name = icon in symbols ? symbols[icon as keyof typeof symbols] : icon as Exclude<WorkoutIcon, keyof typeof symbols>;
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

export function isWorkoutIcon(value: unknown): value is WorkoutIcon {
  return workoutIcons.some(icon => icon === value);
}

export function WorkoutIconPicker({ value, onChange }: {
  value: WorkoutIcon;
  onChange: (icon: WorkoutIcon) => void;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Choose workout icon"
      style={s.trigger} onPress={() => setOpen(true)}>
      <WorkoutSymbol icon={value} size={27} color={colors.primary} />
      <MaterialCommunityIcons name="chevron-down" size={15} color={colors.primary} />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={s.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close icon picker" onPress={() => setOpen(false)} />
        <View style={s.panel}>
          <Text style={s.title}>Workout Icon</Text>
          <View style={s.grid}>
            {workoutIcons.map(icon => <Pressable key={icon} accessibilityRole="button"
              accessibilityLabel={icon} accessibilityState={{ selected: value === icon }}
              style={[s.choice, value === icon && s.selected]}
              onPress={() => { onChange(icon); setOpen(false); }}>
              <WorkoutSymbol icon={icon} size={28} color={colors.primary} />
            </Pressable>)}
          </View>
          <Pressable style={s.cancel} onPress={() => setOpen(false)} accessibilityRole="button">
            <Text style={{ color: colors.text }}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  trigger: { height: 56, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.navigation },
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.65)' },
  panel: { width: '100%', maxWidth: 400, alignSelf: 'center', padding: 18, gap: 16,
    borderRadius: 18, backgroundColor: colors.surface },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { width: 50, height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.divider,
    backgroundColor: colors.navigation, alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: colors.primary, borderWidth: 2 },
  cancel: { padding: 10, alignItems: 'center' },
});
