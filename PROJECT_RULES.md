# PROJECT_RULES.md

## システム概要
株式会社サンプル商会の社内備品（ノートPC・プロジェクターなど約300点）の貸出・返却を管理するWebシステム。
総務部の管理者が貸出・返却を記録し、一般社員は自分の貸出中備品をマイページで確認できる。
紙の台帳では把握しにくかった「誰が何を借りているか」を即座に確認できるようにする。

## 技術スタック
- フロントエンド：React（Vite）+ react-router-dom
- バックエンド：Node.js + Express + express-session
- DB：node:sqlite（DatabaseSync）
- 認証：express-session + node:crypto（scrypt）

## ディレクトリ構成
ai-dev-practice/
├── PROJECT_RULES.md
├── client/          ← React + Vite
├── server/          ← Express + node:sqlite
└── docs/            ← 設計書・AI作業ログなど

## コーディング規約
- ES Modules（"type": "module"）を使う
- DBアクセスは必ず server/db.js が export する db を使う
- SQL は必ずプレースホルダを使う（文字列連結禁止）
- エラーレスポンスは詳細設計書 2章の形式に従う
- 日時は日本時間で扱う

## 使ってはいけないもの
- sqlite3、better-sqlite3 などの別の SQLite ライブラリ
- ORM（Prisma、Sequelize、TypeORM など）
- 指定外の npm パッケージ
  - 使ってよいのは **express・express-session・react-router-dom のみ**
- bcrypt（パスワードハッシュは node:crypto の scrypt を使う）