import { ExerciseFields } from './ExerciseFields';
import { useIsFocused } from 'expo-router';
import { colors, globalStyles } from '@/styles/global';
import { styles } from './styles';
import { ExerciseHeader } from './ExerciseHeader';
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Alert,
  BackHandler,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { moveExercise, useExerciseOrder } from '@/components/useExerciseOrder';
import { Exercise, ExerciseDraft, Routine, editExercise, savedExercise, emptyExercise, validExercise, hasExerciseData } from './model';

function RemoveExercise({ name, hasData, onRemove }: { name: string; hasData: boolean; onRemove: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming || !hasData) {
    return (
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`Remove ${name}`}
        style={[styles.chip, styles.deleteExercise]}
        hitSlop={5}
        onPress={hasData ? () => setConfirming(true) : onRemove}
      >
        <Text style={[styles.dark, { fontSize: 14 }]}>Remove Exercise</Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole='button'
        style={[styles.chip, styles.fill, { minHeight: 36 }]}
        hitSlop={5}
        onPress={() => setConfirming(false)}
      >
        <Text style={[styles.label, { fontSize: 14 }]}>Cancel</Text>
      </Pressable>
      <Pressable
        accessibilityRole='button'
        style={[styles.chip, styles.fill, styles.deleteExercise]}
        hitSlop={5}
        onPress={onRemove}
      >
        <Text style={[styles.dark, { fontSize: 14 }]}>Remove</Text>
      </Pressable>
    </View>
  );
}

export function WorkoutEditor({
  plan,
  cancel,
  submit,
  error,
}: {
  plan?: Routine;
  cancel: () => void;
  submit: (name: string, exercises: Exercise[], icon: WorkoutIcon) => void;
  error: string;
}) {
  const [name, setName] = useState(plan?.name ?? '');
  const [icon, setIcon] = useState<WorkoutIcon>(plan?.icon ?? 'dumbbell');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [rows, setRows] = useState<ExerciseDraft[]>(() =>
    plan?.exercises.length ? plan.exercises.map(editExercise) : [emptyExercise(0)]
  );
  const hasData = !!name.trim() || rows.some(hasExerciseData);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasData) {
        cancel();
        return true;
      }
      Alert.alert('Discard workout?', 'Unsaved changes will be lost.', [
        { text: 'Keep Editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: cancel },
      ]);
      return true;
    });
    return () => back.remove();
  }, [focused, cancel, hasData]);
  const nextId = useRef(rows.length);
  const move = (from: number, to: number) => setRows((current) => moveExercise(current, from, to));
  const order = useExerciseOrder(
    rows.map((row) => row.draftId),
    move,
  );
  const updateRow = useCallback((id: number, changes: Partial<ExerciseDraft>) => {
    setRows((current) => current.map((row) => (row.draftId === id ? { ...row, ...changes } : row)));
  }, []);
  const valid = !!name.trim() && rows.every(validExercise);

  return (
    <KeyboardAvoidingView
      style={globalStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.row, { marginTop: 26, alignItems: 'flex-end' }]}>
      <TextInput
        style={[styles.input, styles.editorOutline, styles.fill, { minHeight: 56, marginTop: 0 }]}
        accessibilityLabel='Workout Name'
        value={name}
        onChangeText={setName}
        placeholder='Workout Name *'
        placeholderTextColor={colors.textSecondary}
        maxLength={80}
      />
      <WorkoutIconPicker value={icon} onChange={setIcon} />
      </View>
      <View style={{ height: 1, backgroundColor: colors.divider, marginTop: 14 }} />
      <ScrollView
        ref={order.scroll}
        scrollEnabled={order.active === undefined}
        removeClippedSubviews={false}
        onLayout={(event) => {
          order.viewport.current.height = event.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, height) => {
          order.viewport.current.content = height;
        }}
        onScroll={(event) => {
          order.viewport.current.offset = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, { paddingTop: 14 }]}
      >
        {rows.map((row, i) => {
          return (
            <Animated.View
              key={row.draftId}
              onLayout={(event) => {
                order.layouts.current.set(row.draftId, event.nativeEvent.layout);
              }}
              style={[
                styles.card,
                { borderWidth: 1, borderColor: colors.divider },
                row.collapsed ? { paddingVertical: 10 } : { paddingTop: 10 },
                order.cardStyle(i),
              ]}
            >
              <ExerciseHeader
                row={row}
                index={i}
                total={rows.length}
                order={order}
                move={move}
                update={(changes) => updateRow(row.draftId, changes)}
              />
              {!row.collapsed && (
                <View
                  style={{
                    gap: 14,
                    marginTop: -4,
                    borderTopWidth: 1,
                    borderTopColor: colors.divider,
                    paddingTop: 14,
                  }}
                >
                  <ExerciseFields row={row} index={i} onUpdate={updateRow} />
                  {rows.length > 1 && (
                    <RemoveExercise
                      hasData={hasExerciseData(row)}
                      name={row.name.trim() || `Exercise ${i + 1}`}
                      onRemove={() =>
                        setRows((current) => current.filter((item) => item.draftId !== row.draftId))
                      }
                    />
                  )}
                </View>
              )}
            </Animated.View>
          );
        })}
        <Pressable
          accessibilityRole='button'
          style={styles.chip}
          onPress={() => setRows([...rows, emptyExercise(nextId.current++)])}
        >
          <Text style={styles.accent}>+ Add exercise</Text>
        </Pressable>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable
          accessibilityRole='button'
          disabled={!valid}
          style={[styles.chip, styles.selected, !valid && styles.disabled]}
          onPress={() => submit(name.trim(), rows.map(savedExercise), icon)}
        >
          <Text style={styles.dark}>{plan ? 'Save changes' : 'Save workout'}</Text>
        </Pressable>
        {confirmCancel && hasData ? (
          <View style={styles.row}>
            <Pressable
              accessibilityRole='button'
              onPress={() => setConfirmCancel(false)}
              style={[styles.chip, styles.fill]}
            >
              <Text style={styles.label}>Keep Editing</Text>
            </Pressable>
            <Pressable
              accessibilityRole='button'
              onPress={cancel}
              style={[
                styles.chip,
                styles.fill,
                { backgroundColor: colors.alert, borderColor: colors.alert },
              ]}
            >
              <Text style={styles.dark}>Discard</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole='button'
            onPress={hasData ? () => setConfirmCancel(true) : cancel}
            style={styles.chip}
          >
            <Text style={styles.label}>Cancel</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
import { WorkoutIconPicker, type WorkoutIcon } from './WorkoutIconPicker';
