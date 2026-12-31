import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let server;
let baseUrl;
let db;
let adminPasswordHash;
let userPasswordHash;

const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'test-admin-password';
const USER_EMAIL = 'user@example.com';
const USER_PASSWORD = 'test-user-password';

function resetDatabase() {
  db.exec(`
    DELETE FROM loans;
    DELETE FROM items;
    DELETE FROM users;
    DELETE FROM categories;
    DELETE FROM sqlite_sequence;
  `);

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
  const cookie = res.headers.get('set-cookie').split(';')[0];
  const body = await res.json();
  return { cookie, body };
}

describe('D-1 認証・ユーザー情報漏えい防止（auth.test.js）', () => {
  before(async () => {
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

  beforeEach(() => {
    resetDatabase();
  });

  it('POST /api/auth/login: 成功時のレスポンスに password_hash が含まれない', async () => {
    const { body } = await loginAs(ADMIN_EMAIL, ADMIN_PASSWORD);

    assert.equal('password_hash' in body, false);
    assert.equal(JSON.stringify(body).includes('password_hash'), false);
    assert.equal(JSON.stringify(body).includes('scrypt$'), false);
  });

  it('POST /api/auth/login: 存在しないメールと誤ったパスワードで同じ 401 メッセージが返る', async () => {
    const noUserRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-found@example.com', password: USER_PASSWORD }),
    });
    const wrongPwRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: USER_EMAIL, password: 'wrong-password' }),
    });

    assert.equal(noUserRes.status, 401);
    assert.equal(wrongPwRes.status, 401);
    const noUserBody = await noUserRes.json();
    const wrongPwBody = await wrongPwRes.json();
    assert.deepEqual(noUserBody, wrongPwBody);
    assert.equal(noUserBody.error.message, 'メールアドレスまたはパスワードが正しくありません');
  });

  it('GET /api/auth/me: レスポンスに password_hash が含まれない', async () => {
    const { cookie } = await loginAs(USER_EMAIL, USER_PASSWORD);
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookie },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.email, USER_EMAIL);
    assert.equal('password_hash' in body, false);
    assert.equal(JSON.stringify(body).includes('password_hash'), false);
    assert.equal(JSON.stringify(body).includes('scrypt$'), false);
  });

  it('GET /api/users: 全ユーザーのレスポンスに password_hash が含まれない', async () => {
    const { cookie } = await loginAs(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await fetch(`${baseUrl}/api/users`, {
      headers: { Cookie: cookie },
    });

    assert.equal(res.status, 200);
    const users = await res.json();
    assert.equal(users.length, 2);
    for (const user of users) {
      assert.equal('password_hash' in user, false);
    }
    assert.equal(JSON.stringify(users).includes('password_hash'), false);
    assert.equal(JSON.stringify(users).includes('scrypt$'), false);
  });
});
