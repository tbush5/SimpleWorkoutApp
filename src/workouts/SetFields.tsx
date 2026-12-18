import { colors, globalStyles } from '@/styles/global';
import { styles } from './styles';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, TextInput, Text, View } from 'react-native';
import { WeightInput } from './WeightInput';
import { ExerciseDraft, Technique, techniques, repsForSet, savedWeight } from './model';

type Props = {
  row: ExerciseDraft;
  index: number;
  setIndex: number;
  split: boolean;
  update: (changes: Partial<ExerciseDraft>) => void;
};
export function SetFields({ row, index: i, setIndex: j, split, update }: Props) {
  const count = Number(row.sets);
  function toggleExtra(key: Technique, j: number) {
    const extra = row.extras?.[key];
    if (!extra) return;
    const hidden = { ...extra.hidden, [j]: !extra.hidden?.[j] };
    update({ extras: { ...row.extras, [key]: { ...extra, hidden } } });
  }

  function extraFields() {
    return techniques.map(({ key, label }) => {
      const extra = row.extras?.[key];
      if (!extra?.enabled || (split && extra.hidden?.[j])) return null;
      return (
        <View key={key}>
          <Text style={globalStyles.empty}>{label}</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.fill]}
              value={extra.reps?.[j] ?? ''}
              accessibilityLabel={`Exercise ${i + 1} set ${j + 1} ${label} reps`}
              placeholder='Reps'
              placeholderTextColor={colors.textSecondary}
              keyboardType='number-pad'
              maxLength={3}
              onChangeText={(text) => {
                if (text && !/^[1-9]\d{0,2}$/.test(text)) return;
                const reps = [...(extra.reps ?? [])];
                reps[j] = text;
                update({ extras: { ...row.extras, [key]: { ...extra, reps } } });
              }}
            />
            <WeightInput
              label={`${split ? 'Set ' + (j + 1) + ' · ' : ''}${label} Weight (lb)`}
              value={extra.weights[j] ?? extra.weights[0]}
              onChange={(weight) => {
                const weights = [...extra.weights];
                weights[j] = weight;
                update({ extras: { ...row.extras, [key]: { ...extra, weights } } });
              }}
            />
            {split && (
              <Pressable
                accessibilityRole='button'
                hitSlop={6}
                style={[styles.headerButton, { marginTop: 4 }]}
                accessibilityLabel={`Remove ${label} from set ${j + 1}`}
                onPress={() => toggleExtra(key, j)}
              >
                <Ionicons name='close' size={24} color={colors.primary} />
              </Pressable>
            )}
          </View>
        </View>
      );
    });
  }

  if (!split) return <>{extraFields()}</>;
  const closed = !!row.collapsedSets?.[j];
  const reps = repsForSet(row, j);
  const value = j === 0 ? row.weight : (row.setWeights?.[j] ?? row.weight);
  return (
    <View key={j} style={{ borderTopWidth: 1, borderTopColor: colors.divider }}>
      <Pressable
        style={[styles.row, { minHeight: 44 }]}
        accessibilityRole='button'
        accessibilityState={{ expanded: !closed }}
        onPress={() => update({ collapsedSets: { ...row.collapsedSets, [j]: !closed } })}
      >
        <Text style={[styles.label, styles.fill, { fontSize: 18 }]}>Set {j + 1}</Text>
        {closed && <Text style={globalStyles.empty}>{reps ? reps + ' reps' : 'Reps'}</Text>}
        {closed && !!value && (
          <Text style={globalStyles.empty}>
            {savedWeight(value) === 'BW' ? 'Body Weight' : `${value} lb`}
          </Text>
        )}
        <Ionicons name={closed ? 'chevron-down' : 'chevron-up'} size={20} color={colors.primary} />
      </Pressable>
      {!closed && (
        <View style={{ gap: 10 }}>
          <View style={[styles.row, { gap: 6, alignItems: 'flex-end' }]}>
            <TextInput
              style={[styles.input, styles.fill]}
              value={reps}
              accessibilityLabel={`Exercise ${i + 1} set ${j + 1} reps`}
              placeholder='Reps'
              placeholderTextColor={colors.textSecondary}
              keyboardType='number-pad'
              maxLength={3}
              onChangeText={(text) => {
                const setReps = Array.from({ length: count }, (_, k) =>
                  k === j ? text : repsForSet(row, k),
                );
                update({ setReps, reps: setReps[0] });
              }}
            />
            <WeightInput
              label={`Set ${j + 1} weight (lb)`}
              value={value}
              onChange={(weight) => {
                if (j === 0) return update({ weight });
                const setWeights = [...(row.setWeights ?? [])];
                setWeights[j] = weight;
                update({ setWeights });
              }}
            />
            {techniques.map(({ key, label, icon }) => {
              const extra = row.extras?.[key];
              if (!extra?.enabled || !extra.hidden?.[j]) return null;
              return (
                <Pressable
                  key={key}
                  style={styles.splitButton}
                  accessibilityRole='button'
                  accessibilityLabel={`Restore ${label} to set ${j + 1}`}
                  onPress={() => toggleExtra(key, j)}
                >
                  <MaterialCommunityIcons name={icon} size={22} color={colors.primary} />
                </Pressable>
              );
            })}
          </View>
          {extraFields()}
        </View>
      )}
    </View>
  );
}
