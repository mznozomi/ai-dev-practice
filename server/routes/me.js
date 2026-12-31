import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/me/loans（基本設計書 2章・3章・詳細設計書 2章）
router.get('/loans', (req, res, next) => {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'ログインしてください',
        },
      });
    }

    const loans = db
      .prepare(`
        SELECT
          loans.id,
          loans.item_id,
          items.code AS item_code,
          items.name AS item_name,
          categories.name AS category_name,
          loans.lent_at,
          loans.due_date
        FROM loans
        JOIN items ON loans.item_id = items.id
        JOIN categories ON items.category_id = categories.id
        WHERE loans.user_id = ? AND loans.returned_at IS NULL
        ORDER BY loans.due_date ASC, loans.id ASC
      `)
      .all(userId);

    res.status(200).json(loans);
  } catch (err) {
    next(err);
  }
});

export default router;
