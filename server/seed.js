import db from './db.js';
import { hashPassword } from './utils/password.js';

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// 基準日時から offsetDays 日ずれた日本時間の日付（YYYY-MM-DD）を返す
function formatJstDate(baseMs, offsetDays = 0) {
  const date = new Date(baseMs + offsetDays * DAY_MS + JST_OFFSET_MS);
  return date.toISOString().slice(0, 10);
}

// 基準日時から offsetDays 日ずれた日本時間の日時（YYYY-MM-DD HH:MM:SS）を返す
function formatJstDateTime(baseMs, offsetDays = 0, time = '10:00:00') {
  return `${formatJstDate(baseMs, offsetDays)} ${time}`;
}

const nowMs = Date.now();

const categories = ['ノートPC', 'モニター', 'プロジェクター', 'その他'];

const items = [
  // カテゴリ1：ノートPC
  { code: 'PC-0001', name: 'ノートPC A（14インチ）', category_id: 1, status: 'lent', location: '本社3F キャビネットA', note: '会議・外出用' },
  { code: 'PC-0002', name: 'ノートPC B（16インチ）', category_id: 1, status: 'available', location: '本社3F キャビネットB', note: '開発用' },
  // カテゴリ2：モニター
  { code: 'MON-0001', name: '27インチ 4Kモニター', category_id: 2, status: 'lent', location: '本社2F 執務室', note: 'USB-C対応' },
  { code: 'MON-0002', name: '24インチ フルHDモニター', category_id: 2, status: 'available', location: '本社2F 倉庫棚1', note: 'HDMIケーブル付属' },
  // カテゴリ3：プロジェクター
  { code: 'PRJ-0001', name: '会議室プロジェクター', category_id: 3, status: 'available', location: '第1会議室', note: 'リモコン付き' },
  { code: 'PRJ-0002', name: '旧型プロジェクター', category_id: 3, status: 'retired', location: null, note: '故障のため廃棄' },
  // カテゴリ4：その他
  { code: 'ETC-0001', name: '延長コード 100%銅線', category_id: 4, status: 'available', location: '本社3F 備品庫', note: '3m・6口' },
  { code: 'ETC-0002', name: 'Webカメラ', category_id: 4, status: 'available', location: null, note: 'マイク内蔵' },
];

const initialPassword = process.env.SEED_INITIAL_PASSWORD;
if (!initialPassword || initialPassword.trim() === '') {
  console.error('環境変数 SEED_INITIAL_PASSWORD が設定されていません（.env に設定して npm run seed で実行してください）');
  process.exit(1);
}

const users = [
  { name: '山田 太郎', email: 'admin@example.com', department: '総務部', role: 'admin' },
  { name: '佐藤 花子', email: 'sato@example.com', department: '営業部', role: 'user' },
  { name: '鈴木 一郎', email: 'suzuki@example.com', department: '開発部', role: 'user' },
];

// 同じ初期パスワードでもユーザーごとに別ソルトでハッシュ化する（トランザクション開始前に完了）
const usersWithHash = await Promise.all(
  users.map(async (user) => ({
    ...user,
    password_hash: await hashPassword(initialPassword),
  }))
);

const loans = [
  // 貸出中（PC-0001：佐藤 花子）
  {
    item_id: 1,
    user_id: 2,
    lent_at: formatJstDateTime(nowMs, -3, '10:00:00'),
    due_date: formatJstDate(nowMs, 7),
    returned_at: null,
  },
  // 貸出中（MON-0001：鈴木 一郎）
  {
    item_id: 3,
    user_id: 3,
    lent_at: formatJstDateTime(nowMs, -1, '14:00:00'),
    due_date: formatJstDate(nowMs, 10),
    returned_at: null,
  },
  // 返却済み（PC-0002：佐藤 花子）
  {
    item_id: 2,
    user_id: 2,
    lent_at: formatJstDateTime(nowMs, -14, '09:30:00'),
    due_date: formatJstDate(nowMs, -7),
    returned_at: formatJstDateTime(nowMs, -8, '17:00:00'),
  },
];

db.exec('BEGIN');
try {
  // 外部キーの参照元を壊さないよう、子テーブルから順に削除する
  db.exec('DELETE FROM loans;');
  db.exec('DELETE FROM items;');
  db.exec('DELETE FROM users;');
  db.exec('DELETE FROM categories;');
  db.exec('DELETE FROM sqlite_sequence;');

  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  for (const name of categories) {
    insertCategory.run(name);
  }

  const insertItem = db.prepare(
    'INSERT INTO items (code, name, category_id, status, location, note) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const item of items) {
    insertItem.run(item.code, item.name, item.category_id, item.status, item.location, item.note);
  }

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, department, role, password_hash) VALUES (?, ?, ?, ?, ?)'
  );
  for (const user of usersWithHash) {
    insertUser.run(user.name, user.email, user.department, user.role, user.password_hash);
  }

  const insertLoan = db.prepare(
    'INSERT INTO loans (item_id, user_id, lent_at, due_date, returned_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const loan of loans) {
    insertLoan.run(loan.item_id, loan.user_id, loan.lent_at, loan.due_date, loan.returned_at);
  }

  db.exec('COMMIT');
  console.log('サンプルデータを投入しました');
} catch (err) {
  db.exec('ROLLBACK');
  console.error('サンプルデータの投入に失敗しました:', err);
  process.exit(1);
}
