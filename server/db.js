import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const dbPath = fileURLToPath(new URL('./database.db', import.meta.url));
const db = new DatabaseSync(dbPath);

// 外部キー制約を有効にする
db.exec('PRAGMA foreign_keys = ON');

export default db;