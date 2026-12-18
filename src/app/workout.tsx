import { colors, globalStyles } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WorkoutEditor } from '@/workouts/WorkoutEditor';
import { styles } from '@/workouts/styles';
import type { Routine } from '@/workouts/model';
import { PlanCard } from '@/workouts/PlanCard';
import { loadWorkouts, saveWorkout } from '@/storage/workoutRepository';

export default function Workout() {
  const [routines, setRoutines] = useState<Routine[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [editor, setEditor] = useState<{ plan?: Routine } | null>(null);

  useEffect(() => {
    try {
      setRoutines(loadWorkouts());
    } catch {
      setError('Could not load saved workouts. Reopen the app to try again.');
    }
  }, []);

  if (editor && routines) {
    return (
      <WorkoutEditor
        plan={editor.plan}
        error={error}
        cancel={() => {
          setError('');
          setEditor(null);
        }}
        submit={(name, exercises, icon) => {
          try {
            const next = saveWorkout(name, exercises, editor.plan?.id, icon);
            setRoutines(next);
            setOpen('');
            setError('');
            setEditor(null);
          } catch {
            setError(
              'Could not save this workout. Your entries are still here. Check device storage and try again.',
            );
          }
        }}
      />
    );
  }

  return (
    <View style={[globalStyles.container, page.container]}>
      <Text accessibilityRole="header" style={page.title}>
        Workouts
      </Text>
      <View style={page.divider} />
      {!!error && <Text style={styles.error}>{error}</Text>}
      {routines?.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name='barbell-outline' size={44} color={colors.primary} />
          <Text style={styles.heading}>No saved workouts yet</Text>
          <Text style={globalStyles.empty}>Tap + to create your first workout.</Text>
        </View>
      )}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        {routines?.map(plan => (
          <PlanCard key={plan.id} plan={plan} expanded={open === plan.id}
            onToggle={() => setOpen(open === plan.id ? '' : plan.id)}
            onEdit={() => setEditor({ plan })} />
        ))}
      </ScrollView>
      {routines && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Create workout'
          onPress={() => {
            setError('');
            setEditor({});
          }}
          style={styles.fab}
        >
          <Ionicons name='add' size={32} color={colors.background} />
        </Pressable>
      )}
    </View>
  );
}

const page = StyleSheet.create({
  divider: { height: 1, backgroundColor: colors.divider, marginTop: 16 },
  container: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16 },
  title: { color: colors.text, fontSize: 34, letterSpacing: -1, fontWeight: '700' },
});
