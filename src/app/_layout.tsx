import { colors } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.navigation,
          borderTopColor: colors.divider,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name='home'
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name='home' size={size} color={typeof color === 'number' ? colors.textSecondary : color ?? colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name='workout'
        options={{
          title: 'Workout',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name='add-circle' size={size} color={typeof color === 'number' ? colors.textSecondary : color ?? colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name='settings'
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name='settings' size={size} color={typeof color === 'number' ? colors.textSecondary : color ?? colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen name='index' options={{ href: null }} />
    </Tabs>
  );
}
