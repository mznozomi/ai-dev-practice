import express from 'express';
import db from '../db.js';
import { verifyPassword } from '../utils/password.js';
import { requireLogin } from '../middleware/auth.js';

const router = express.Router();

const LOGIN_ERROR_RESPONSE = {
  error: {
    code: 'UNAUTHORIZED',
    message: 'メールアドレスまたはパスワードが正しくありません',
  },
};

// ユーザー不在時にも同等の照合コストをかけて応答時間差を抑えるためのダミーハッシュ
const DUMMY_PASSWORD_HASH = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;

// POST /api/auth/login（基本設計書 3章・詳細設計書 2章・5章）
router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (email === '' || password === '') {
      return res.status(401).json(LOGIN_ERROR_RESPONSE);
    }

    const user = db
      .prepare(
        'SELECT id, name, email, department, role, password_hash FROM users WHERE email = ?'
      )
      .get(email);

    const storedHash = user ? user.password_hash : DUMMY_PASSWORD_HASH;
    const isMatch = await verifyPassword(password, storedHash);
    if (!user || !isMatch) {
      return res.status(401).json(LOGIN_ERROR_RESPONSE);
    }

    req.session.regenerate((err) => {
      if (err) {
        return next(err);
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      // password_hash はレスポンスに含めない
      res.status(200).json({
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
      });
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout（基本設計書 3章）
router.post('/logout', requireLogin, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }

    res.clearCookie('connect.sid', {
      httpOnly: true,
      sameSite: 'lax',
    });
    res.status(204).send();
  });
});

// GET /api/auth/me（基本設計書 3章・詳細設計書 2章・5章）
router.get('/me', requireLogin, (req, res, next) => {
  try {
    const userId = req.session.userId;

    // password_hash は取得・返却しない
    const user = db
      .prepare('SELECT id, name, email, department, role FROM users WHERE id = ?')
      .get(userId);

    if (!user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'ログインしてください',
        },
      });
    }

    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});

export default router;
