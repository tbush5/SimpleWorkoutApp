export const sections = {
  week: {
    title: 'Weekly Plan',
    icon: 'calendar-outline',
    label: 'Plan for this week',
    placeholder: 'Monday: Chest, Wednesday: Back…',
  },
  goals: {
    title: 'Goals',
    icon: 'flag-outline',
    label: 'My goal',
    placeholder: 'Work out three times a week',
  },
  data: { title: 'Data', icon: 'stats-chart-outline', label: 'Steps today', placeholder: 'Enter steps' },
  health: {
    title: 'Personal Health Information',
    icon: 'heart-outline',
    label: 'Weight (lb)',
    placeholder: 'Enter weight',
  },
} as const;

export type Section = keyof typeof sections;
export type Dashboard = Record<string, string>;

export function entryKey(section: Section, today: Date) {
  if (section === 'health' || section === 'goals') return section;
  const date = new Date(today);
  if (section === 'week') date.setDate(date.getDate() - date.getDay());
  return [section, date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function parseDashboard(raw: string | null): Dashboard {
  if (raw === null) return {};
  const value = JSON.parse(raw);
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !Object.values(value).every((item) => typeof item === 'string')
  ) {
    throw new Error('Invalid dashboard data');
  }
  return value;
}

export function updateEntry(current: Dashboard, key: string, text: string): Dashboard {
  const next = { ...current };
  if (text.trim()) next[key] = text.trim();
  else delete next[key];
  return next;
}
