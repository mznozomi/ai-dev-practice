import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let server;
let baseUrl;
let db;
let adminPasswordHash;
let userPasswordHash;
let adminCookie;

const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'test-admin-password';
const USER_EMAIL = 'user@example.com';
const USER_PASSWORD = 'test-user-password';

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

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, department, role, password_hash) VALUES (?, ?, ?, ?, ?)'
  );
  insertUser.run('山田 太郎', ADMIN_EMAIL, '総務部', 'admin', adminPasswordHash);
  insertUser.run('佐藤 花子', USER_EMAIL, '営業部', 'user', userPasswordHash);
}

async function loginAs(email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie');
  assert.ok(setCookie, 'Set-Cookie が返ること');
  return setCookie.split(';')[0];
}

describe('B-2 備品 API（items.test.js）', () => {
  before(async () => {
    // import より前に環境変数を設定して、:memory: DB とテスト用シークレットを使わせる
    process.env.DB_PATH = ':memory:';
    process.env.SESSION_SECRET = 'test-session-secret';

    const { hashPassword } = await import('../utils/password.js');
    adminPasswordHash = await hashPassword(ADMIN_PASSWORD);
    userPasswordHash = await hashPassword(USER_PASSWORD);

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
    adminCookie = await loginAs(ADMIN_EMAIL, ADMIN_PASSWORD);
  });

  // No.1 POST /api/items 正常系：必須項目をすべて指定
  it('No.1 POST /api/items: 必須項目をすべて指定すると 201 で登録される', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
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
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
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
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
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
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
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
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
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
      `${baseUrl}/api/items?keyword=${encodeURIComponent("' OR '1'='1")}`,
      { headers: { Cookie: adminCookie } }
    );

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.total, 0);
    assert.deepEqual(data.items, []);
  });

  // D-1 権限チェック（POST /api/items）
  it('D-1 POST /api/items: 未ログインで呼ぶと 401 が返る', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'PC-0101',
        name: '未ログイン登録テスト',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 401);
    const data = await res.json();
    assert.equal(data.error.code, 'UNAUTHORIZED');
    assert.equal(data.error.message, 'ログインしてください');
  });

  it('D-1 POST /api/items: 一般社員（role: user）で呼ぶと 403 が返る', async () => {
    const userCookie = await loginAs(USER_EMAIL, USER_PASSWORD);
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userCookie,
      },
      body: JSON.stringify({
        code: 'PC-0102',
        name: '一般社員登録テスト',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 403);
    const data = await res.json();
    assert.equal(data.error.code, 'FORBIDDEN');
    assert.equal(data.error.message, 'この操作を行う権限がありません');
  });

  it('D-1 POST /api/items: 管理者（role: admin）で呼ぶと 201 が返る', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0103',
        name: '管理者登録テスト',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.code, 'PC-0103');
    assert.equal(data.name, '管理者登録テスト');
  });

  // CR-01 保管場所（location）のテスト
  it('CR-01 POST /api/items: location を指定して 201 で登録される', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0201',
        name: '保管場所テスト備品',
        category_id: 1,
        location: '本社3F キャビネットA',
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.location, '本社3F キャビネットA');
  });

  it('CR-01 POST /api/items: location を省略しても 201 で登録され null になる', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0202',
        name: '保管場所省略備品',
        category_id: 1,
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.location, null);
  });

  it('CR-01 POST /api/items: location が50文字のときは 201 で登録される', async () => {
    const location50 = '場'.repeat(50);
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0203',
        name: '保管場所50文字備品',
        category_id: 1,
        location: location50,
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.location, location50);
  });

  it('CR-01 POST /api/items: location が51文字のときは 400 が返る', async () => {
    const location51 = '場'.repeat(51);
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0204',
        name: '保管場所51文字備品',
        category_id: 1,
        location: location51,
      }),
    });

    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
    assert.ok(
      data.error.details.some(
        (d) =>
          d.field === 'location' &&
          d.message === '保管場所は50文字以内で入力してください'
      )
    );
  });

  it('CR-01 PUT /api/items/:id: 更新で location を変更できる', async () => {
    const res = await fetch(`${baseUrl}/api/items/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        name: 'ノートPC A',
        category_id: 1,
        location: '本社5F 倉庫棚B',
      }),
    });

    assert.equal(res.status, 200);
    const updated = await res.json();
    assert.equal(updated.location, '本社5F 倉庫棚B');

    const detailRes = await fetch(`${baseUrl}/api/items/1`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(detailRes.status, 200);
    const detail = await detailRes.json();
    assert.equal(detail.location, '本社5F 倉庫棚B');
  });

  it('CR-01 GET /api/items: location がキーワード検索の対象になっている', async () => {
    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'PC-0205',
        name: '検索確認用備品',
        category_id: 1,
        location: '別館4F 保管室99',
      }),
    });
    assert.equal(createRes.status, 201);

    const searchRes = await fetch(
      `${baseUrl}/api/items?keyword=${encodeURIComponent('保管室99')}`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(searchRes.status, 200);
    const data = await searchRes.json();
    assert.equal(data.total, 1);
    assert.equal(data.items[0].code, 'PC-0205');
    assert.equal(data.items[0].location, '別館4F 保管室99');
  });

  // BR-01 検索で「100%」の % をワイルドカードではなく文字として扱う回帰テスト
  it('BR-01 GET /api/items: keyword=100% で 100% を含む備品だけが返り、100 のみの備品は返らない', async () => {
    const withPercentRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'ETC-0201',
        name: '延長コード 100%銅線（テスト用）',
        category_id: 2,
      }),
    });
    assert.equal(withPercentRes.status, 201);

    const withoutPercentRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        code: 'CBL-0202',
        name: 'HDMIケーブル 100cm',
        category_id: 2,
      }),
    });
    assert.equal(withoutPercentRes.status, 201);

    const searchRes = await fetch(
      `${baseUrl}/api/items?keyword=${encodeURIComponent('100%')}`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(searchRes.status, 200);
    const data = await searchRes.json();

    // 初期データの ETC-0001（延長コード 100%銅線）と登録した ETC-0201 の2件のみ返る
    assert.equal(data.total, 2);
    assert.ok(data.items.some((item) => item.code === 'ETC-0201'));
    assert.equal(data.items.some((item) => item.code === 'CBL-0202'), false);
    assert.ok(data.items.every((item) => item.name.includes('100%')));
  });
});
