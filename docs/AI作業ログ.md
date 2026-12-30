# AI作業ログ

### A-1 設計書読込（API の権限整理）
- 渡したコンテキスト：基本設計書 3章（API 一覧）
- プロンプト（要約）：API 一覧の情報をもとに、一般社員と管理者で使える API の違いを表にまとめる
- 自分で確認したこと：A_設計書読込チェックシート.md の内容
- 採用／修正／不採用：採用
- 学んだこと：権限は画面で隠すだけでなく、API 側で管理者と一般社員を分けて制御する必要がある

### A-1 設計書・ルール確認（DB アクセス・bcrypt の可否）
- 渡したコンテキスト：PROJECT_RULES.md、docs/design 配下の設計書一式
- プロンプト（要約）：「このプロジェクトで DB にアクセスするには？」「パスワードのハッシュ化に bcrypt を使ってもいい？」を平易な言葉で確認
- 自分で確認したこと：DB は `server/db.js` が export する `db`（`node:sqlite`）を使うこと、`bcrypt` は禁止で `node:crypto` の `scrypt` を使うこと
- 採用／修正／不採用：採用
- 学んだこと：指定外の npm パッケージ（`bcrypt` など）は使わず、Node.js 標準機能で実装する

### A-1 server/package.json 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章
- プロンプト（要約）：`"type": "module"`、`npm run dev`（`node --env-file=.env --watch index.js`）、`npm test`（`node --test`）を満たす `server/package.json` を作成
- 自分で確認したこと：指定外パッケージが含まれていないこと、`type` と `scripts` が要件どおりであること
- 採用／修正／不採用：採用
- 学んだこと：`dotenv` や `nodemon` を使わず、Node.js 標準の `--env-file`・`--watch`・`--test` で構成できる

### A-1 server/index.js 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章（初回は `server/db.js` と誤指定）
- プロンプト（要約）：Express（3001番）・JSON 受け取り・`express-session`・`/api/health`・共通エラーハンドラ（500 応答）を実装
- 自分で確認したこと：初回はファイル名を `server/db.js` と誤指定したため、AI の確認を受けて `server/index.js` に修正して再依頼。`SESSION_SECRET` 未設定時の起動停止・Cookie 設定（`httpOnly: true`、`sameSite: 'lax'`）・500 応答形式（詳細設計書 2章）を確認
- 採用／修正／不採用：修正して採用（ファイル名の誤指定を訂正）
- 学んだこと：AI に依頼するときはファイル名と役割が一致しているか確認する。エラー詳細はサーバーログにのみ出し、レスポンスには汎用メッセージだけ返す

### A-1 server/db.js 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章
- プロンプト（要約）：`node:sqlite` の `DatabaseSync` で接続し、`PRAGMA foreign_keys = ON` を設定して `db` を export する `server/db.js` を作成
- 自分で確認したこと：`node:sqlite` 使用、`server/database.db` への接続、`PRAGMA foreign_keys = ON` 設定、`db` の export
- 採用／修正／不採用：採用
- 学んだこと：SQLite はデフォルトで外部キー制約が無効なため、接続直後に `PRAGMA foreign_keys = ON` を実行する必要がある

### A-1 server/.env.example 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章、.gitignore
- プロンプト（要約）：`SESSION_SECRET` の設定例を含む `server/.env.example` を作成（コピーして `server/.env` を作成する前提）
- 自分で確認したこと：`.env.example` に秘密情報の実値が含まれていないこと、`.gitignore` に `.env` が記載されていること
- 採用／修正／不採用：採用
- 学んだこと：`.env` はコミットせず、設定項目だけを書いた `.env.example` をリポジトリに置く

### A-1 client/ 土台作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章
- プロンプト（要約）：Vite + React + `react-router-dom` で `client/` を作成し、`vite.config.js` の `server.proxy` に `'/api': 'http://localhost:3001'` を設定（`rewrite` なし）
- 自分で確認したこと：`vite.config.js` で `/api` が `rewrite` で消えていないこと、指定外パッケージが入っていないこと
- 採用／修正／不採用：採用
- 学んだこと：Express 側も `/api/...` 付きでルートを受けるため、Vite の `proxy` では `rewrite` を付けない

### A-1 client/src/api/client.js 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章（および詳細設計書 2章）
- プロンプト（要約）：`fetch` をラップし、エラー時は詳細設計書 2章の `error` を投げる共通関数を作成
- 自分で確認したこと：相対パス `/api/...`・`credentials: 'same-origin'`・`204` 応答時に `res.json()` を呼ばない処理・通信エラーや非 JSON 応答時の `ApiError` 送出
- 採用／修正／不採用：採用
- 学んだこと：204 No Content やサーバー停止時の応答で `res.json()` が失敗しないよう配慮する必要がある

### A-1 client/src/App.jsx・Layout.jsx 作成
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 1章・4章
- プロンプト（要約）：画面一覧のルーティングと共通ヘッダーを作成（各画面は「未実装」の仮表示）
- 自分で確認したこと：`/login`・`/items`・`/items/new`・`/items/:id`・`/items/:id/edit`・`/mypage` の定義、`/items/new` が `/items/:id` より前にあること、共通ヘッダーの要素
- 採用／修正／不採用：採用
- 学んだこと：動的ルート（`/items/:id`）より静的ルート（`/items/new`）を先に書くと誤判定を防げる

### A-1 Git ブランチ修正・PR 手順の確認
- 渡したコンテキスト：`git log --oneline`、`git status` の出力
- プロンプト（要約）：すべて `main` にコミットしてしまったため作業ブランチに移す方法と、PR 作成〜マージ手順を確認
- 自分で確認したこと：ブランチを切り、`main` を土台作成前のコミットに戻し、PR 本文にセルフレビューチェックリストを貼る手順
- 採用／修正／不採用：採用
- 学んだこと：実装を始める前に作業ブランチを切る。`git reset --hard` の前には必ず `git log --oneline` でコミットハッシュを確認する
