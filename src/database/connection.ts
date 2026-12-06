import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';

/**
 * Conexão única (singleton) com o SQLite (RT7).
 * Usa a API assíncrona do expo-sqlite (SDK 58+).
 */

const DB_NAME = 'oficina.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await runMigrations(db);
    dbInstance = db;
    return db;
  })();

  return initPromise;
}
