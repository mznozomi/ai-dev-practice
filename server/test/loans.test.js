import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// 基準日時から offsetDays 日ずれた日本時間の日付（YYYY-MM-DD）を返す
function formatJstDate(offsetDays = 0) {
  const date = new Date(Date.now() + offsetDays * DAY_MS + JST_OFFSET_MS);
  return date.toISOString().slice(0, 10);
}

let server;
let baseUrl;
let db;
let adminPasswordHash;
let adminCookie;

const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'test-admin-password';

// 各テスト前にインメモリ DB を初期化する
function resetDatabase() {
  db.exec(`
    DROP TRIGGER IF EXISTS fail_item_update;
    DELETE FROM loans;
    DELETE FROM items;
    DELETE FROM users;
    DELETE FROM categories;
    DELETE FROM sqlite_sequence;
  `);

  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  insertCategory.run('ノートPC');
  insertCategory.run('モニター');

  const insertItem = db.prepare(
    'INSERT INTO items (code, name, category_id, status, note) VALUES (?, ?, ?, ?, ?)'
  );
  insertItem.run('PC-0001', 'ノートPC A', 1, 'available', '初期データ');
  insertItem.run('PC-0002', 'ノートPC B', 1, 'available', '初期データ');
  insertItem.run('PC-0003', 'ノートPC C', 1, 'available', '初期データ');
  insertItem.run('MON-0001', 'モニター A', 2, 'available', '初期データ');

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, department, role, password_hash) VALUES (?, ?, ?, ?, ?)'
  );
  insertUser.run('佐藤 花子', 'sato@example.com', '営業部', 'user', 'dummy');
  insertUser.run('鈴木 一郎', 'suzuki@example.com', '開発部', 'user', 'dummy');
  insertUser.run('山田 太郎', ADMIN_EMAIL, '総務部', 'admin', adminPasswordHash);
}

async function loginAsAdmin() {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie');
  assert.ok(setCookie, 'Set-Cookie が返ること');
  return setCookie.split(';')[0];
}

async function postLoan(body) {
  return fetch(`${baseUrl}/api/loans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify(body),
  });
}

async function postReturn(loanId) {
  return fetch(`${baseUrl}/api/loans/${loanId}/return`, {
    method: 'POST',
    headers: {
      Cookie: adminCookie,
    },
  });
}

describe('C-1 貸出・返却 API（loans.test.js）', () => {
  before(async () => {
    // import より前に環境変数を設定して、:memory: DB とテスト用シークレットを使わせる
    process.env.DB_PATH = ':memory:';
    process.env.SESSION_SECRET = 'test-session-secret';

    const { hashPassword } = await import('../utils/password.js');
    adminPasswordHash = await hashPassword(ADMIN_PASSWORD);

    const dbModule = await import('../db.js');
    db = dbModule.default;

    const appModule = await import('../index.js');
    const app = appModule.default;

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  beforeEach(async () => {
    resetDatabase();
    adminCookie = await loginAsAdmin();
  });

  // No.1 POST /api/loans 正常系：正常な貸出
  it('No.1 POST /api/loans: 正常な貸出で 201 が返り loans に登録・items が lent になる', async () => {
    const dueDate = formatJstDate(7);
    const res = await postLoan({ item_id: 1, user_id: 1, due_date: dueDate });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.item_id, 1);
    assert.equal(data.user_id, 1);
    assert.equal(data.due_date, dueDate);
    assert.equal(data.returned_at, null);

    const loanRow = db.prepare('SELECT * FROM loans WHERE id = ?').get(data.id);
    assert.ok(loanRow);
    assert.equal(loanRow.item_id, 1);
    assert.equal(loanRow.user_id, 1);

    const itemRow = db.prepare('SELECT status FROM items WHERE id = ?').get(1);
    assert.equal(itemRow.status, 'lent');
  });

  // No.2 POST /api/loans 異常系：同じ備品を二重貸出
  it('No.2 POST /api/loans: 同じ備品を二重貸出すると 409 が返る', async () => {
    const first = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(5) });
    assert.equal(first.status, 201);

    const second = await postLoan({ item_id: 1, user_id: 2, due_date: formatJstDate(5) });
    assert.equal(second.status, 409);
    const data = await second.json();
    assert.equal(data.error.code, 'CONFLICT');
    assert.equal(data.error.message, 'この備品は現在貸し出しできません');
  });

  // No.3 POST /api/loans 異常系：3点借りている社員に4点目
  it('No.3 POST /api/loans: 3点借りている社員に4点目を貸し出すと 409 が返る', async () => {
    const dueDate = formatJstDate(5);
    assert.equal((await postLoan({ item_id: 1, user_id: 1, due_date: dueDate })).status, 201);
    assert.equal((await postLoan({ item_id: 2, user_id: 1, due_date: dueDate })).status, 201);
    assert.equal((await postLoan({ item_id: 3, user_id: 1, due_date: dueDate })).status, 201);

    const fourth = await postLoan({ item_id: 4, user_id: 1, due_date: dueDate });
    assert.equal(fourth.status, 409);
    const data = await fourth.json();
    assert.equal(data.error.code, 'CONFLICT');
    assert.equal(data.error.message, '貸出上限（3点）に達しています');
  });

  // No.4 POST /api/loans 境界値：2点の社員に3点目
  it('No.4 POST /api/loans: 2点借りている社員に3点目を貸し出すと 201 が返る', async () => {
    const dueDate = formatJstDate(5);
    assert.equal((await postLoan({ item_id: 1, user_id: 1, due_date: dueDate })).status, 201);
    assert.equal((await postLoan({ item_id: 2, user_id: 1, due_date: dueDate })).status, 201);

    const third = await postLoan({ item_id: 3, user_id: 1, due_date: dueDate });
    assert.equal(third.status, 201);
    const itemRow = db.prepare('SELECT status FROM items WHERE id = ?').get(3);
    assert.equal(itemRow.status, 'lent');
  });

  // No.5 POST /api/loans 境界値：due_date が今日
  it('No.5 POST /api/loans: due_date が今日のときは 400 が返る', async () => {
    const res = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(0) });

    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
    assert.ok(
      data.error.details.some(
        (d) =>
          d.field === 'due_date' &&
          d.message === '返却予定日は翌日から14日後までの日付を指定してください'
      )
    );
  });

  // No.6 POST /api/loans 境界値：due_date が15日後
  it('No.6 POST /api/loans: due_date が15日後のときは 400 が返る', async () => {
    const res = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(15) });

    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
    assert.ok(
      data.error.details.some(
        (d) =>
          d.field === 'due_date' &&
          d.message === '返却予定日は翌日から14日後までの日付を指定してください'
      )
    );
  });

  // No.7 POST /api/loans 境界値：due_date が翌日
  it('No.7 POST /api/loans: due_date が翌日のときは 201 が返る', async () => {
    const res = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(1) });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.due_date, formatJstDate(1));
  });

  // No.8 POST /api/loans 境界値：due_date が14日後
  it('No.8 POST /api/loans: due_date が14日後のときは 201 が返る', async () => {
    const res = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(14) });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.due_date, formatJstDate(14));
  });

  // No.9 POST /api/loans/:id/return 正常系：正常な返却
  it('No.9 POST /api/loans/:id/return: 正常な返却で 200 が返り returned_at 記録・items が available になる', async () => {
    const loanRes = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(5) });
    assert.equal(loanRes.status, 201);
    const loan = await loanRes.json();

    const returnRes = await postReturn(loan.id);
    assert.equal(returnRes.status, 200);
    const updated = await returnRes.json();
    assert.ok(updated.returned_at);

    const loanRow = db.prepare('SELECT returned_at FROM loans WHERE id = ?').get(loan.id);
    assert.ok(loanRow.returned_at);

    const itemRow = db.prepare('SELECT status FROM items WHERE id = ?').get(1);
    assert.equal(itemRow.status, 'available');
  });

  // No.10 POST /api/loans/:id/return 異常系：返却済みの再返却
  it('No.10 POST /api/loans/:id/return: 返却済みの貸出を再返却すると 409 が返る', async () => {
    const loanRes = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(5) });
    assert.equal(loanRes.status, 201);
    const loan = await loanRes.json();

    assert.equal((await postReturn(loan.id)).status, 200);

    const secondReturnRes = await postReturn(loan.id);
    assert.equal(secondReturnRes.status, 409);
    const data = await secondReturnRes.json();
    assert.equal(data.error.code, 'CONFLICT');
    assert.equal(data.error.message, 'この貸出はすでに返却されています');
  });

  // No.11 POST /api/loans 異常系：ロールバック確認
  it('No.11 POST /api/loans: items 更新で失敗したときロールバックされ loans の件数が増えない', async () => {
    const beforeCount = db.prepare('SELECT COUNT(*) AS count FROM loans').get().count;

    db.exec(`
      CREATE TRIGGER fail_item_update BEFORE UPDATE OF status ON items
      BEGIN SELECT RAISE(ABORT, 'テスト用にわざと失敗させる'); END;
    `);

    try {
      const res = await postLoan({ item_id: 1, user_id: 1, due_date: formatJstDate(5) });
      assert.equal(res.status, 500);
      const data = await res.json();
      assert.equal(data.error.code, 'INTERNAL_ERROR');

      const afterCount = db.prepare('SELECT COUNT(*) AS count FROM loans').get().count;
      assert.equal(afterCount, beforeCount);

      const itemRow = db.prepare('SELECT status FROM items WHERE id = ?').get(1);
      assert.equal(itemRow.status, 'available');
    } finally {
      db.exec('DROP TRIGGER IF EXISTS fail_item_update;');
    }
  });
});
