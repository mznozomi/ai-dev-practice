# AI作業ログ

### A-1 設計書読込（API の権限整理）
- 渡したコンテキスト：基本設計書 3章（API 一覧）
- プロンプト（要約）：API 一覧の情報をもとに、一般社員と管理者で使える API の違いを表にまとめる
- 自分で確認したこと：A_設計書読込チェックシート.md の内容
- 採用／修正／不採用：採用
- 学んだこと：権限は画面で隠すだけでなく、API 側で管理者と一般社員を分けて制御する必要がある

### A-1 設計書・ルール確認（DB アクセス・bcrypt の可否）
- 渡したコンテキスト：PROJECT_RULES.md、docs/design 配下の設計書一式
- プロンプト（要約）：「このプロジェクトで DB にアクセスするには？」「パスワードのハッシュ化に bcrypt を使ってもいい？」を確認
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


### B-1 server/db.js テーブル定義追加
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章、server/db.js
- プロンプト（要約）：`categories`・`items`・`users`・`loans` の4テーブル分の `CREATE TABLE IF NOT EXISTS` を `db.exec` で追加。初回出力で `items.category_id`・`loans.item_id`・`loans.user_id` の書き方が設計書の見え方と異なったため、テーブル定義を提示して修正を依頼
- 自分で確認したこと：全4テーブルのカラム・型・制約（`NOT NULL`・`UNIQUE`・`DEFAULT`・`CHECK`・`REFERENCES`）を基本設計書 2章と照合。インメモリ DB にて `PRAGMA foreign_key_list` と外部キー違反時の拒否（`FOREIGN KEY constraint failed`）を確認
- 採用／修正／不採用：修正して採用（テーブル制約 `FOREIGN KEY (...) REFERENCES ...` からカラム制約 `REFERENCES ...` に変更）
- 学んだこと：SQLite では `REFERENCES`（カラム制約）と `FOREIGN KEY (...) REFERENCES ...`（テーブル制約）の動作は同じで、外部キーの確認は `PRAGMA table_info` ではなく `PRAGMA foreign_key_list` で行う。既存 `database.db` がある場合、`CREATE TABLE IF NOT EXISTS` では保存済みの定義文自体は書き換わらない

### B-1 外部キー指定方法（FOREIGN KEY と REFERENCES）の確認
- 渡したコンテキスト：server/db.js
- プロンプト（要約）：`FOREIGN KEY` で指定する場合と `REFERENCES` で指定する場合の違いを平易な言葉で確認
- 自分で確認したこと：どちらも本体は `REFERENCES` で SQLite の動作は同じこと、どちらの書き方でも `PRAGMA foreign_keys = ON` が必要なこと
- 採用／修正／不採用：採用（理解確認）
- 学んだこと：1列だけの外部キーはどちらの書き方でも動作は同じだが、複数列をまとめた複合外部キーは `FOREIGN KEY (...) REFERENCES ...` でしか書けない
- そのため、この記載のままでよいと判断

### B-1 server/seed.js 作成
- 渡したコンテキスト：PROJECT_RULES.md、サンプルデータ・結合テスト・書式.txt 1章、server/db.js
- プロンプト（要約）：実行のたびに全削除＋`DELETE FROM sqlite_sequence;` で入れ直す `server/seed.js` を作成（`categories` 4件、`items` 8件・`lent` 2件・`retired` 1件・`%` 含む1件・`PC-0001` 含む、`users` 管理者1名・一般2名・`password_hash` は仮 `"dummy"`、`loans` 貸出中2件・返却済1件、日付は実行日基準）
- 自分で確認したこと：子→親の削除順（`loans` → `items` → `users` → `categories`）、トランザクションとプレースホルダ（`?`）の使用、`items.status = 'lent'` の2件と `loans` の貸出中2件の整合、空 DB 作成直後でも `DELETE FROM sqlite_sequence;` が成功すること
- 採用／修正／不採用：採用
- 学んだこと：外部キー制約が有効な DB では子テーブルから順に削除する必要がある。日付は実行日（日本時間）基準で計算することで、何度実行しても一貫したテストデータになる


### B-2 カテゴリ一覧API（GET /api/categories）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、server/index.js、server/db.js
- プロンプト（要約）：カテゴリ一覧を `200` で返す `GET /api/categories` を実装
- 自分で確認したこと：`server/routes/categories.js` の作成と `server/index.js` への登録、成功時 `200`、`db.prepare` 使用（外部入力なしの固定 SQL）、エラー時の `next(err)` 委譲
- 採用／修正／不採用：採用
- 学んだこと：外部入力を受け取らない固定 SQL でも `db.prepare` を使い、エラーは共通エラーハンドラに委譲する

### B-2 備品一覧・検索API（GET /api/items）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、詳細設計書 4章、server/routes/items.js
- プロンプト（要約）：`keyword` で備品名・備品コードの部分一致検索（前後空白除去・空なら条件なし・`%`/`_` は `ESCAPE`・`retired` 除外・`{ items, total }` 返却・プレースホルダ必須）を実装
- 自分で確認したこと：インメモリ SQLite でキーワードなし・空白のみ（`retired` 除外）、`%`（`ETC-0001` のみ）、`_`（0件）、`' OR '1'='1`（0件）、前後空白付き `  PC-0001  ` を確認
- 採用／修正／不採用：採用
- 学んだこと：`LIKE` 検索で `%`・`_` を文字として扱うには `\` も含めてエスケープし、`ESCAPE '\'` を指定する必要がある。組み立てるのは WHERE 句の形だけで、値は必ず `?` で渡す

### B-2 備品詳細API（GET /api/items/:id）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、詳細設計書 2章、server/routes/items.js
- プロンプト（要約）：備品詳細を返す `GET /api/items/:id` を実装（存在しない場合は `404`、成功時は `200`）
- 自分で確認したこと：不正な ID・存在しない ID で `404`（`指定された備品は存在しません`）、貸出中の場合は `current_loan_id`・`borrower_name`・`due_date` を `LEFT JOIN` で含めること、`password_hash` を返さないこと、`WHERE items.id = ?` を使用していること
- 採用／修正／不採用：採用
- 学んだこと：詳細画面でも不要な機密カラム（`password_hash`）は最初から `SELECT` に含めない

### B-2 備品登録API（POST /api/items）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、詳細設計書 1章・2章・3章、server/routes/items.js
- プロンプト（要約）：`code`・`name`・`category_id`・`note` のサーバー側入力チェック、詳細設計書 2章のエラー形式、重複 `code` で `409`、成功時 `201`、プレースホルダ必須で `POST /api/items` を実装
- 自分で確認したこと：全4項目のルール・メッセージが詳細設計書 1章と一致していること、`node:sqlite` の `UNIQUE constraint failed: items.code` を検知して `409`（`この備品コードはすでに使われています`）を返すこと、共通関数 `validateItemInput` への切り出し、すべての SQL が `?` を使っていること
- 採用／修正／不採用：採用
- 学んだこと：重複チェックは DB の `UNIQUE` 制約違反を捕捉すると、同時リクエストでも整合性を保てる

### B-2 備品更新API（PUT /api/items/:id）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、詳細設計書 1章・2章、server/routes/items.js
- プロンプト（要約）：`name`・`category_id`・`note` のみ更新する `PUT /api/items/:id` を実装（入力チェック・存在しない場合 `404`・成功時 `200`）
- 自分で確認したこと：`validateItemInput(..., { requireCode: false })` の再利用、`code` と `status` を更新しないこと、存在チェック（`404`）とプレースホルダ（`?`）の使用
- 採用／修正／不採用：採用
- 学んだこと：登録と更新で入力チェック関数を共有すると、ルールやメッセージの食い違いを防げる

### B-2 備品廃棄API（DELETE /api/items/:id）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、詳細設計書 2章・3章、server/routes/items.js
- プロンプト（要約）：`status` を `retired` に変更する `DELETE /api/items/:id` を実装（貸出中は `409`、存在しない場合は `404`、成功時は `204`）
- 自分で確認したこと：物理削除せず `UPDATE items SET status = 'retired' WHERE id = ? AND status = 'available'` で更新すること、貸出中で `409`（`貸出中の備品は廃棄できません`）、既に廃棄済みで `409`、成功時 `204`（本文なし）
- 採用／修正／不採用：採用
- 学んだこと：論理削除（`retired` への状態変更）は条件付き `UPDATE` にすると状態遷移の競合を防げる

### B-2 テスト準備（server/index.js・server/db.js）
- 渡したコンテキスト：server/index.js、server/db.js
- プロンプト（要約）：テストから読み込めるよう `app` を `export` し、直接実行時のみ `listen` するよう変更。テストで `:memory:` DB を使えるよう `DB_PATH` を参照するよう変更
- 自分で確認したこと：`path.resolve` を使った直接実行判定（Windows・相対パス対応）、通常起動時は `server/database.db` のままでテスト時のみ `:memory:` に切り替わること
- 採用／修正／不採用：採用
- 学んだこと：`app.listen` を直接実行時のみに制限すると、テストコードから `app` を安全に `import` して `app.listen(0)` で起動できる

### B-2 備品APIテスト（server/test/items.test.js）
- 渡したコンテキスト：docs/B-2_テストケース一覧.md、PROJECT_RULES.md、server/index.js、server/db.js
- プロンプト（要約）：`supertest` を使わず `app.listen(0)` + `fetch` + `:memory:` DB でテストケース一覧の全6件を実装し、不足ケースを提案
- 自分で確認したこと：`node --test server/test/items.test.js` で 6/6 成功（No.1〜No.6）。不足ケース（`GET` の `%`/`_`/空白/`retired` 除外、`code`/`category_id`/`note` の境界・異常、`GET /:id`・`PUT`・`DELETE`・`GET /api/categories`）の提案を確認
- 採用／修正／不採用：採用
- 学んだこと：`process.env.DB_PATH = ':memory:'` と `SESSION_SECRET` を動的 `import` より前に設定すると、本番用 DB を汚さずに API テストを実行できる


### B-2 重複ファイル（server/routes/routes/）の確認と削除
- 渡したコンテキスト：`git status` の出力（`routes/routes/categories.js`・`routes/routes/items.js`）
- プロンプト（要約）：`server/routes/routes/` 配下の2ファイルが無意味な重複か確認し、不要なら削除して動作確認する
- 自分で確認したこと：SHA-256 ハッシュ比較で正規ファイル（`server/routes/categories.js`・`server/routes/items.js`）と完全一致していること、`git grep "routes/routes"` で参照がないことを確認。`git rm -r -f server/routes/routes` で削除後、`node --test server/test/items.test.js` が 6/6 成功し、`git status` から重複ファイルが消えたことを確認
- 採用／修正／不採用：修正して採用（重複フォルダを削除）
- 学んだこと：コミット前の `git status` 確認が不要ファイルの混入防止に有効。削除前は内容一致と参照有無を必ず確認してから `git rm` し、削除後にテストを再実行して安全性を確かめる


### B-3 備品一覧画面（client/src/pages/ItemsPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章・4章、詳細設計書 2章・4章、client/src/api/client.js、client/src/App.jsx
- プロンプト（要約）：キーワード検索フォーム（検索・クリアボタン）つきの備品一覧画面を `client/src/pages/ItemsPage.jsx` に実装し、`client/src/App.jsx` の `/items` に接続する
- 自分で確認したこと：`GET /api/items?keyword=...` に `encodeURIComponent(searchKeyword.trim())` で問い合わせること、一覧テーブル・件数（`total`）・状態ラベル（貸出可／貸出中／廃棄）・詳細画面（`/items/:id`）へのリンクを表示すること、`loading`（`読み込み中...`）・該当なし（`該当する備品がありません。`）・`401`（`/login` 遷移）・`400`（`fieldErrors`）・`403`/`409`（`errorMessage`）・通信エラーや `500` 時の汎用エラー表示が実装されていること
- 採用／修正／不採用：採用
- 学んだこと：正常時だけでなく、`loading`・該当なし・各 HTTP エラー・通信エラーの状態を分けて描画すると、API 失敗時にも画面が真っ白になるのを防げる

### B-3 備品詳細画面（client/src/pages/ItemDetailPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章・4章、詳細設計書 2章、client/src/api/client.js、client/src/App.jsx
- プロンプト（要約）：備品詳細・廃棄確認ダイアログつきの `client/src/pages/ItemDetailPage.jsx` を実装し、`client/src/App.jsx` の `/items/:id` に接続する
- 自分で確認したこと：`GET /api/items/:id` で詳細を表示し、貸出中（`status === 'lent'`）のときだけ借りている社員・返却予定日を表示すること、管理者かつ非廃棄時に編集リンク（`/items/:id/edit`）と廃棄ボタンを表示すること、廃棄は `window.confirm` で確認し `DELETE /api/items/:id` 成功後に `/items` へ遷移すること、`404` 時に `指定された備品は存在しません` と一覧への戻りリンクを表示すること、`submitting` で二重送信を防いでいること
- 採用／修正／不採用：採用
- 学んだこと：削除・廃棄などの操作は確認ダイアログと送信中フラグを組み合わせることで、誤操作や二重リクエストを防げる

### B-3 備品登録画面（client/src/pages/ItemFormPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章・4章、詳細設計書 1章・2章、client/src/api/client.js、client/src/App.jsx
- プロンプト（要約）：カテゴリ一覧を取得して `POST /api/items` で備品を登録する `client/src/pages/ItemFormPage.jsx` を実装し、`client/src/App.jsx` の `/items/new` に接続する
- 自分で確認したこと：`App.jsx` で `/items/new` が `/items/:id` より前に定義されていること、初期表示で `GET /api/categories` を取得すること、`noValidate` を指定して `400` 応答の `details` を `fieldErrors` に反映し各項目の下にエラーを表示すること、エラー時に入力用 state（`code`・`name`・`categoryId`・`note`）をクリアせず値を保持すること、`409`・`403`・通信エラー時の表示と `401` 時の `/login` 遷移、登録成功時に詳細画面（`/items/${created.id}`）へ遷移すること
- 採用／修正／不採用：採用
- 学んだこと：バリデーションエラー時に入力用 state を書き換えず `fieldErrors` のみ更新することで、他の項目の入力値を消さずにエラーメッセージを出せる

### B-3 備品編集画面（client/src/pages/ItemFormPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章・4章、詳細設計書 1章・2章、client/src/pages/ItemFormPage.jsx、client/src/App.jsx
- プロンプト（要約）：既存の `ItemFormPage.jsx` を再利用して備品編集に対応させ、`client/src/App.jsx` の `/items/:id/edit` に接続する
- 自分で確認したこと：`useParams()` の `id` 有無（`isEdit`）で登録・編集を切り替え、`Promise.all` で `GET /api/categories` と `GET /api/items/:id` を並列取得して初期値を設定すること、`code` 入力欄を `disabled={isEdit}` で変更不可にし、`PUT /api/items/:id` では `name`・`category_id`・`note` のみ送信すること、`404` 時の表示と成功時の `/items/${id}` 遷移、`400`・`403`・`409`・通信エラー時の表示が揃っていること
- 採用／修正／不採用：採用
- 学んだこと：登録と編集でフォームコンポーネントを共用すると、入力項目やエラー表示の実装を二重管理せずに済む。初期データの並列取得には `Promise.all` を使い、アンマウント後の state 更新は `active` フラグで防ぐ


### C-1 社員一覧API（GET /api/users）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、server/routes/categories.js、server/index.js
- プロンプト（要約）：貸出画面で借りる社員を選ぶため、`password_hash` を除いて社員一覧を `200` で返す `GET /api/users` を実装
- 自分で確認したこと：`server/routes/users.js` の作成と `server/index.js` への登録、`SELECT id, name, email, department, role FROM users ORDER BY id ASC` で `password_hash` を含めないこと、`200` 応答と `db.prepare` 使用（インメモリ DB 検証・`npm test` 6/6 成功）
- 採用／修正／不採用：採用
- 学んだこと：貸出選択用の一覧 API でも `password_hash` は最初から `SELECT` に含めない。管理者限定の権限制御は後続の認証フェーズでミドルウェア適用が必要

### C-1 貸出API（POST /api/loans）
- 渡したコンテキスト：PROJECT_RULES.md、詳細設計書 1章・2章・3章、docs/C-1_ロジック整理.md、server/index.js
- プロンプト（要約）：入力チェック・日本時間での `due_date` 範囲判定（翌日〜14日後）・備品／社員存在チェック・貸出上限3点チェック・トランザクション（`BEGIN` / `COMMIT` / `ROLLBACK`）を備えた `POST /api/loans` を実装
- 自分で確認したこと：`400`（当日・15日後・`2026-02-30`・不正 ID）、`404`（存在しない備品・社員）、`409`（廃棄済み・貸出中・4点目）、`201`（翌日・14日後・3点目）と `items.status` の `lent` 更新、`lent_at` の日本時間記録、全 SQL でのプレースホルダ（`?`）使用（インメモリ DB 検証・`npm test` 6/6 成功）
- 採用／修正／不採用：採用
- 学んだこと：日付範囲のチェックは日本時間基準で計算し、`YYYY-MM-DD` 形式と実在日付の両方を検証する。複数テーブルを更新する処理は `BEGIN` / `COMMIT` / `ROLLBACK` で囲み、失敗時に整合性を保つ

### C-1 返却API（POST /api/loans/:id/return）
- 渡したコンテキスト：PROJECT_RULES.md、詳細設計書 2章・3章、docs/C-1_ロジック整理.md、server/routes/loans.js
- プロンプト（要約）：存在チェック・返却済みチェック・トランザクション（`BEGIN` / `COMMIT` / `ROLLBACK`）で `returned_at` と `items.status` を更新する `POST /api/loans/:id/return` を実装
- 自分で確認したこと：不正 ID・存在しない ID で `404`、返却済みで `409`（`この貸出はすでに返却されています`）、正常時 `200` で日本時間の `returned_at` 記録と `items.status` の `available` 更新、全 SQL でのプレースホルダ（`?`）使用（インメモリ DB 検証・`npm test` 6/6 成功）
- 採用／修正／不採用：採用
- 学んだこと：返却処理も `returned_at IS NULL` を条件に含めた `UPDATE` とトランザクションを組み合わせることで、二重返却や更新途中の不整合を防げる

### C-1 備品詳細画面の貸出・返却機能（client/src/pages/ItemDetailPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 4章、詳細設計書 2章、client/src/pages/ItemDetailPage.jsx
- プロンプト（要約）：備品詳細画面に、`GET /api/users` で社員を選んで `POST /api/loans` を呼ぶ「貸し出す」ボタンと、`POST /api/loans/:id/return` を呼ぶ「返却する」ボタンを追加し、詳細設計書 2章のエラー表示に対応
- 自分で確認したこと：貸出可（`available`）時に貸出フォーム・貸出中（`lent`）時に返却ボタン（確認ダイアログ付き）を表示、`400` は項目下赤字で入力値保持、`401` は `/login` 遷移、`403`/`404`/`409`/通信エラー時も詳細画面が真っ白にならないこと、`submitting` による二重送信防止、`client` の `npm run build` 成功
- 採用／修正／不採用：採用
- 学んだこと：貸出・返却のような操作失敗時も `item` 表示を残したまま上部アラートや項目エラーを出すことで、利用者が画面を失わずに対処できる

### C-1 貸出・返却APIテスト（server/test/loans.test.js）
- 渡したコンテキスト：docs/C-1_テストケース一覧.md、PROJECT_RULES.md、server/test/items.test.js
- プロンプト（要約）：`supertest` を使わず `app.listen(0)` + `fetch` + `:memory:` DB で全11ケースを実装し、ロールバック確認では `items` の `UPDATE` を失敗させるトリガーを作って `finally` で必ず `DROP TRIGGER` する
- 自分で確認したこと：`npm test` で 17/17 成功（`items.test.js` 6件 + `loans.test.js` 11件）。No.11 のロールバックテストで `500 INTERNAL_ERROR` が返り、`loans` 件数が増えず `items.status` が `available` のままであること、`finally` で `DROP TRIGGER IF EXISTS fail_item_update;` が実行されること
- 採用／修正／不採用：採用
- 学んだこと：SQLite の `BEFORE UPDATE` トリガーで意図的に例外を起こすと、トランザクションのロールバックが正しく機能しているかを自動テストで確実に検証できる


### D-1 パスワードハッシュ・照合関数（server/utils/password.js）
- 渡したコンテキスト：PROJECT_RULES.md、詳細設計書 5章
- プロンプト（要約）：`node:crypto` の `scrypt`（ソルト16バイト・鍵長64バイト、`scrypt$<ソルト16進>$<ハッシュ16進>`）と `timingSafeEqual` を使い、`hashPassword` と `verifyPassword` を実装
- 自分で確認したこと：`bcrypt` 不使用、保存形式が `^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$` に一致すること、同じパスワードで毎回異なるハッシュが生成されること、正誤判定と不正形式（`'dummy'`・`null`）で例外を出さず `false` を返すこと
- 採用／修正／不採用：採用
- 学んだこと：`timingSafeEqual` はバッファ長が異なると例外になるため、事前に形式・文字長・バイト長を確認してから比較する

### D-1 パスワード関数単体テスト（server/test/password.test.js）
- 渡したコンテキスト：PROJECT_RULES.md、server/utils/password.js
- プロンプト（要約）：`node:test` で形式・正しいパスワード（`true`）・誤ったパスワード（`false`）・2回ハッシュ化で異なる結果になることを検証する単体テストを作成
- 自分で確認したこと：`npm test` で `password.test.js` 4件を含め 21/21 成功
- 採用／修正／不採用：採用
- 学んだこと：暗号・認証関数はランダムソルトにより出力が毎回変わるため、完全一致ではなく形式検証と `verifyPassword` での往復検証でテストする

### D-1 サンプルデータのハッシュ化対応（server/seed.js・server/package.json）
- 渡したコンテキスト：server/utils/password.js、server/seed.js、server/package.json、サンプルデータ・結合テスト・書式.txt
- プロンプト（要約）：`seed.js` の `users` の `password_hash` を `hashPassword` によるハッシュに更新（初期パスワードは `.env` の `SEED_INITIAL_PASSWORD` から取得）し、`package.json` に `"seed"` スクリプトを追加
- 自分で確認したこと：設計書の「値はリポジトリに書かない」に従い、仮パスワードのハードコードを避けて `.env` 方式を維持。未設定時は終了コード `1` で停止し、設定時は3名とも別ソルトの `scrypt$` ハッシュが入り `verifyPassword` がすべて `true` になることを一時 DB で確認（`categories`・`items`・`loans` は維持）
- 採用／修正／不採用：採用（設計書と照合して `.env` 方式を維持）
- 学んだこと：初期パスワードをコードに直接書かず環境変数から読むことで、リポジトリへの秘密情報混入を防げる

### D-1 認証API（POST /api/auth/login・logout、GET /api/auth/me）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章、詳細設計書 2章・5章、server/utils/password.js、server/index.js
- プロンプト（要約）：`login`（統一 `401`・`verifyPassword`・`req.session.regenerate` で `userId` と `role` 保存・`password_hash` 除外）・`logout`（セッション破棄・`204`）・`me`（未ログイン `401`・`password_hash` 除外）を実装
- 自分で確認したこと：存在しないメール／誤ったパスワード／空入力で同一の `401` 応答（`メールアドレスまたはパスワードが正しくありません`）、ログイン時 `Set-Cookie`（`HttpOnly`・`SameSite=Lax`）、ログアウト時 `204` と Cookie クリア、ログイン中 `GET /api/auth/me` が `200` で `password_hash` なし、ログアウト後は `401` になることを確認
- 採用／修正／不採用：採用
- 学んだこと：セッション固定攻撃対策としてログイン成功時に `req.session.regenerate` を呼び、失敗理由はメール存在有無を悟らせない統一メッセージにする

### D-1 自分の貸出中一覧API（GET /api/me/loans）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 2章・3章、server/index.js
- プロンプト（要約）：ログイン中ユーザーの貸出中（`returned_at IS NULL`）一覧を `200` で返す `GET /api/me/loans` を実装（未ログインは `401`）
- 自分で確認したこと：未ログインで `401`、ログイン中は本人の貸出中レコードのみ `200` で返り、返却済みや他人の貸出が除外されること、プレースホルダ（`?`）使用を確認
- 採用／修正／不採用：採用
- 学んだこと：自分専用の情報取得 API はクエリパラメータで `user_id` を受け取らず、必ずサーバー側のセッション（`req.session.userId`）から対象を特定する

### D-1 認証・権限ミドルウェア（requireLogin・requireAdmin）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章、詳細設計書 2章・5章、server/routes/*
- プロンプト（要約）：`requireLogin`（未ログイン `401`）・`requireAdmin`（管理者以外 `403`）を作成し、基本設計書 3章の権限どおり全 API に適用（`login`・`health` は除外）
- 自分で確認したこと：インメモリ DB で全13ルートに対して未ログイン／一般社員／管理者の3パターンを検証し、ログイン不要（`health`）は `200`、「全員」API は未ログイン `401`・ログイン済通過、「管理者」API は未ログイン `401`・一般社員 `403`・管理者通過であることを確認
- 採用／修正／不採用：採用
- 学んだこと：`requireLogin` の後に `requireAdmin` を並べることで、未ログイン（`401`）と権限不足（`403`）を明確に区別できる。権限制御の本質は API 側での拒否

### D-1 ログイン画面（client/src/pages/LoginPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 4章、詳細設計書 2章、client/src/App.jsx
- プロンプト（要約）：`/login` にメールアドレス・パスワードフォームを表示し、`POST /api/auth/login` を呼び出すログイン画面を実装
- 自分で確認したこと：`noValidate` により統一エラーメッセージ（`メールアドレスまたはパスワードが正しくありません`）を表示すること、通信エラー等でもフォームが残り真っ白にならないこと、成功時に `/items` へ遷移すること、`client` の `npm run build` 成功
- 採用／修正／不採用：採用
- 学んだこと：ログイン失敗時も画面側に「メールが存在しません」といった独自文言を出さず、サーバーの統一メッセージをそのまま表示する

### D-1 共通ヘッダー・認証連携・管理者ガード（Layout.jsx・App.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 4章、client/src/components/Layout.jsx、client/src/App.jsx
- プロンプト（要約）：ログイン中の社員名表示・ログアウトボタン（`POST /api/auth/logout`）・未ログイン時の `/login` 遷移・管理者のみ「備品登録」メニュー表示を実装
- 自分で確認したこと：初期表示で `GET /api/auth/me` を呼んで `user` を取得し、`401` 時は `/login` へ遷移、通信エラー時は再試行ボタン付きアラートを表示すること、`ItemDetailPage` に `user` を渡し、管理者専用ルート（`/items/new`・`/items/:id/edit`）を `RequireAdmin` で保護していること、`client` の `npm run build` 成功
- 採用／修正／不採用：採用
- 学んだこと：起動時の `auth/me` が通信エラーになった場合は未ログイン扱いにしてリダイレクトせず、エラー画面と再試行手段を出すと利用者が状況を理解できる

### D-1 マイページ（client/src/pages/MyPage.jsx）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 4章、client/src/App.jsx
- プロンプト（要約）：`/mypage` で `GET /api/me/loans` を呼び、自分が借りている備品と返却予定日を表示（未ログインは `/login` へ遷移）
- 自分で確認したこと：備品コード・備品名リンク・カテゴリ・貸出日時・返却予定日の表示、0件時メッセージ、`401` 時の `/login` 遷移、エラー時に真っ白にならない表示、`active` フラグによるクリーンアップ、`client` の `npm run build` 成功
- 採用／修正／不採用：採用
- 学んだこと：認証レイアウト側のガードだけでなく、各ページの API 呼び出しでも `401` 時に `/login` へ遷移させることでセッション切れにも安全に対応できる

### D-1 認証対応テスト更新・権限テスト・漏えい防止テスト
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書 3章、server/test/items.test.js、server/test/loans.test.js
- プロンプト（要約）：既存テスト（`items.test.js`・`loans.test.js`）に管理者ログイン Cookie を付与して期待結果を変えずに通し、`POST /api/items` の権限テスト（`401`／`403`／`201`）および `GET /api/users`・`GET /api/auth/me`・`POST /api/auth/login` の `password_hash` 非含有テスト（`auth.test.js`）を追加
- 自分で確認したこと：権限チェックを外さずに `npm test` が 28/28 成功（`auth.test.js` 4件 + `items.test.js` 9件 + `loans.test.js` 11件 + `password.test.js` 4件）
- 採用／修正／不採用：採用
- 学んだこと：認証導入で既存テストが `401` になったら権限チェックを外すのではなく、テスト側で正規にログインして Cookie を引き回す。`password_hash` のような機密カラムの非含有も自動テストにしておくと回帰を防げる


### セキュリティレビュー・改善対応（docs/コードレビュー記録.md）
- 渡したコンテキスト：PROJECT_RULES.md、server/ 配下コード一式、.gitignore、docs/コードレビュー記録.md
- プロンプト（要約）：SQL インジェクション・認証・認可・秘密情報の観点で行番号付きセキュリティレビューを行い、判定を踏まえて安全に対処できる指摘を修正
- 自分で確認したこと：重大（高リスク）の脆弱性は検出なし。判定が「正しい」の指摘のうち、`.gitignore` への `.env.*`（`!.env.example`・`!.env.test`）追加と、`server/routes/auth.js` でのユーザー不在時ダミーハッシュ照合（タイミング差緩和）を反映し、`npm test` が 28/28 成功することを確認。`SESSION_SECRET` 長さチェックは既存 `.env.test`・テスト値との影響を踏まえ見送り
- 採用／修正／不採用：修正して採用（判定を踏まえて2件を修正）
- 学んだこと：AI のレビュー指摘はそのまま鵜呑みにせず設計書や演習範囲と照合して取捨選択し、既存テスト・環境に与える影響も確認してから修正する

### CR-01 影響範囲調査（docs/変更設計書.md）
- 渡したコンテキスト：PROJECT_RULES.md、基本設計書、詳細設計書、docs/変更設計書.md、server/・client/ 配下コード
- プロンプト（要約）：備品に「保管場所」（`location`：0〜50文字・任意・全画面表示・検索対象）を追加する仕様変更の影響範囲（テーブル・API・画面・テスト・設計書）を表形式で調査して記録
- 自分で確認したこと：自分の調査内容を残したまま、既存 DB 用 `ALTER TABLE`・`seed.js`・設計書各章（基本設計書 2章・3章、詳細設計書 1章・4章）の更新箇所・行番号が実コードと一致していること
- 採用／修正／不採用：採用
- 学んだこと：仕様変更は実装前にテーブル・API・画面・テスト・設計書を横断で表に整理すると、既存 DB のマイグレーションや検索条件の漏れを防げる

### CR-01 DB カラム追加・マイグレーション（server/db.js）
- 渡したコンテキスト：PROJECT_RULES.md、docs/変更設計書.md、server/db.js
- プロンプト（要約）：`CREATE TABLE IF NOT EXISTS items` に `location TEXT` を追加し、起動時に `PRAGMA table_info(items)` で存在確認して未存在時のみ `ALTER TABLE items ADD COLUMN location TEXT` を実行
- 自分で確認したこと：旧スキーマ＋既存データ入り一時 DB で2回読み込みを実行し、1回目で `location` が追加され既存データが保持（`location: null`）されること、2回目もエラーなく冪等に動くこと、`npm test` が 28/28 成功すること
- 採用／修正／不採用：採用
- 学んだこと：`CREATE TABLE IF NOT EXISTS` だけでは既存 DB に列が増えないため、`PRAGMA table_info` と `ALTER TABLE` を組み合わせるとデータを消さずに安全にスキーマを更新できる

### CR-01 備品 API 対応（server/routes/items.js）
- 渡したコンテキスト：PROJECT_RULES.md、docs/変更設計書.md、server/routes/items.js
- プロンプト（要約）：`GET /api/items`（`SELECT` と `keyword` 検索対象に `location` 追加）・`GET /api/items/:id`・`POST /api/items`・`PUT /api/items/:id` に `location` を追加し、任意・0〜50文字（超過は `400`「保管場所は50文字以内で入力してください」・未指定／空文字は `null`）の入力チェックを実装
- 自分で確認したこと：インメモリ DB で登録（指定あり・50文字 `201`・51文字 `400`・空文字 `null`）、検索（部分一致・`%`・`_` の `ESCAPE` 検索）、詳細、更新（変更・51文字 `400`・空文字クリア）、全 SQL でのプレースホルダ（`?`）使用を確認
- 採用／修正／不採用：採用
- 学んだこと：検索対象列を増やす場合も `escapeLike` とプレースホルダ（`?`）の組をそのまま増やすことで、安全性を維持したまま仕様拡張できる

### CR-01 備品画面対応（ItemsPage.jsx・ItemDetailPage.jsx・ItemFormPage.jsx）
- 渡したコンテキスト：docs/変更設計書.md、ItemsPage.jsx、ItemDetailPage.jsx、ItemFormPage.jsx
- プロンプト（要約）：一覧画面に保管場所列・検索ヒント、詳細画面に保管場所表示、登録・編集画面に保管場所入力欄（任意・50文字以内・エラー時は項目下赤字表示かつ入力値保持）を追加
- 自分で確認したこと：3画面すべての表示・入力・`fieldErrors.location` の赤字表示・`POST`/`PUT` payload への `location` 追加、および `client` の `npm run build` 成功（エラー・警告なし）
- 採用／修正／不採用：採用
- 学んだこと：登録・編集で共通コンポーネント（`ItemFormPage.jsx`）にしていたため、項目追加時も1ファイルの修正で両画面に対応できた

### CR-01 サンプルデータ対応（server/seed.js）
- 渡したコンテキスト：docs/変更設計書.md、server/seed.js
- プロンプト（要約）：`items` の各サンプルデータと `INSERT` 文に `location` を追加し、一部を `null` にして任意項目であることを確認可能にする（他のテーブルは維持）
- 自分で確認したこと：一時 DB への投入で `categories`: 4件・`items`: 8件（うち `location: null` 2件：`PRJ-0002`・`ETC-0002`）・`users`: 3件・`loans`: 3件となることを確認
- 採用／修正／不採用：採用
- 学んだこと：サンプルデータに値あり・`null` の両方を混ぜておくと、任意項目の表示確認や検索確認をすぐに行える

### CR-01 テスト追加（server/test/items.test.js）
- 渡したコンテキスト：docs/変更設計書.md、server/test/items.test.js
- プロンプト（要約）：`location` の登録（指定あり・省略・50文字・51文字 `400`）・更新・キーワード検索のテスト6件を追加
- 自分で確認したこと：`npm test` で 34/34 成功（`auth.test.js` 4件 + `items.test.js` 15件 + `loans.test.js` 11件 + `password.test.js` 4件）
- 採用／修正／不採用：採用
- 学んだこと：仕様変更時も正常系・省略（任意項目）・境界値（50／51文字）・更新・検索をまとめてテストに追加すると既存機能を含めた回帰確認が確実にできる


### BR-01・BR-02 再現しなかった理由の調査
- 渡したコンテキスト：docs/障害管理表.md、server/routes/items.js、server/middleware/auth.js、server/routes/auth.js、server/test/items.test.js
- プロンプト（要約）：不具合報告 BR-01（`100%` 検索）と BR-02（一般社員による備品登録）が再現しなかった理由を、該当ファイル・行番号・既存テストとあわせて整理
- 自分で確認したこと：BR-01 は `items.js` 78〜81行目の `escapeLike` と 104〜109行目の `ESCAPE '\'`＋プレースホルダにより `%` が文字扱いされていること（ただし `100%` の自動テストは未作成）。BR-02 は `middleware/auth.js` 1〜26行目・`items.js` 174〜175行目の `requireLogin`→`requireAdmin` と `routes/auth.js` 40〜46行目のサーバー側セッション管理により `403` で拒否されること（`items.test.js` 219〜276行目でテスト済み）
- 採用／修正／不採用：採用
- 学んだこと：再現しない不具合報告も「どのコードで防がれているか」「自動テストが足りているか」を行番号付きで確認すると、回帰テストの抜けに気づける

### BR-01 回帰テスト追加（server/test/items.test.js）
- 渡したコンテキスト：server/test/items.test.js、server/routes/items.js
- プロンプト（要約）：「100%」を含む備品と「100」のみを含む備品を登録し、`GET /api/items?keyword=100%` で「100%」を含む備品だけが返ることを確認するテストを追加
- 自分で確認したこと：管理者 Cookie で `ETC-0201`（`100%` あり）・`CBL-0202`（`100` のみ）を登録して検索し、初期データ `ETC-0001` と `ETC-0201` の2件のみ返り `CBL-0202` が除外されることを検証。`npm test` が 35/35 成功
- 採用／修正／不採用：採用
- 学んだこと：手動確認だけで済ませていた `ESCAPE` 検索の挙動を自動テストにしておくことで、将来の改修時の退行を防げる
