import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const dbPath = process.env.DB_PATH || fileURLToPath(new URL('./database.db', import.meta.url));
const db = new DatabaseSync(dbPath);

// 外部キー制約を有効にする
db.exec('PRAGMA foreign_keys = ON');

// テーブル定義（基本設計書 2章）
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','lent','retired')),
    location TEXT,
    note TEXT
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    department TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES items(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    lent_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    due_date TEXT NOT NULL,
    returned_at TEXT
  );
`);

// 既存 DB マイグレーション：items テーブルに location カラムがなければ追加する（CR-01）
const itemColumns = db.prepare('PRAGMA table_info(items)').all();
if (!itemColumns.some((col) => col.name === 'location')) {
  db.exec('ALTER TABLE items ADD COLUMN location TEXT');
}

export default db;