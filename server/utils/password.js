import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

const ALGORITHM = 'scrypt';
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const HEX_REGEX = /^[0-9a-f]+$/i;

/**
 * パスワードを scrypt でハッシュ化し、
 * `scrypt$<ソルト16進>$<ハッシュ16進>` の形式で返す。
 */
export async function hashPassword(password) {
  if (typeof password !== 'string') {
    throw new TypeError('パスワードは文字列で指定してください');
  }

  const saltHex = randomBytes(SALT_BYTES).toString('hex');
  const derivedKey = await scrypt(password, saltHex, KEY_LENGTH);
  const hashHex = derivedKey.toString('hex');

  return `${ALGORITHM}$${saltHex}$${hashHex}`;
}

/**
 * 平文パスワードと保存済みハッシュを timingSafeEqual で照合する。
 */
export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string') {
    return false;
  }

  const parts = stored.split('$');
  if (parts.length !== 3) {
    return false;
  }

  const [algorithm, saltHex, hashHex] = parts;
  if (
    algorithm !== ALGORITHM ||
    saltHex.length !== SALT_BYTES * 2 ||
    hashHex.length !== KEY_LENGTH * 2 ||
    !HEX_REGEX.test(saltHex) ||
    !HEX_REGEX.test(hashHex)
  ) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, saltHex, KEY_LENGTH);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}
