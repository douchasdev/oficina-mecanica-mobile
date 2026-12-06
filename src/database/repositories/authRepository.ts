import { getDatabase } from '../connection';
import { hashPassword } from '../../utils/hash';
import type { User, UserRole } from '../../types';

/**
 * Operações de autenticação local (RF1 / RT7).
 */

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  phone?: string | null;
  cep?: string | null;
  address?: string | null;
}

export async function register(input: RegisterInput): Promise<User> {
  const db = await getDatabase();

  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM users WHERE email = ?',
    [input.email.trim().toLowerCase()]
  );
  if (existing) {
    throw new Error('Já existe uma conta com este e-mail.');
  }

  const passwordHash = await hashPassword(input.password);
  const result = await db.runAsync(
    `INSERT INTO users (name, email, password_hash, role, phone, cep, address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.email.trim().toLowerCase(),
      passwordHash,
      input.role ?? 'cliente',
      input.phone ?? null,
      input.cep ?? null,
      input.address ?? null,
    ]
  );

  const user = await findById(result.lastInsertRowId);
  if (!user) throw new Error('Falha ao criar usuário.');
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const db = await getDatabase();
  const passwordHash = await hashPassword(password);

  const user = await db.getFirstAsync<User & { password_hash: string }>(
    'SELECT * FROM users WHERE email = ?',
    [email.trim().toLowerCase()]
  );

  if (!user || user.password_hash !== passwordHash) {
    throw new Error('E-mail ou senha inválidos.');
  }

  return stripPassword(user);
}

export async function findById(id: number): Promise<User | null> {
  const db = await getDatabase();
  const user = await db.getFirstAsync<User & { password_hash: string }>(
    'SELECT * FROM users WHERE id = ?',
    [id]
  );
  return user ? stripPassword(user) : null;
}

/** Lista mecânicos (para o admin atribuir à ordem de serviço). */
export async function listMechanics(): Promise<User[]> {
  const db = await getDatabase();
  return db.getAllAsync<User>(
    `SELECT id, name, email, role, phone, cep, address, created_at
     FROM users WHERE role = 'mecanico' ORDER BY name`
  );
}

function stripPassword(row: User & { password_hash: string }): User {
  const { password_hash, ...user } = row;
  return user;
}
