import HomeHeader from '@/components/HomeHeader';
import { CardEditor, type OpenCard } from '@/home/CardEditor';
import {
  entryKey,
  parseDashboard,
  sections,
  updateEntry,
  type Dashboard,
  type Section,
} from '@/home/model';
import { readDashboard, writeDashboard } from '@/home/storage';
import { WeeklyPlanStrip } from '@/home/WeeklyPlanStrip';
import { parseExerciseSchedule, scheduleStorageKey } from '@/home/exerciseSchedule';
import { loadWorkouts } from '@/storage/workoutRepository';
import type { Routine } from '@/workouts/model';
import { colors, globalStyles } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type LibraryStats = { plans: number; exercises: number; cardio: number };

function readStats(): LibraryStats | null {
  try {
    const plans = loadWorkouts();
    const exercises = plans.flatMap((plan) => plan.exercises);
    return {
      plans: plans.length,
      exercises: exercises.length,
      cardio: exercises.filter((exercise) => exercise.mode === 'cardio').length,
    };
  } catch {
    return null;
  }
}

export default function Home() {
  const [today, setToday] = useState(() => new Date());

  const selectedWeek = new Date(today);

  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [plans, setPlans] = useState<Routine[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard>({});
  const [scheduledExercises, setScheduledExercises] = useState<ReturnType<typeof parseExerciseSchedule>>([]);
  const [active, setActive] = useState<(OpenCard & { keyName: string }) | null>(null);
  const [failed, setFailed] = useState(false);
  const value = (section: Section) =>
    dashboard[entryKey(section, section === 'week' ? selectedWeek : today)];
  function open(card: OpenCard) {
    if (!failed)
      setActive({
        ...card,
        keyName: entryKey(card.section, card.section === 'week' ? selectedWeek : today),
      });
  }

  useFocusEffect(
    useCallback(() => {
      function refresh() {
        setToday(new Date());
        setStats(readStats());
        try { setPlans(loadWorkouts()); } catch { setPlans([]); }
        try {
          const loaded = parseDashboard(readDashboard());
          setScheduledExercises(parseExerciseSchedule(loaded[scheduleStorageKey]));
          setDashboard(loaded);
          setFailed(false);
        } catch {
          setFailed(true);
        }
      }
      refresh();
      let midnightTimer: ReturnType<typeof setTimeout>;
      function scheduleMidnight() {
        clearTimeout(midnightTimer);
        const now = new Date();
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        midnightTimer = setTimeout(
          () => {
            lastLocalDay = new Date().toDateString();
            refresh();
            scheduleMidnight();
          },
          midnight.getTime() - now.getTime() + 50,
        );
      }
      let lastLocalDay = new Date().toDateString();
      scheduleMidnight();
      // Catch clock and time-zone changes while the app remains open.
      const clockCheck = setInterval(() => {
        const localDay = new Date().toDateString();
        if (localDay !== lastLocalDay) {
          lastLocalDay = localDay;
          refresh();
        }
        scheduleMidnight();
      }, 60_000);
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refresh();
          lastLocalDay = new Date().toDateString();
          scheduleMidnight();
        }
      });
      return () => {
        clearTimeout(midnightTimer);
        clearInterval(clockCheck);
        subscription.remove();
      };
    }, []),
  );

  return (
    <View style={[globalStyles.container, styles.page]}>
      <HomeHeader />
      {failed && (
        <Text style={{ color: colors.alert }}>Couldn’t load Home data. Reopen Home to retry.</Text>
      )}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        <DashboardCard section='week' onOpen={open}>
          <WeeklyPlanStrip today={today} entries={scheduledExercises} plans={plans} />
        </DashboardCard>

        <DashboardCard section='goals' onOpen={open}>
          <Text style={styles.caption} numberOfLines={3}>
            {value('goals') || 'No goals set yet.'}
          </Text>
        </DashboardCard>

        <DashboardCard section='data' onOpen={open}>
          <Text style={styles.caption}>Steps today · {value('data') || '—'}</Text>
          {stats ? (
            <View style={styles.metrics}>
              <Metric label='Plans' value={stats.plans} />
              <Metric label='Exercises' value={stats.exercises} />
              <Metric label='Cardio exercises' value={stats.cardio} />
            </View>
          ) : (
            <Text style={styles.caption}>Couldn’t load your saved plans.</Text>
          )}
        </DashboardCard>

        <DashboardCard section='health' onOpen={open}>
          <Text style={styles.caption}>
            {value('health') ? 'Weight · ' + value('health') + ' lb' : 'No health information added.'}
          </Text>
        </DashboardCard>
      </ScrollView>
      {active && (
        <CardEditor
          section={active.section}
          date={today}
          origin={active.origin}
          initial={active.section === 'week' ? JSON.stringify(scheduledExercises) : dashboard[active.keyName] ?? ''}
          onSave={(text) => {
            const current = parseDashboard(readDashboard());
            const next = updateEntry(current, active.section === 'week' ? scheduleStorageKey : active.keyName, text);
            writeDashboard(JSON.stringify(next));
            setDashboard(next);
            if (active.section === 'week') setScheduledExercises(parseExerciseSchedule(text));
          }}
          onClose={() => setActive(null)}
        />
      )}
    </View>
  );
}

function DashboardCard({
  section,
  onOpen,
  children,
}: {
  section: Section;
  onOpen: (card: OpenCard) => void;
  children?: ReactNode;
}) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const { title, icon } = sections[section];
  return (
    <Pressable
      ref={ref}
      accessibilityRole='button'
      accessibilityLabel={'Edit ' + title}
      onPress={() =>
        ref.current?.measureInWindow((x, y, width, height) => {
          onOpen({ section, origin: { x, y, width, height } });
        })
      }
      style={styles.card}
    >
      <View style={styles.cardHeader}>
        <View style={styles.icon}>
          <Ionicons name={icon} size={22} color={colors.primary} />
        </View>
        <Text accessibilityRole='header' style={styles.title}>
          {title}
        </Text>
      </View>
      {children}
    </Pressable>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16 },
  list: { gap: 14, paddingTop: 18, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderWidth: 1,
    padding: 16,
    gap: 14,
    borderRadius: 20,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.navigation,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  caption: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  week: { flexDirection: 'row', gap: 5 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.navigation,
  },
  weekday: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
  dayNumber: { color: colors.text, fontWeight: '700', fontSize: 16 },
  today: { backgroundColor: colors.primary },
  todayText: { color: colors.background },
  metrics: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.divider, paddingTop: 12 },
  metric: { flex: 1, alignItems: 'center', gap: 3 },
  value: { fontSize: 24, fontWeight: '700', color: colors.primary },
  metricLabel: { color: colors.textSecondary, fontSize: 13, textAlign: 'center' },
});
