import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/users（基本設計書 3章）
// password_hash はレスポンスに含めない
router.get('/', (req, res, next) => {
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
