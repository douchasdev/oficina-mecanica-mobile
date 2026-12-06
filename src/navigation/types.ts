/**
 * Tipagem das rotas (RT2 / RT11). Param lists por stack.
 */

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type VehiclesStackParamList = {
  VehicleList: undefined;
  VehicleForm: { vehicleId?: number } | undefined;
};

export type AppointmentsStackParamList = {
  AppointmentList: undefined;
  AppointmentForm: undefined;
  AppointmentDetail: { appointmentId: number };
};

export type HistoryStackParamList = {
  HistoryList: undefined;
};

export type ServiceOrdersStackParamList = {
  ServiceOrderList: undefined;
  ServiceOrderDetail: { serviceOrderId: number };
  CameraCapture: { serviceOrderId: number };
  BudgetForm: { serviceOrderId: number };
};

export type AdminAppointmentsStackParamList = {
  AdminAppointmentList: undefined;
  AppointmentDetail: { appointmentId: number };
};

export type ProfileStackParamList = {
  Profile: undefined;
  StaffForm: undefined;
};
