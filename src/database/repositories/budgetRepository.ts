import { getDatabase } from '../connection';
import type { Budget, BudgetItem, BudgetItemType, BudgetStatus } from '../../types';

/**
 * Orçamentos e itens (RF6, RF7 / RT7).
 */

export interface NewBudgetItem {
  type: BudgetItemType;
  description: string;
  quantity: number;
  unit_price: number;
}

export async function findByServiceOrder(serviceOrderId: number): Promise<Budget | null> {
  const db = await getDatabase();
  // Ordena por id (monotônico) para pegar sempre o orçamento mais recente, sem
  // ambiguidade de desempate que o created_at (precisão de segundos) causa.
  return db.getFirstAsync<Budget>(
    'SELECT * FROM budgets WHERE service_order_id = ? ORDER BY id DESC LIMIT 1',
    [serviceOrderId]
  );
}

export async function listByServiceOrder(serviceOrderId: number): Promise<Budget[]> {
  const db = await getDatabase();
  return db.getAllAsync<Budget>(
    'SELECT * FROM budgets WHERE service_order_id = ? ORDER BY id DESC',
    [serviceOrderId]
  );
}

export async function listItems(budgetId: number): Promise<BudgetItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<BudgetItem>('SELECT * FROM budget_items WHERE budget_id = ?', [
    budgetId,
  ]);
}

/**
 * Cria um orçamento com itens, em transação. Marca a OS como aguardando aprovação.
 * Retorna o id do orçamento criado.
 */
export async function createWithItems(
  serviceOrderId: number,
  items: NewBudgetItem[]
): Promise<number> {
  if (items.length === 0) throw new Error('Inclua ao menos um item no orçamento.');
  const db = await getDatabase();
  const total = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  let budgetId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      'INSERT INTO budgets (service_order_id, status, total) VALUES (?, ?, ?)',
      [serviceOrderId, 'pendente', total]
    );
    budgetId = res.lastInsertRowId;
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO budget_items (budget_id, type, description, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?)`,
        [budgetId, item.type, item.description.trim(), item.quantity, item.unit_price]
      );
    }
    // Reabre a OS: mesmo se estava concluída, volta a aguardar aprovação e limpa o fim.
    await db.runAsync(
      "UPDATE service_orders SET status = 'aguardando_aprovacao', finished_at = NULL WHERE id = ?",
      [serviceOrderId]
    );
    // Propaga ao agendamento: reabre para "em andamento" (não fica mais "concluído").
    await db.runAsync(
      `UPDATE appointments SET status = 'em_andamento'
       WHERE id = (SELECT appointment_id FROM service_orders WHERE id = ?)`,
      [serviceOrderId]
    );
  });

  return budgetId;
}

/** Cliente aprova/rejeita (RF7). Aprovar move a OS para execução. */
export async function setStatus(
  budgetId: number,
  status: BudgetStatus,
  serviceOrderId: number
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE budgets SET status = ? WHERE id = ?', [status, budgetId]);
    const orderStatus = status === 'aprovado' ? 'em_execucao' : 'em_diagnostico';
    await db.runAsync('UPDATE service_orders SET status = ? WHERE id = ?', [
      orderStatus,
      serviceOrderId,
    ]);
    // Agendamento segue em andamento enquanto a OS está em execução/ajustes.
    await db.runAsync(
      `UPDATE appointments SET status = 'em_andamento'
       WHERE id = (SELECT appointment_id FROM service_orders WHERE id = ?)`,
      [serviceOrderId]
    );
  });
}
