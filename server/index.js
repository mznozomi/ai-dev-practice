import express from 'express';
import session from 'express-session';
import categoriesRouter from './routes/categories.js';
import itemsRouter from './routes/items.js';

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

// カテゴリ API（基本設計書 3章）
app.use('/api/categories', categoriesRouter);

// 備品 API（基本設計書 3章）
app.use('/api/items', itemsRouter);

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

app.listen(PORT, () => {
  console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});
