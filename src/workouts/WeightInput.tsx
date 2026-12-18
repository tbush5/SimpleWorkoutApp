import { colors } from '@/styles/global';
import { styles } from './styles';
import { Pressable, TextInput, Text, View } from 'react-native';
import { savedWeight } from './model';
export function WeightInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (weight: string) => void;
}) {
  const bodyWeight = savedWeight(value) === 'BW';
  return (
    <View style={[styles.input, styles.weightField]}>
      <TextInput
        style={styles.weightValue}
        editable={!bodyWeight}
        accessibilityLabel={label}
        keyboardType='decimal-pad'
        placeholder={bodyWeight ? 'Body Weight' : 'Weight (lb)'}
        placeholderTextColor={colors.textSecondary}
        value={bodyWeight ? '' : (value ?? '')}
        onChangeText={(text) => {
          const value = text.replace(',', '.').replace(/^\./, '0.');
          if (/^\d{0,5}(\.\d{0,2})?$/.test(value)) onChange(value);
        }}
      />
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`Use body weight for ${label}`}
        accessibilityState={{ selected: bodyWeight }}
        style={[styles.bodyButton, bodyWeight && styles.selected]}
        hitSlop={{ top: 6, bottom: 6, right: 4 }}
        onPress={() => onChange(bodyWeight ? (value?.slice(3) ?? '') : `BW:${value ?? ''}`)}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: bodyWeight ? colors.background : colors.primary,
          }}
        >
          BW
        </Text>
      </Pressable>
    </View>
  );
}
