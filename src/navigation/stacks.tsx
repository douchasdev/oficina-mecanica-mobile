import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { VehicleListScreen } from '../screens/vehicles/VehicleListScreen';
import { VehicleFormScreen } from '../screens/vehicles/VehicleFormScreen';
import { AppointmentListScreen } from '../screens/appointments/AppointmentListScreen';
import { AppointmentFormScreen } from '../screens/appointments/AppointmentFormScreen';
import { AppointmentDetailScreen } from '../screens/appointments/AppointmentDetailScreen';
import { AdminAppointmentListScreen } from '../screens/appointments/AdminAppointmentListScreen';
import { HistoryScreen } from '../screens/history/HistoryScreen';
import { ServiceOrderListScreen } from '../screens/serviceOrders/ServiceOrderListScreen';
import { ServiceOrderDetailScreen } from '../screens/serviceOrders/ServiceOrderDetailScreen';
import { CameraCaptureScreen } from '../screens/serviceOrders/CameraCaptureScreen';
import { BudgetFormScreen } from '../screens/serviceOrders/BudgetFormScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { StaffFormScreen } from '../screens/profile/StaffFormScreen';
import type {
  VehiclesStackParamList,
  AppointmentsStackParamList,
  HistoryStackParamList,
  ServiceOrdersStackParamList,
  AdminAppointmentsStackParamList,
  ProfileStackParamList,
} from './types';

const headerOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
  // Transição de tela consistente (heurística 4 — consistência).
  animation: 'slide_from_right' as const,
};

const Vehicles = createNativeStackNavigator<VehiclesStackParamList>();
export function VehiclesStack() {
  return (
    <Vehicles.Navigator screenOptions={headerOptions}>
      <Vehicles.Screen name="VehicleList" component={VehicleListScreen} options={{ title: 'Meus veículos' }} />
      <Vehicles.Screen name="VehicleForm" component={VehicleFormScreen} options={{ title: 'Veículo' }} />
    </Vehicles.Navigator>
  );
}

const Appointments = createNativeStackNavigator<AppointmentsStackParamList>();
export function AppointmentsStack() {
  return (
    <Appointments.Navigator screenOptions={headerOptions}>
      <Appointments.Screen name="AppointmentList" component={AppointmentListScreen} options={{ title: 'Agendamentos' }} />
      <Appointments.Screen name="AppointmentForm" component={AppointmentFormScreen} options={{ title: 'Novo agendamento' }} />
      <Appointments.Screen name="AppointmentDetail" component={AppointmentDetailScreen} options={{ title: 'Detalhes' }} />
    </Appointments.Navigator>
  );
}

const History = createNativeStackNavigator<HistoryStackParamList>();
export function HistoryStack() {
  return (
    <History.Navigator screenOptions={headerOptions}>
      <History.Screen name="HistoryList" component={HistoryScreen} options={{ title: 'Histórico' }} />
    </History.Navigator>
  );
}

const ServiceOrders = createNativeStackNavigator<ServiceOrdersStackParamList>();
export function ServiceOrdersStack() {
  return (
    <ServiceOrders.Navigator screenOptions={headerOptions}>
      <ServiceOrders.Screen name="ServiceOrderList" component={ServiceOrderListScreen} options={{ title: 'Ordens de serviço' }} />
      <ServiceOrders.Screen name="ServiceOrderDetail" component={ServiceOrderDetailScreen} options={{ title: 'Ordem de serviço' }} />
      <ServiceOrders.Screen name="CameraCapture" component={CameraCaptureScreen} options={{ title: 'Capturar foto', headerShown: false }} />
      <ServiceOrders.Screen name="BudgetForm" component={BudgetFormScreen} options={{ title: 'Orçamento' }} />
    </ServiceOrders.Navigator>
  );
}

const AdminAppointments = createNativeStackNavigator<AdminAppointmentsStackParamList>();
export function AdminAppointmentsStack() {
  return (
    <AdminAppointments.Navigator screenOptions={headerOptions}>
      <AdminAppointments.Screen name="AdminAppointmentList" component={AdminAppointmentListScreen} options={{ title: 'Agendamentos' }} />
      <AdminAppointments.Screen name="AppointmentDetail" component={AppointmentDetailScreen} options={{ title: 'Detalhes' }} />
    </AdminAppointments.Navigator>
  );
}

const Profile = createNativeStackNavigator<ProfileStackParamList>();
export function ProfileStack() {
  return (
    <Profile.Navigator screenOptions={headerOptions}>
      <Profile.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
      <Profile.Screen name="StaffForm" component={StaffFormScreen} options={{ title: 'Cadastrar funcionário' }} />
    </Profile.Navigator>
  );
}
