import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/styles/global';

export type RepeatMode = 'none' | 'weekly' | 'biweekly' | 'interval';

type Props = {
  value: RepeatMode;
  interval: string;
  onChange: (value: RepeatMode) => void;
  onIntervalChange: (value: string) => void;
};

export function RepeatOptions({ value, interval, onChange, onIntervalChange }: Props) {
  function toggle(mode: Exclude<RepeatMode, 'none'>) {
    onChange(value === mode ? 'none' : mode);
  }

  return <View style={styles.options}>
    {(['weekly', 'biweekly'] as const).map(mode => <Pressable key={mode} accessibilityRole='checkbox'
      accessibilityState={{ checked: value === mode }} style={styles.row} onPress={() => toggle(mode)}>
      <Ionicons name={value === mode ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
      <Text style={styles.label}>{mode === 'weekly' ? 'Repeat weekly' : 'Repeat biweekly'}</Text>
    </Pressable>)}
    <View style={styles.row}>
      <Pressable accessibilityRole='checkbox' accessibilityLabel='Repeat at a day interval'
        accessibilityState={{ checked: value === 'interval' }} onPress={() => toggle('interval')}>
        <Ionicons name={value === 'interval' ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
      </Pressable>
      <Text style={styles.label}>Repeat every</Text>
      <TextInput accessibilityLabel='Repeat interval in days' style={styles.input} keyboardType='number-pad'
        underlineColorAndroid='transparent' value={interval}
        onFocus={() => { if (value !== 'interval') onChange('interval'); }}
        onChangeText={text => onIntervalChange(text.replace(/\D/g, ''))} />
      <Text style={styles.label}>{Number(interval) === 1 ? 'day' : 'days'}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  options: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: colors.text, fontSize: 16 },
  input: { width: 48, height: 40, borderWidth: 1, borderColor: colors.divider, borderRadius: 8,
    color: colors.text, backgroundColor: colors.navigation, paddingHorizontal: 4, paddingVertical: 0,
    fontSize: 16, textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false },
});
