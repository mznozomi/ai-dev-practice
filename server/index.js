import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import categoriesRouter from './routes/categories.js';
import itemsRouter from './routes/items.js';
import usersRouter from './routes/users.js';
import loansRouter from './routes/loans.js';
import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';

const PORT = Number(process.env.PORT) || 3001;
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.trim() === '') {
  console.error('環境変数 SESSION_SECRET が設定されていません');
  process.exit(1);
}

const app = express();

// JSON リクエストボディの受け取り
app.use(express.json());

// セッション設定（詳細設計書 5章）
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
    },
  })
);

// 稼働確認 API（基本設計書 3章）
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// 認証 API（基本設計書 3章）
app.use('/api/auth', authRouter);

// カテゴリ API（基本設計書 3章）
app.use('/api/categories', categoriesRouter);

// 備品 API（基本設計書 3章）
app.use('/api/items', itemsRouter);

// 社員 API（基本設計書 3章）
app.use('/api/users', usersRouter);

// 貸出 API（基本設計書 3章）
app.use('/api/loans', loansRouter);

// ログイン中社員 API（基本設計書 3章）
app.use('/api/me', meRouter);

// 共通エラーハンドラ（詳細設計書 2章）
app.use((err, req, res, next) => {
  console.error('サーバーエラー:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'サーバーでエラーが発生しました',
    },
  });
});

export default app;

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  app.listen(PORT, () => {
    console.log(`サーバーが起動しました: http://localhost:${PORT}`);
  });
}
