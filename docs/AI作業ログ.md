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
