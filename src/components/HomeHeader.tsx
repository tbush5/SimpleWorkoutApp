import { colors, globalStyles } from '@/styles/global';
import { StyleSheet, Text, View } from 'react-native';

export default function HomeHeader() {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[globalStyles.title, styles.title]}>
        Block <Text style={{ color: colors.primary }}>It</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, letterSpacing: -1, fontWeight: '700' },
  header: { borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: 16 },
});
