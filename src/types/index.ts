/**
 * Tipos de domínio (RT11). Refletem o modelo de dados do SQLite.
 */

export type UserRole = 'cliente' | 'mecanico' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  cep: string | null;
  address: string | null;
  created_at: string;
}

export interface Vehicle {
  id: number;
  user_id: number;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string | null;
  created_at: string;
}

export type AppointmentStatus =
  | 'solicitado'
  | 'confirmado'
  | 'em_andamento'
  | 'concluido'
  | 'cancelado';

export interface Appointment {
  id: number;
  vehicle_id: number;
  user_id: number;
  requested_date: string;
  description: string;
  status: AppointmentStatus;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export type ServiceOrderStatus =
  | 'aguardando'
  | 'em_diagnostico'
  | 'aguardando_aprovacao'
  | 'em_execucao'
  | 'concluida'
  | 'entregue';

export interface ServiceOrder {
  id: number;
  appointment_id: number;
  mechanic_id: number | null;
  diagnosis: string | null;
  status: ServiceOrderStatus;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface ServiceOrderPhoto {
  id: number;
  service_order_id: number;
  uri: string;
  created_at: string;
}

/** OS enriquecida com veículo, cliente e mecânico (para exibição). */
export interface ServiceOrderDetail extends ServiceOrder {
  brand: string;
  model: string;
  plate: string;
  year: number;
  client_name: string;
  client_phone: string | null;
  mechanic_name: string | null;
}

/** Linha da lista de OS com veículo, cliente e mecânico. */
export interface ServiceOrderListItem extends ServiceOrder {
  brand: string;
  model: string;
  plate: string;
  client_name: string;
  mechanic_name: string | null;
}

export type BudgetStatus = 'pendente' | 'aprovado' | 'rejeitado';

export interface Budget {
  id: number;
  service_order_id: number;
  status: BudgetStatus;
  total: number;
  created_at: string;
}

export type BudgetItemType = 'peca' | 'servico';

export interface BudgetItem {
  id: number;
  budget_id: number;
  type: BudgetItemType;
  description: string;
  quantity: number;
  unit_price: number;
}

/** Linhas agregadas usadas em telas (JOINs). */
export interface AppointmentWithVehicle extends Appointment {
  brand: string;
  model: string;
  plate: string;
}

export interface MaintenanceHistoryItem {
  service_order_id: number;
  diagnosis: string | null;
  finished_at: string | null;
  total: number | null;
  vehicle_id: number;
  brand: string;
  model: string;
  plate: string;
}
