import React from 'react';
import { Tabs } from 'expo-router';
import { LayoutDashboard, CheckSquare, FileText, User, Activity } from 'lucide-react-native';
import { useSyncStore } from '../../hooks/useSync';
import { useAuthStore } from '../../hooks/useAuth';

export default function TabsLayout() {
  const { pendingCount } = useSyncStore();
  const { user } = useAuthStore();
  const isSupervisor = user?.role === 'supervisor';

  return (
    <Tabs
      initialRouteName={isSupervisor ? 'monitor' : 'index'}
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#0b1329',
          borderTopColor: '#1e293b',
          height: 62,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: isSupervisor ? '#38bdf8' : '#14b8a6',
        tabBarInactiveTintColor: '#64748b',
        headerStyle: {
          backgroundColor: '#0b1329',
        },
        headerTintColor: '#ffffff',
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 16,
        },
      }}
    >
      {/* 1. Main Monitor Dashboard (Accessible ONLY to Command Supervisor) */}
      <Tabs.Screen
        name="monitor"
        options={{
          title: 'Command Monitor',
          tabBarLabel: 'Monitor',
          href: isSupervisor ? '/(tabs)/monitor' : null,
          tabBarIcon: ({ color, size }) => <Activity color={color} size={size} />,
        }}
      />

      {/* 2. User Dashboard (Accessible ONLY to Field Inspector) */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Field Dashboard',
          tabBarLabel: 'Dashboard',
          href: !isSupervisor ? '/(tabs)' : null,
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />

      {/* 3. Tasks (Field Inspectors Only: Execute on-site inspection tasks) */}
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'My Assigned Tasks',
          tabBarLabel: 'Tasks',
          href: !isSupervisor ? '/(tabs)/tasks' : null,
          tabBarIcon: ({ color, size }) => <CheckSquare color={color} size={size} />,
        }}
      />

      {/* 4. Reports (Operational History for Supervisor & Field Submissions for Inspector) */}
      <Tabs.Screen
        name="reports"
        options={{
          title: isSupervisor ? 'Operations Reports History' : 'My Inspection Reports',
          tabBarLabel: 'Reports',
          tabBarBadge: (!isSupervisor && pendingCount > 0) ? pendingCount : undefined,
          href: '/(tabs)/reports',
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size} />,
        }}
      />

      {/* 5. Profile */}
      <Tabs.Screen
        name="profile"
        options={{
          title: isSupervisor ? 'Supervisor Profile' : 'Inspector Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
