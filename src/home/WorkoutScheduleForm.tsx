import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/styles/global';
import type { Routine } from '@/workouts/model';
import { dateKey } from './exerciseSchedule';
import { StartDatePicker } from './StartDatePicker';
import { RepeatOptions, type RepeatMode } from './RepeatOptions';

export type WorkoutScheduleDraft = {
  plan: Routine;
  date: Date;
  weekly: boolean;
  repeatDays?: number;
};

type Props = {
  initialDate: Date;
  plans: Routine[];
  onAdd: (draft: WorkoutScheduleDraft) => void;
  onCancel: () => void;
};

export function WorkoutScheduleForm({ initialDate, plans, onAdd, onCancel }: Props) {
  const [plan, setPlan] = useState<Routine | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [repeat, setRepeat] = useState<RepeatMode>('none');
  const [interval, setIntervalDays] = useState('3');
  const intervalDays = Number(interval);
  const validInterval = Number.isSafeInteger(intervalDays) && intervalDays > 0;
  const repeatDays = repeat === 'weekly' ? 7 : repeat === 'biweekly' ? 14 :
    repeat === 'interval' && validInterval ? intervalDays : undefined;
  const canAdd = !!plan && !!date && dateKey(date) >= dateKey(new Date()) &&
    (repeat !== 'interval' || validInterval);

  function submit() {
    if (!canAdd || !plan || !date) return;
    onAdd({ plan, date, weekly: repeat === 'weekly', repeatDays: repeat === 'weekly' ? undefined : repeatDays });
  }

  return <View style={styles.form}>
    <Pressable accessibilityRole='button' accessibilityState={{ expanded: pickerOpen }}
      disabled={!plans.length} style={styles.picker} onPress={() => setPickerOpen(!pickerOpen)}>
      <Text style={[styles.label, !plan && styles.placeholder]}>
        {plan?.name ?? (plans.length ? 'Select a workout' : 'No saved workouts')}
      </Text>
      <Ionicons name={pickerOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
    </Pressable>
    {pickerOpen && <View style={styles.options}>
      {plans.map(item => <Pressable key={item.id} accessibilityRole='button'
        accessibilityState={{ selected: plan?.id === item.id }} style={styles.option} onPress={() => {
          setPlan(item);
          setPickerOpen(false);
        }}>
        <Text style={styles.label}>{item.name}</Text>
      </Pressable>)}
    </View>}
    <StartDatePicker initialMonth={initialDate} value={date} repeatEveryDays={repeatDays} onChange={setDate} />
    <RepeatOptions value={repeat} interval={interval} onChange={setRepeat} onIntervalChange={setIntervalDays} />
    <Pressable accessibilityRole='button' accessibilityState={{ disabled: !canAdd }} disabled={!canAdd}
      style={[styles.button, styles.primaryButton, !canAdd && styles.disabled]} onPress={submit}>
      <Text style={styles.primaryText}>Add to plan</Text>
    </Pressable>
    <Pressable accessibilityRole='button' style={[styles.button, styles.cancelButton]} onPress={onCancel}>
      <Text style={styles.cancelText}>Cancel</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  form: { gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.surface },
  picker: { minHeight: 48, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.divider,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: colors.text, fontSize: 16 },
  placeholder: { color: colors.textSecondary },
  options: { borderWidth: 1, borderColor: colors.divider, borderRadius: 10, overflow: 'hidden' },
  option: { padding: 12, backgroundColor: colors.navigation, borderBottomWidth: 1, borderBottomColor: colors.divider },
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  primaryButton: { backgroundColor: colors.primary },
  primaryText: { color: colors.background, fontSize: 16, fontWeight: '700' },
  cancelButton: { backgroundColor: colors.navigation, borderWidth: 1, borderColor: colors.divider },
  cancelText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
