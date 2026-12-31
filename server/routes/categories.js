import express from 'express';
import db from '../db.js';
import { requireLogin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/categories（基本設計書 3章）
router.get('/', requireLogin, (req, res, next) => {
  try {
    const categories = db
      .prepare('SELECT id, name FROM categories ORDER BY id ASC')
      .all();
    res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
});

export default router;
