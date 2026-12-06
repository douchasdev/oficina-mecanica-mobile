import { getDatabase } from '../connection';
import { formatPlate } from '../../utils/format';
import type { Vehicle } from '../../types';

/**
 * CRUD de veículos (RF2 / RT7).
 */

export interface VehicleInput {
  user_id: number;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color?: string | null;
}

export async function listByUser(userId: number): Promise<Vehicle[]> {
  const db = await getDatabase();
  return db.getAllAsync<Vehicle>(
    'SELECT * FROM vehicles WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );
}

export async function findById(id: number): Promise<Vehicle | null> {
  const db = await getDatabase();
  return db.getFirstAsync<Vehicle>('SELECT * FROM vehicles WHERE id = ?', [id]);
}

/** Verifica se já existe a mesma placa para o usuário (ignora opcionalmente um id). */
async function plateExists(userId: number, plate: string, ignoreId?: number): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM vehicles WHERE user_id = ? AND plate = ?${ignoreId ? ' AND id <> ?' : ''}`,
    ignoreId ? [userId, formatPlate(plate), ignoreId] : [userId, formatPlate(plate)]
  );
  return !!row;
}

export async function create(input: VehicleInput): Promise<number> {
  const db = await getDatabase();
  if (await plateExists(input.user_id, input.plate)) {
    throw new Error('Você já possui um veículo com esta placa.');
  }
  const result = await db.runAsync(
    `INSERT INTO vehicles (user_id, brand, model, year, plate, color)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.user_id,
      input.brand.trim(),
      input.model.trim(),
      input.year,
      formatPlate(input.plate),
      input.color?.trim() ?? null,
    ]
  );
  return result.lastInsertRowId;
}

export async function update(id: number, input: Omit<VehicleInput, 'user_id'>): Promise<void> {
  const db = await getDatabase();
  const current = await findById(id);
  if (current && (await plateExists(current.user_id, input.plate, id))) {
    throw new Error('Você já possui outro veículo com esta placa.');
  }
  await db.runAsync(
    `UPDATE vehicles SET brand = ?, model = ?, year = ?, plate = ?, color = ? WHERE id = ?`,
    [
      input.brand.trim(),
      input.model.trim(),
      input.year,
      formatPlate(input.plate),
      input.color?.trim() ?? null,
      id,
    ]
  );
}

export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM vehicles WHERE id = ?', [id]);
}
