import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Persistent storage for user accounts and sessions, using SQLite via Node's built-in node:sqlite.
 * No extra server or native module is needed. The file path comes from AUTH_DB_PATH.
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const defaultPath = path.join(here, '..', '..', 'data', 'app.db');

let db = null;

export function getDb() {
  if (db) return db;
  const file = process.env.AUTH_DB_PATH?.trim() || defaultPath;
  if (file !== ':memory:') mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  `);
  migrate(db);
  return db;
}

/** Adds columns introduced after the first release. Safe to run on an existing database. */
function migrate(connection) {
  const columns = connection.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!columns.includes('full_name')) connection.exec('ALTER TABLE users ADD COLUMN full_name TEXT');
  if (!columns.includes('terms_accepted_at')) connection.exec('ALTER TABLE users ADD COLUMN terms_accepted_at TEXT');
}

/** Test hook: closes the connection so a test can use a fresh database file. */
export function closeDb() {
  if (db) db.close();
  db = null;
}
