import express from 'express';
import db from '../db.js';

const router = express.Router();

// LIKE 検索で %・_・\ をワイルドカードではなく文字として扱うためのエスケープ
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// GET /api/items（基本設計書 3章・詳細設計書 4章）
router.get('/', (req, res, next) => {
  try {
    const keyword = typeof req.query.keyword === 'string' ? req.query.keyword.trim() : '';

    // 廃棄（retired）の備品は常に除外する
    let sql = `
      SELECT
        items.id,
        items.code,
        items.name,
        items.category_id,
        categories.name AS category_name,
        items.status,
        items.note
      FROM items
      JOIN categories ON items.category_id = categories.id
      WHERE items.status != 'retired'
    `;
    const params = [];

    // キーワードがある場合のみ WHERE 句の形を追加し、値は必ずプレースホルダで渡す
    if (keyword !== '') {
      const pattern = `%${escapeLike(keyword)}%`;
      sql += ` AND (items.name LIKE ? ESCAPE '\\' OR items.code LIKE ? ESCAPE '\\')`;
      params.push(pattern, pattern);
    }

    sql += ' ORDER BY items.id ASC';

    const items = db.prepare(sql).all(...params);
    res.status(200).json({
      items,
      total: items.length,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id（基本設計書 3章・詳細設計書 2章）
router.get('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された備品は存在しません',
        },
      });
    }

    const item = db
      .prepare(`
        SELECT
          items.id,
          items.code,
          items.name,
          items.category_id,
          categories.name AS category_name,
          items.status,
          items.note,
          loans.id AS current_loan_id,
          users.name AS borrower_name,
          loans.due_date AS due_date
        FROM items
        JOIN categories ON items.category_id = categories.id
        LEFT JOIN loans ON loans.item_id = items.id AND loans.returned_at IS NULL
        LEFT JOIN users ON users.id = loans.user_id
        WHERE items.id = ?
      `)
      .get(id);

    if (!item) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された備品は存在しません',
        },
      });
    }

    res.status(200).json(item);
  } catch (err) {
    next(err);
  }
});

export default router;
