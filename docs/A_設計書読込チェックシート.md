1.items・users・loans の関係を、外部キーを踏まえて説明せよ

items usersの持つ情報は以下の通りです。

items = 備品の情報
users = 社員の情報

loans は以下の外部キーで items と users を関連づけています。
loans.item_id → items.id（どの備品が貸し出されたかを示す）
loans.user_id → users.id（誰が借りたかを示す）

2.備品の状態にはどのような値があり、どの操作でどう変わるか。許可されない操作を2つ挙げよ

備品の状態

available = 貸出可
lent = 貸出中
retired = 廃棄(貸出不可)

どの操作でどう変わるか

available の備品を貸し出すとlent になる
lent の備品が返却されるとavailable に戻る
available の備品を廃棄するとretired になる

許可されない操作
・available でない備品を貸し出そうとする
・貸出中の備品を廃棄する

3.貸出の記録で、どのテーブルがどの順番で更新されるか。途中で失敗したらどうなるか

　1.loans テーブルに INSERT
 　（item_id・user_id・due_date などを登録）
　2.items テーブルの status を lent に UPDATE
　 途中でエラーが発生した場合は、トランザクションをロールバックし、500 を返す。

4.一般社員と管理者で、使える API の違いを表にまとめよ

| API | 内容 | 一般社員 | 管理者 | 備考 |
|-----|------|----------|--------|------|
| POST /api/auth/login | ログイン | ○ | ○ | ログイン不要 |
| POST /api/auth/logout | ログアウト | ○ | ○ | ログイン済み |
| GET /api/auth/me | ログイン中の社員情報 | ○ | ○ | ログイン済み |
| GET /api/categories | カテゴリ一覧 | ○ | ○ | ログイン済み |
| GET /api/items | 備品一覧・検索 | ○ | ○ | ログイン済み |
| GET /api/items/:id | 備品詳細 | ○ | ○ | ログイン済み |
| GET /api/me/loans | 自分の貸出中一覧 | ○ | ○ | ログイン済み |
| GET /api/health | 稼働確認 | ○ | ○ | ログイン不要 |
| GET /api/users | 社員一覧（貸出時の選択用） | × | ○ | 管理者のみ |
| POST /api/items | 備品登録 | × | ○ | 管理者のみ |
| PUT /api/items/:id | 備品更新 | × | ○ | 管理者のみ |
| DELETE /api/items/:id | 備品の廃棄 | × | ○ | 管理者のみ |
| POST /api/loans | 貸出の記録 | × | ○ | 管理者のみ |
| POST /api/loans/:id/return | 返却の記録 | × | ○ | 管理者のみ |

