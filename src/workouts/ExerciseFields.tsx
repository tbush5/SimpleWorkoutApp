import { colors } from '@/styles/global';
import { styles } from './styles';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, TextInput, View } from 'react-native';
import { WeightInput } from './WeightInput';
import { ExerciseDraft, techniques, toggleSplit } from './model';
import { SetFields } from './SetFields';
import { memo } from 'react';

type Props = {
  row: ExerciseDraft;
  index: number;
  onUpdate: (id: number, changes: Partial<ExerciseDraft>) => void;
};
export const ExerciseFields = memo(function ExerciseFields({ row, index: i, onUpdate }: Props) {
  const update = (changes: Partial<ExerciseDraft>) => onUpdate(row.draftId, changes);
  const cardio = row.mode === 'cardio';
  const count = Number(row.sets);
  const canSplit = count > 1 && Number.isInteger(count);
  const split = !!row.split && canSplit;

  return (
    <>
      <View style={[styles.row, { gap: 6 }]}>
        <TextInput
          style={[styles.input, styles.fill, { marginTop: 0, minWidth: 0 }]}
          placeholder='Name *'
          placeholderTextColor={colors.textSecondary}
          value={row.name}
          maxLength={80}
          accessibilityLabel={`Exercise ${i + 1} name`}
          onChangeText={(name) => update({ name })}
        />
        {!cardio &&
          techniques.map(({ key, label, icon }) => {
            const extra = row.extras?.[key];
            const active = !!extra?.enabled;
            return (
              <Pressable
                key={key}
                accessibilityRole='button'
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
                style={[styles.splitButton, active && styles.activeTechnique]}
                onPress={() =>
                  update({
                    extras: {
                      ...row.extras,
                      [key]: {
                        enabled: !active,
                        weights: extra?.weights ?? Array(split ? count : 1).fill(''),
                        reps: extra?.reps ?? Array(split ? count : 1).fill(''),
                      },
                    },
                  })
                }
              >
                <MaterialCommunityIcons
                  name={icon}
                  size={22}
                  color={active ? colors.background : colors.primary}
                />
              </Pressable>
            );
          })}
      </View>
      {cardio ? (
        <View style={styles.row}>
          {(['minutes', 'miles'] as const).map((field) => {
            const label = field === 'minutes' ? 'Duration (min)' : 'Distance (mi)';
            return (
              <TextInput
                key={field}
                style={[styles.input, styles.fill]}
                value={row[field] ?? ''}
                accessibilityLabel={`Exercise ${i + 1} ${label}`}
                placeholder={label}
                placeholderTextColor={colors.textSecondary}
                keyboardType='decimal-pad'
                onChangeText={(text) => {
                  const value = text.replace(',', '.').replace(/^\./, '0.');
                  if (/^\d{0,5}(\.\d{0,2})?$/.test(value)) update({ [field]: value });
                }}
              />
            );
          })}
        </View>
      ) : (
        <>
          {row.extras?.superset?.enabled && (
            <View>
              <TextInput
                style={styles.input}
                value={row.supersetName ?? ''}
                maxLength={80}
                placeholder='Super Set Name'
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel={`Exercise ${i + 1} Super Set Name`}
                onChangeText={(supersetName) => update({ supersetName })}
              />
            </View>
          )}
          <View style={[styles.row, { alignItems: 'flex-end' }]}>
            {(split ? (['sets'] as const) : (['sets', 'reps'] as const)).map((field) => (
              <View key={field} style={styles.fill}>
                <TextInput
                  style={styles.input}
                  value={row[field]}
                  accessibilityLabel={`Exercise ${i + 1} ${field}`}
                  placeholder={field === 'sets' ? 'Sets' : 'Reps'}
                  placeholderTextColor={colors.textSecondary}
                  keyboardType='number-pad'
                  maxLength={field === 'sets' ? 2 : 3}
                  onChangeText={(value) => update({ [field]: value })}
                />
              </View>
            ))}
            {!split && (
              <WeightInput
                label='Weight (lb)'
                value={row.weight}
                onChange={(weight) => update({ weight })}
              />
            )}
            <Pressable
              accessibilityRole='button'
              disabled={!canSplit}
              accessibilityState={{ expanded: split, disabled: !canSplit }}
              accessibilityLabel={
                split ? 'Use first reps and weight for all sets' : 'Split reps and weight by set'
              }
              style={[styles.splitButton, !canSplit && styles.disabled]}
              onPress={() => update(toggleSplit(row))}
            >
              <Ionicons
                name={split ? 'contract-outline' : 'git-branch-outline'}
                size={22}
                color={colors.primary}
              />
            </Pressable>
          </View>

          {Array.from({ length: split ? count : 1 }, (_, j) => (
            <SetFields key={j} row={row} index={i} setIndex={j} split={split} update={update} />
          ))}
        </>
      )}
    </>
  );
});
