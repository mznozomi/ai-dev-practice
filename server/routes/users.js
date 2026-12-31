import express from 'express';
import db from '../db.js';
import { requireLogin, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users（基本設計書 3章）
// password_hash はレスポンスに含めない
router.get('/', requireLogin, requireAdmin, (req, res, next) => {
  try {
    const users = db
      .prepare('SELECT id, name, email, department, role FROM users ORDER BY id ASC')
      .all();
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
});

export default router;
