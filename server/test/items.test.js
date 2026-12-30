import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let server;
let baseUrl;
let db;

// 各テスト前にインメモリ DB を初期化する
function resetDatabase() {
  db.exec(`
    DELETE FROM loans;
    DELETE FROM items;
    DELETE FROM users;
    DELETE FROM categories;
    DELETE FROM sqlite_sequence;
  `);

  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  insertCategory.run('ノートPC');
  insertCategory.run('その他');

  const insertItem = db.prepare(
    'INSERT INTO items (code, name, category_id, status, note) VALUES (?, ?, ?, ?, ?)'
  );
  insertItem.run('PC-0001', 'ノートPC A', 1, 'available', '初期データ');
  insertItem.run('ETC-0001', '延長コード 100%銅線', 2, 'available', '初期データ');
  insertItem.run('PRJ-0001', '廃棄済みプロジェクター', 2, 'retired', '廃棄済み');
}

describe('B-2 備品 API（items.test.js）', () => {
  before(async () => {
    // import より前に環境変数を設定して、:memory: DB とテスト用シークレットを使わせる
    process.env.DB_PATH = ':memory:';
    process.env.SESSION_SECRET = 'test-session-secret';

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

  beforeEach(() => {
    resetDatabase();
  });

  // No.1 POST /api/items 正常系：必須項目をすべて指定
  it('No.1 POST /api/items: 必須項目をすべて指定すると 201 で登録される', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0002',
        name: 'ノートPC B',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.code, 'PC-0002');
    assert.equal(data.name, 'ノートPC B');
    assert.equal(data.category_id, 1);
    assert.equal(data.status, 'available');
    assert.equal(data.note, null);
  });

  // No.2 POST /api/items 異常系：name が空
  it('No.2 POST /api/items: name が空のときは 400 と所定のメッセージが返る', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0003',
        name: '   ',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
    assert.equal(data.error.message, '入力内容に誤りがあります');
    assert.ok(
      data.error.details.some(
        (d) => d.field === 'name' && d.message === '備品名は1〜50文字で入力してください'
      )
    );
  });

  // No.3 POST /api/items 境界値：name が50文字
  it('No.3 POST /api/items: name が50文字のときは 201 で登録される', async () => {
    const name50 = 'あ'.repeat(50);
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0004',
        name: name50,
        category_id: 1,
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.name, name50);
  });

  // No.4 POST /api/items 境界値：name が51文字
  it('No.4 POST /api/items: name が51文字のときは 400 が返る', async () => {
    const name51 = 'あ'.repeat(51);
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0005',
        name: name51,
        category_id: 1,
      }),
    });

    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
    assert.ok(
      data.error.details.some(
        (d) => d.field === 'name' && d.message === '備品名は1〜50文字で入力してください'
      )
    );
  });

  // No.5 POST /api/items 異常系：同じ code
  it('No.5 POST /api/items: 同じ code のときは 409 が返る', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0001',
        name: '重複テスト備品',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 409);
    const data = await res.json();
    assert.equal(data.error.code, 'CONFLICT');
    assert.equal(data.error.message, 'この備品コードはすでに使われています');
  });

  // No.6 GET /api/items 異常系：keyword に ' OR '1'='1
  it("No.6 GET /api/items: keyword に ' OR '1'='1 を渡しても全件が返らない", async () => {
    const res = await fetch(
      `${baseUrl}/api/items?keyword=${encodeURIComponent("' OR '1'='1")}`
    );

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.total, 0);
    assert.deepEqual(data.items, []);
  });
});
