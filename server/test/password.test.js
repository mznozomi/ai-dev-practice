import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../utils/password.js';

describe('D-1 パスワードハッシュ・照合（password.test.js）', () => {
  it('ハッシュ化の結果が scrypt$<ソルト16進>$<ハッシュ16進> の形式になっている', async () => {
    const hashed = await hashPassword('password123');

    assert.match(hashed, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  });

  it('正しいパスワードで verifyPassword すると true になる', async () => {
    const hashed = await hashPassword('password123');
    const result = await verifyPassword('password123', hashed);

    assert.equal(result, true);
  });

  it('間違ったパスワードで verifyPassword すると false になる', async () => {
    const hashed = await hashPassword('password123');
    const result = await verifyPassword('wrong-password', hashed);

    assert.equal(result, false);
  });

  it('同じパスワードを2回ハッシュ化しても結果が異なる', async () => {
    const hashed1 = await hashPassword('password123');
    const hashed2 = await hashPassword('password123');

    assert.notEqual(hashed1, hashed2);
    assert.equal(await verifyPassword('password123', hashed1), true);
    assert.equal(await verifyPassword('password123', hashed2), true);
  });
});
