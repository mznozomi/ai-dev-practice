import express from 'express';
import db from '../db.js';
import { requireLogin, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const ITEM_CODE_REGEX = /^[A-Z]{2,4}-[0-9]{4}$/;

// 備品コード・備品名・カテゴリ・備考の入力チェック（詳細設計書 1章）
function validateItemInput(body, { requireCode = true } = {}) {
  const details = [];
  const rawCode = body?.code;
  const rawName = body?.name;
  const rawCategoryId = body?.category_id;
  const rawLocation = body?.location;
  const rawNote = body?.note;

  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (requireCode && !ITEM_CODE_REGEX.test(code)) {
    details.push({
      field: 'code',
      message: '備品コードは「英大文字2〜4文字-数字4桁」で入力してください',
    });
  }

  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (name.length < 1 || name.length > 50) {
    details.push({
      field: 'name',
      message: '備品名は1〜50文字で入力してください',
    });
  }

  let categoryId = null;
  if (typeof rawCategoryId === 'number' || (typeof rawCategoryId === 'string' && rawCategoryId.trim() !== '')) {
    const parsed = Number(rawCategoryId);
    if (Number.isInteger(parsed) && parsed > 0) {
      const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(parsed);
      if (category) {
        categoryId = category.id;
      }
    }
  }
  if (categoryId === null) {
    details.push({
      field: 'category_id',
      message: 'カテゴリを選択してください',
    });
  }

  let location = null;
  if (rawLocation !== undefined && rawLocation !== null) {
    if (typeof rawLocation !== 'string' || rawLocation.length > 50) {
      details.push({
        field: 'location',
        message: '保管場所は50文字以内で入力してください',
      });
    } else if (rawLocation !== '') {
      location = rawLocation;
    }
  }

  let note = null;
  if (rawNote !== undefined && rawNote !== null) {
    if (typeof rawNote !== 'string' || rawNote.length > 200) {
      details.push({
        field: 'note',
        message: '備考は200文字以内で入力してください',
      });
    } else if (rawNote !== '') {
      note = rawNote;
    }
  }

  return { details, value: { code, name, category_id: categoryId, location, note } };
}

// LIKE 検索で %・_・\ をワイルドカードではなく文字として扱うためのエスケープ
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// GET /api/items（基本設計書 3章・詳細設計書 4章）
router.get('/', requireLogin, (req, res, next) => {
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
        items.location,
        items.note
      FROM items
      JOIN categories ON items.category_id = categories.id
      WHERE items.status != 'retired'
    `;
    const params = [];

    // キーワードがある場合のみ WHERE 句の形を追加し、値は必ずプレースホルダで渡す
    if (keyword !== '') {
      const pattern = `%${escapeLike(keyword)}%`;
      sql += ` AND (items.name LIKE ? ESCAPE '\\' OR items.code LIKE ? ESCAPE '\\' OR items.location LIKE ? ESCAPE '\\')`;
      params.push(pattern, pattern, pattern);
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
router.get('/:id', requireLogin, (req, res, next) => {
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
          items.location,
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

// POST /api/items（基本設計書 3章・詳細設計書 1章・2章・3章）
router.post('/', requireLogin, requireAdmin, (req, res, next) => {
  try {
    const { details, value } = validateItemInput(req.body ?? {}, { requireCode: true });
    if (details.length > 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: '入力内容に誤りがあります',
          details,
        },
      });
    }

    const result = db
      .prepare('INSERT INTO items (code, name, category_id, location, note) VALUES (?, ?, ?, ?, ?)')
      .run(value.code, value.name, value.category_id, value.location, value.note);

    const created = db
      .prepare(`
        SELECT
          items.id,
          items.code,
          items.name,
          items.category_id,
          categories.name AS category_name,
          items.status,
          items.location,
          items.note
        FROM items
        JOIN categories ON items.category_id = categories.id
        WHERE items.id = ?
      `)
      .get(result.lastInsertRowid);

    res.status(201).json(created);
  } catch (err) {
    if (err?.message?.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この備品コードはすでに使われています',
        },
      });
    }
    next(err);
  }
});

// PUT /api/items/:id（基本設計書 3章・詳細設計書 1章・2章）
router.put('/:id', requireLogin, requireAdmin, (req, res, next) => {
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

    const existing = db.prepare('SELECT id FROM items WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された備品は存在しません',
        },
      });
    }

    const { details, value } = validateItemInput(req.body ?? {}, { requireCode: false });
    if (details.length > 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: '入力内容に誤りがあります',
          details,
        },
      });
    }

    db.prepare('UPDATE items SET name = ?, category_id = ?, location = ?, note = ? WHERE id = ?').run(
      value.name,
      value.category_id,
      value.location,
      value.note,
      id
    );

    const updated = db
      .prepare(`
        SELECT
          items.id,
          items.code,
          items.name,
          items.category_id,
          categories.name AS category_name,
          items.status,
          items.location,
          items.note
        FROM items
        JOIN categories ON items.category_id = categories.id
        WHERE items.id = ?
      `)
      .get(id);

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/items/:id（基本設計書 3章・詳細設計書 2章・3章）
router.delete('/:id', requireLogin, requireAdmin, (req, res, next) => {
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

    const existing = db.prepare('SELECT id, status FROM items WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された備品は存在しません',
        },
      });
    }

    if (existing.status === 'lent') {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: '貸出中の備品は廃棄できません',
        },
      });
    }

    if (existing.status === 'retired') {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この備品はすでに廃棄されています',
        },
      });
    }

    const result = db
      .prepare("UPDATE items SET status = 'retired' WHERE id = ? AND status = 'available'")
      .run(id);

    if (result.changes === 0) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この備品は廃棄できません',
        },
      });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
