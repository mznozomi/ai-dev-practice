以下情報より、一般社員と管理者で、使える API の違いについて、表にまとめて

3. API 一覧
メソッド	URL	内容	権限	成功時
POST	/api/auth/login	ログイン	不要	200
POST	/api/auth/logout	ログアウト	全員	204
GET	/api/auth/me	ログイン中の社員情報	全員	200
GET	/api/categories	カテゴリ一覧	全員	200
GET	/api/users	社員一覧（貸出時の選択用）	管理者	200
GET	/api/items	備品一覧・検索（詳細設計書 4章）	全員	200
GET	/api/items/:id	備品詳細（貸出中なら借りている社員名と返却予定日を含む）	全員	200
POST	/api/items	備品登録	管理者	201
PUT	/api/items/:id	備品更新（name・category_id・note）	管理者	200
DELETE	/api/items/:id	備品の廃棄（status を retired に変更）	管理者	204
POST	/api/loans	貸出の記録	管理者	201
POST	/api/loans/:id/return	返却の記録	管理者	200
GET	/api/loans/overdue	延滞一覧	管理者	200
GET	/api/me/loans	自分の貸出中の一覧	全員	200
GET	/api/health	稼働確認（{"status":"ok"}）	不要	200
「全員」＝ログイン済みの全員、「管理者」＝role が admin

