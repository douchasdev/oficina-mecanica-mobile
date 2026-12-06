import { getDatabase } from '../connection';
import type {
  ServiceOrder,
  ServiceOrderStatus,
  ServiceOrderPhoto,
  ServiceOrderDetail,
  ServiceOrderListItem,
  MaintenanceHistoryItem,
} from '../../types';

/**
 * Ordens de serviço e fotos (RF5, RF8, RF9 / RT7, RT8).
 * Cada OS vincula veículo, cliente (dono do agendamento) e mecânico responsável.
 */

export async function listAll(): Promise<ServiceOrderListItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<ServiceOrderListItem>(
    `SELECT so.*, v.plate, v.brand, v.model,
            cli.name AS client_name, mec.name AS mechanic_name
     FROM service_orders so
     JOIN appointments a ON a.id = so.appointment_id
     JOIN vehicles v ON v.id = a.vehicle_id
     JOIN users cli ON cli.id = a.user_id
     LEFT JOIN users mec ON mec.id = so.mechanic_id
     ORDER BY so.created_at DESC`
  );
}

export async function findById(id: number): Promise<ServiceOrder | null> {
  const db = await getDatabase();
  return db.getFirstAsync<ServiceOrder>('SELECT * FROM service_orders WHERE id = ?', [id]);
}

/** OS com veículo, cliente e mecânico para exibição no detalhe. */
export async function findDetailById(id: number): Promise<ServiceOrderDetail | null> {
  const db = await getDatabase();
  return db.getFirstAsync<ServiceOrderDetail>(
    `SELECT so.*, v.brand, v.model, v.plate, v.year,
            cli.name AS client_name, cli.phone AS client_phone,
            mec.name AS mechanic_name
     FROM service_orders so
     JOIN appointments a ON a.id = so.appointment_id
     JOIN vehicles v ON v.id = a.vehicle_id
     JOIN users cli ON cli.id = a.user_id
     LEFT JOIN users mec ON mec.id = so.mechanic_id
     WHERE so.id = ?`,
    [id]
  );
}

/** Admin atribui o mecânico responsável pela OS. */
export async function assignMechanic(id: number, mechanicId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE service_orders SET mechanic_id = ? WHERE id = ?', [mechanicId, id]);
}

export async function findByAppointment(appointmentId: number): Promise<ServiceOrder | null> {
  const db = await getDatabase();
  return db.getFirstAsync<ServiceOrder>(
    'SELECT * FROM service_orders WHERE appointment_id = ?',
    [appointmentId]
  );
}

/** Cria a OS a partir de um agendamento, se ainda não existir. */
export async function ensureForAppointment(appointmentId: number): Promise<number> {
  const existing = await findByAppointment(appointmentId);
  if (existing) return existing.id;
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO service_orders (appointment_id) VALUES (?)',
    [appointmentId]
  );
  return result.lastInsertRowId;
}

/** Mecânico registra o diagnóstico (o responsável é definido pelo admin, não aqui). */
export async function setDiagnosis(id: number, diagnosis: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE service_orders
     SET diagnosis = ?, status = 'em_diagnostico'
     WHERE id = ?`,
    [diagnosis.trim(), id]
  );
}

export async function updateStatus(id: number, status: ServiceOrderStatus): Promise<void> {
  const db = await getDatabase();
  const stamps =
    status === 'em_execucao'
      ? ", started_at = COALESCE(started_at, datetime('now'))"
      : status === 'concluida' || status === 'entregue'
        ? ", finished_at = COALESCE(finished_at, datetime('now'))"
        : '';

  // Mantém o status do agendamento coerente com o da OS (visível para cliente/admin).
  const appointmentStatus =
    status === 'concluida' || status === 'entregue'
      ? 'concluido'
      : status === 'aguardando'
        ? 'confirmado'
        : 'em_andamento';

  await db.withTransactionAsync(async () => {
    await db.runAsync(`UPDATE service_orders SET status = ?${stamps} WHERE id = ?`, [status, id]);
    await db.runAsync(
      `UPDATE appointments SET status = ?
       WHERE id = (SELECT appointment_id FROM service_orders WHERE id = ?)`,
      [appointmentStatus, id]
    );
  });
}

// ---- Fotos (RT8) ----

export async function addPhoto(serviceOrderId: number, uri: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO service_order_photos (service_order_id, uri) VALUES (?, ?)',
    [serviceOrderId, uri]
  );
}

export async function listPhotos(serviceOrderId: number): Promise<ServiceOrderPhoto[]> {
  const db = await getDatabase();
  return db.getAllAsync<ServiceOrderPhoto>(
    'SELECT * FROM service_order_photos WHERE service_order_id = ? ORDER BY created_at DESC',
    [serviceOrderId]
  );
}

// ---- Histórico (RF9) ----

export async function maintenanceHistoryByUser(
  userId: number
): Promise<MaintenanceHistoryItem[]> {
  const db = await getDatabase();
  // Soma os orçamentos aprovados por OS (pode haver mais de um: original + complementar),
  // garantindo uma linha por ordem de serviço no histórico.
  return db.getAllAsync<MaintenanceHistoryItem>(
    `SELECT so.id AS service_order_id, so.diagnosis, so.finished_at,
            b.total, v.id AS vehicle_id, v.brand, v.model, v.plate
     FROM service_orders so
     JOIN appointments a ON a.id = so.appointment_id
     JOIN vehicles v ON v.id = a.vehicle_id
     LEFT JOIN (
       SELECT service_order_id, SUM(total) AS total
       FROM budgets WHERE status = 'aprovado'
       GROUP BY service_order_id
     ) b ON b.service_order_id = so.id
     WHERE a.user_id = ? AND so.status IN ('concluida','entregue')
     ORDER BY so.finished_at DESC`,
    [userId]
  );
}
