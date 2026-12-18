import { colors, globalStyles } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { WorkoutEditor } from '@/workouts/WorkoutEditor';
import { styles } from '@/workouts/styles';
import { describeExercise, type Routine } from '@/workouts/model';
import { loadWorkouts, addWorkout } from '@/storage/workoutRepository';

export default function Workout() {
  const [routines, setRoutines] = useState<Routine[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    try {
      setRoutines(loadWorkouts());
    } catch {
      setError('Could not load saved workouts. Reopen the app to try again.');
    }
  }, []);

  if (creating && routines) {
    return (
      <WorkoutEditor
        error={error}
        cancel={() => {
          setError('');
          setCreating(false);
        }}
        submit={(name, exercises) => {
          try {
            const next = addWorkout(name, exercises);
            setRoutines(next);
            setOpen('');
            setError('');
            setCreating(false);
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
    <View style={globalStyles.container}>
      <Text style={globalStyles.title}>Workout</Text>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {routines?.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name='barbell-outline' size={44} color={colors.primary} />
          <Text style={styles.heading}>No saved workouts yet</Text>
          <Text style={globalStyles.empty}>Tap + to create your first workout.</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.list}>
        {routines?.map((routine) => {
          const expanded = open === routine.id;
          return (
            <View key={routine.id} style={styles.card}>
              <Pressable
                style={styles.row}
                accessibilityRole='button'
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? '' : routine.id)}
              >
                <Text style={[styles.heading, styles.fill]}>{routine.name}</Text>
                <Ionicons
                  name={expanded ? 'chevron-up' : 'chevron-down'}
                  color={colors.textSecondary}
                  size={22}
                />
              </Pressable>
              {expanded &&
                routine.exercises.map((ex, i) => (
                  <View key={i} style={styles.exercise}>
                    <Text style={styles.label}>{ex.name}</Text>
                    <Text style={globalStyles.empty}>{describeExercise(ex)}</Text>
                  </View>
                ))}
            </View>
          );
        })}
      </ScrollView>
      {routines && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Create workout'
          onPress={() => {
            setError('');
            setCreating(true);
          }}
          style={styles.fab}
        >
          <Ionicons name='add' size={32} color={colors.background} />
        </Pressable>
      )}
    </View>
  );
}
