import express from 'express';
import db from '../db.js';
import { requireLogin, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// 基準日時から offsetDays 日ずれた日本時間の日付（YYYY-MM-DD）を返す
function formatJstDate(baseMs, offsetDays = 0) {
  const date = new Date(baseMs + offsetDays * DAY_MS + JST_OFFSET_MS);
  return date.toISOString().slice(0, 10);
}

// 日本時間の現在日時（YYYY-MM-DD HH:MM:SS）を返す
function formatJstDateTime(baseMs) {
  const date = new Date(baseMs + JST_OFFSET_MS);
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 19)}`;
}

// 正の整数として解釈できるかを判定する（item_id・user_id 用）
function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

// YYYY-MM-DD 形式かつ実在する日付かを判定する
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// 貸出登録の入力チェック（詳細設計書 1章）
function validateLoanInput(body, nowMs) {
  const details = [];

  const itemId = parsePositiveInt(body?.item_id);
  if (itemId === null) {
    details.push({
      field: 'item_id',
      message: '備品と社員を指定してください',
    });
  }

  const userId = parsePositiveInt(body?.user_id);
  if (userId === null) {
    details.push({
      field: 'user_id',
      message: '備品と社員を指定してください',
    });
  }

  const dueDate = typeof body?.due_date === 'string' ? body.due_date.trim() : '';
  const minDueDate = formatJstDate(nowMs, 1);
  const maxDueDate = formatJstDate(nowMs, 14);
  if (!isValidDateString(dueDate) || dueDate < minDueDate || dueDate > maxDueDate) {
    details.push({
      field: 'due_date',
      message: '返却予定日は翌日から14日後までの日付を指定してください',
    });
  }

  return {
    details,
    value: {
      item_id: itemId,
      user_id: userId,
      due_date: dueDate,
    },
  };
}

// POST /api/loans（基本設計書 3章・詳細設計書 1章・2章・3章）
router.post('/', requireLogin, requireAdmin, (req, res, next) => {
  const nowMs = Date.now();
  const { details, value } = validateLoanInput(req.body ?? {}, nowMs);
  if (details.length > 0) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: '入力内容に誤りがあります',
        details,
      },
    });
  }

  let inTransaction = false;
  try {
    const item = db
      .prepare('SELECT id, status FROM items WHERE id = ?')
      .get(value.item_id);
    if (!item) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された備品は存在しません',
        },
      });
    }
    if (item.status !== 'available') {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この備品は現在貸し出しできません',
        },
      });
    }

    const user = db
      .prepare('SELECT id FROM users WHERE id = ?')
      .get(value.user_id);
    if (!user) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された社員は存在しません',
        },
      });
    }

    const activeLoanCount = db
      .prepare('SELECT COUNT(*) AS count FROM loans WHERE user_id = ? AND returned_at IS NULL')
      .get(value.user_id).count;
    if (activeLoanCount >= 3) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: '貸出上限（3点）に達しています',
        },
      });
    }

    const lentAt = formatJstDateTime(nowMs);

    db.exec('BEGIN');
    inTransaction = true;

    const insertResult = db
      .prepare('INSERT INTO loans (item_id, user_id, lent_at, due_date) VALUES (?, ?, ?, ?)')
      .run(value.item_id, value.user_id, lentAt, value.due_date);

    const updateResult = db
      .prepare("UPDATE items SET status = 'lent' WHERE id = ? AND status = 'available'")
      .run(value.item_id);
    if (updateResult.changes === 0) {
      db.exec('ROLLBACK');
      inTransaction = false;
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この備品は現在貸し出しできません',
        },
      });
    }

    db.exec('COMMIT');
    inTransaction = false;

    const created = db
      .prepare('SELECT id, item_id, user_id, lent_at, due_date, returned_at FROM loans WHERE id = ?')
      .get(insertResult.lastInsertRowid);

    res.status(201).json(created);
  } catch (err) {
    if (inTransaction) {
      try {
        db.exec('ROLLBACK');
      } catch (rollbackErr) {
        console.error('ロールバックに失敗しました:', rollbackErr);
      }
    }
    next(err);
  }
});

// POST /api/loans/:id/return（基本設計書 3章・詳細設計書 2章・3章）
router.post('/:id/return', requireLogin, requireAdmin, (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: '指定された貸出は存在しません',
      },
    });
  }

  let inTransaction = false;
  try {
    const loan = db
      .prepare('SELECT id, item_id, returned_at FROM loans WHERE id = ?')
      .get(id);
    if (!loan) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定された貸出は存在しません',
        },
      });
    }
    if (loan.returned_at !== null) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この貸出はすでに返却されています',
        },
      });
    }

    const returnedAt = formatJstDateTime(Date.now());

    db.exec('BEGIN');
    inTransaction = true;

    const updateLoanResult = db
      .prepare('UPDATE loans SET returned_at = ? WHERE id = ? AND returned_at IS NULL')
      .run(returnedAt, id);
    if (updateLoanResult.changes === 0) {
      db.exec('ROLLBACK');
      inTransaction = false;
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'この貸出はすでに返却されています',
        },
      });
    }

    db.prepare("UPDATE items SET status = 'available' WHERE id = ?").run(loan.item_id);

    db.exec('COMMIT');
    inTransaction = false;

    const updated = db
      .prepare('SELECT id, item_id, user_id, lent_at, due_date, returned_at FROM loans WHERE id = ?')
      .get(id);

    res.status(200).json(updated);
  } catch (err) {
    if (inTransaction) {
      try {
        db.exec('ROLLBACK');
      } catch (rollbackErr) {
        console.error('ロールバックに失敗しました:', rollbackErr);
      }
    }
    next(err);
  }
});

export default router;
