import type * as SQLite from 'expo-sqlite';

/**
 * Criação do schema (RT7). Idempotente via IF NOT EXISTS.
 * Controla a versão do schema com PRAGMA user_version para evoluções futuras.
 */

const SCHEMA_VERSION = 2;

const CREATE_STATEMENTS = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('cliente','mecanico','admin')),
  phone TEXT,
  cep TEXT,
  address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  plate TEXT NOT NULL,
  color TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_date TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'solicitado',
  latitude REAL,
  longitude REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS service_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  mechanic_id INTEGER REFERENCES users(id),
  diagnosis TEXT,
  status TEXT NOT NULL DEFAULT 'aguardando',
  started_at TEXT,
  finished_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS service_order_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_order_id INTEGER NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  uri TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_order_id INTEGER NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','rejeitado')),
  total REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS budget_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  budget_id INTEGER NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('peca','servico')),
  description TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_vehicles_user ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_vehicle ON appointments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_service_orders_appointment ON service_orders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_budgets_order ON budgets(service_order_id);
CREATE INDEX IF NOT EXISTS idx_budget_items_budget ON budget_items(budget_id);
`;

export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let currentVersion = row?.user_version ?? 0;

  // v1: schema inicial + usuários demo.
  if (currentVersion < 1) {
    await db.execAsync(CREATE_STATEMENTS);
    await seedDefaultUsers(db);
    await db.execAsync('PRAGMA user_version = 1;');
    currentVersion = 1;
  }

  // v2: placa única no sistema todo (índice único em vehicles.plate).
  if (currentVersion < 2) {
    const duplicates = await db.getAllAsync<{ plate: string }>(
      'SELECT plate FROM vehicles GROUP BY plate HAVING COUNT(*) > 1'
    );
    if (duplicates.length === 0) {
      await db.execAsync(
        'CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicles_plate_unique ON vehicles(plate);'
      );
      await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
    } else {
      // Bases antigas podem ter a mesma placa em clientes diferentes. Não apagamos dados:
      // a regra segue garantida pelo repositório e o índice é criado no próximo início,
      // depois que as duplicatas forem removidas.
      console.warn(
        `[migrations] v2 adiada: placas duplicadas (${duplicates.map((d) => d.plate).join(', ')}).`
      );
    }
  }
}

/**
 * Cria usuários padrão (mecânico e admin) para permitir demonstração dos 3 perfis.
 * Senha padrão: "123456" (hash SHA-256 gerado em runtime pelo authRepository no 1º login
 * não se aplica aqui; usamos hash pré-calculado para não depender de async no seed).
 * Para simplicidade acadêmica, criamos com senha em texto marcada para troca.
 */
async function seedDefaultUsers(db: SQLite.SQLiteDatabase): Promise<void> {
  // Hash SHA-256 de "123456"
  const defaultHash =
    '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';
  await db.runAsync(
    `INSERT OR IGNORE INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, ?)`,
    ['Mecânico Demo', 'mecanico@oficina.com', defaultHash, 'mecanico']
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, ?)`,
    ['Admin Demo', 'admin@oficina.com', defaultHash, 'admin']
  );
}
