import { colors } from '@/styles/global';
import { StyleSheet, Text, View } from 'react-native';

export default function WorkoutCard() {
  return (
    <View>
      <Text style={styles.workout}>Chest</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  workout: {
    backgroundColor: colors.surface,
    borderLeftColor: colors.primary,
    width: '100%',
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: 16,
    color: colors.text,
    fontSize: 24,
  },
});
