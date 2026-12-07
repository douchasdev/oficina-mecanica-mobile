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

const DUPLICATE_PLATE_MESSAGE = 'Esta placa já está cadastrada no sistema.';

/**
 * Placa é única no sistema todo (identifica um único veículo físico), independente do
 * cliente. Ignora opcionalmente um id (edição do próprio veículo).
 */
async function plateExists(plate: string, ignoreId?: number): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM vehicles WHERE plate = ?${ignoreId ? ' AND id <> ?' : ''}`,
    ignoreId ? [formatPlate(plate), ignoreId] : [formatPlate(plate)]
  );
  return !!row;
}

/** Traduz a violação do índice único (corrida entre checagem e escrita) para mensagem amigável. */
function rethrowFriendly(err: unknown): never {
  if (/UNIQUE constraint failed: vehicles\.plate/i.test(String((err as Error)?.message ?? err))) {
    throw new Error(DUPLICATE_PLATE_MESSAGE);
  }
  throw err;
}

export async function create(input: VehicleInput): Promise<number> {
  const db = await getDatabase();
  if (await plateExists(input.plate)) {
    throw new Error(DUPLICATE_PLATE_MESSAGE);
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
  ).catch(rethrowFriendly);
  return result.lastInsertRowId;
}

export async function update(id: number, input: Omit<VehicleInput, 'user_id'>): Promise<void> {
  const db = await getDatabase();
  if (await plateExists(input.plate, id)) {
    throw new Error(DUPLICATE_PLATE_MESSAGE);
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
  ).catch(rethrowFriendly);
}

export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM vehicles WHERE id = ?', [id]);
}
