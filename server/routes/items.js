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

export default router;
