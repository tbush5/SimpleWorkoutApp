import { colors } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dateKey, isRepeatDate, weekCells } from './exerciseSchedule';

export function StartDatePicker({ initialMonth, value, repeatEveryDays, onChange }: {
  initialMonth: Date;
  value: Date | null;
  repeatEveryDays?: number;
  onChange: (date: Date) => void;
}) {
  const [month, setMonth] = useState(() => new Date(initialMonth.getFullYear(), initialMonth.getMonth(), 1, 12));
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const first = weekCells(month)[0];
  const todayKey = dateKey(new Date());
  const count = Math.ceil((month.getDay() + lastDay) / 7) * 7;
  const dates = Array.from({ length: count }, (_, i) =>
    new Date(first.getFullYear(), first.getMonth(), first.getDate() + i, 12));

  function moveMonth(offset: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + offset, 1, 12));
  }

  return <View style={s.container}>
    <View style={s.header}>
      <Pressable accessibilityRole='button' accessibilityLabel='Previous month' onPress={() => moveMonth(-1)} hitSlop={8}>
        <Ionicons name='chevron-back' size={22} color={colors.text} />
      </Pressable>
      <Text style={s.title}>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityRole='button' accessibilityLabel='Next month' onPress={() => moveMonth(1)} hitSlop={8}>
        <Ionicons name='chevron-forward' size={22} color={colors.text} />
      </Pressable>
    </View>
    <View style={s.grid}>
      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => <Text key={i} style={s.weekday}>{day}</Text>)}
      {dates.map(day => {
        const inMonth = day.getMonth() === month.getMonth();
        const disabled = !inMonth || dateKey(day) < todayKey;
        const active = !!value && dateKey(value) === dateKey(day);
        const repeats = !!value && isRepeatDate(dateKey(value), dateKey(day), repeatEveryDays);
        return <Pressable key={dateKey(day)} accessibilityRole='button'
          accessibilityLabel={day.toLocaleDateString('en-US', { dateStyle: 'full' }) + (active ? ', start date' : repeats ? ', repeat date' : '')}
          accessibilityState={{ selected: active, disabled }} disabled={disabled}
          style={[s.cell, repeats && s.repeat, active && s.active]} onPress={() => onChange(day)}>
          <Text style={{ color: active ? colors.background : disabled ? colors.textSecondary : colors.text, opacity: disabled ? 0.4 : 1 }}>
            {day.getDate()}
          </Text>
          {repeats && <View style={s.dot} />}
        </Pressable>;
      })}
    </View>
  </View>;
}

const s = StyleSheet.create({
  container: { gap: 10 },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', textAlign: 'center', color: colors.textSecondary, paddingVertical: 5 },
  cell: { width: '14.2857%', minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  active: { backgroundColor: colors.primary },
  repeat: { backgroundColor: colors.navigation },
  dot: { position: 'absolute', bottom: 2, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary },
});
