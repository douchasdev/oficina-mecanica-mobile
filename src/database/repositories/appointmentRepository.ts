import { getDatabase } from '../connection';
import type { Appointment, AppointmentStatus, AppointmentWithVehicle } from '../../types';

/**
 * CRUD de agendamentos (RF3, RF4 / RT7).
 */

export interface AppointmentInput {
  vehicle_id: number;
  user_id: number;
  requested_date: string;
  description: string;
  latitude?: number | null;
  longitude?: number | null;
}

export async function listByUser(userId: number): Promise<AppointmentWithVehicle[]> {
  const db = await getDatabase();
  return db.getAllAsync<AppointmentWithVehicle>(
    `SELECT a.*, v.brand, v.model, v.plate
     FROM appointments a
     JOIN vehicles v ON v.id = a.vehicle_id
     WHERE a.user_id = ?
     ORDER BY a.created_at DESC`,
    [userId]
  );
}

/** Para admin: todos os agendamentos. */
export async function listAll(): Promise<AppointmentWithVehicle[]> {
  const db = await getDatabase();
  return db.getAllAsync<AppointmentWithVehicle>(
    `SELECT a.*, v.brand, v.model, v.plate
     FROM appointments a
     JOIN vehicles v ON v.id = a.vehicle_id
     ORDER BY a.created_at DESC`
  );
}

export async function findById(id: number): Promise<Appointment | null> {
  const db = await getDatabase();
  return db.getFirstAsync<Appointment>('SELECT * FROM appointments WHERE id = ?', [id]);
}

export async function create(input: AppointmentInput): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO appointments (vehicle_id, user_id, requested_date, description, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.vehicle_id,
      input.user_id,
      input.requested_date,
      input.description.trim(),
      input.latitude ?? null,
      input.longitude ?? null,
    ]
  );
  return result.lastInsertRowId;
}

export async function updateStatus(id: number, status: AppointmentStatus): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);
}
