import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { Icon, IconName } from '../components/Icon';
import { colors } from '../theme';
import {
  VehiclesStack,
  AppointmentsStack,
  HistoryStack,
  ServiceOrdersStack,
  AdminAppointmentsStack,
  ProfileStack,
} from './stacks';

const Tab = createBottomTabNavigator();

/** Ícone de aba via Ionicons (consistente e colorizável pelo tema). */
function tabIcon(name: IconName) {
  const TabIcon = ({ color, size }: { color: string; size: number }) => (
    <Icon name={name} size={size} color={color} />
  );
  TabIcon.displayName = `TabIcon(${name})`;
  return TabIcon;
}

const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textMuted,
};

function ClientTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="VehiclesTab" component={VehiclesStack}
        options={{ title: 'Veículos', tabBarIcon: tabIcon('car-outline') }} />
      <Tab.Screen name="AppointmentsTab" component={AppointmentsStack}
        options={{ title: 'Agenda', tabBarIcon: tabIcon('calendar-outline') }} />
      <Tab.Screen name="HistoryTab" component={HistoryStack}
        options={{ title: 'Histórico', tabBarIcon: tabIcon('time-outline') }} />
      <Tab.Screen name="ProfileTab" component={ProfileStack}
        options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline') }} />
    </Tab.Navigator>
  );
}

function MechanicTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="ServiceOrdersTab" component={ServiceOrdersStack}
        options={{ title: 'Ordens', tabBarIcon: tabIcon('construct-outline') }} />
      <Tab.Screen name="ProfileTab" component={ProfileStack}
        options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline') }} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="AdminAppointmentsTab" component={AdminAppointmentsStack}
        options={{ title: 'Agendamentos', tabBarIcon: tabIcon('clipboard-outline') }} />
      <Tab.Screen name="ServiceOrdersTab" component={ServiceOrdersStack}
        options={{ title: 'Ordens', tabBarIcon: tabIcon('construct-outline') }} />
      <Tab.Screen name="ProfileTab" component={ProfileStack}
        options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline') }} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminTabs />;
  if (user?.role === 'mecanico') return <MechanicTabs />;
  return <ClientTabs />;
}
