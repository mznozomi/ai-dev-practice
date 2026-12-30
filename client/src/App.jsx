import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ItemsPage from './pages/ItemsPage.jsx';
import ItemDetailPage from './pages/ItemDetailPage.jsx';
import ItemFormPage from './pages/ItemFormPage.jsx';

function PlaceholderPage({ title }) {
  return (
    <section>
      <h2>{title}</h2>
      <p>未実装</p>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section>
      <h2>ページが見つかりません</h2>
      <p>
        <Link to="/items">備品一覧へ戻る</Link>
      </p>
    </section>
  );
}

function App() {
  return (
    <Routes>
      {/* ログイン画面（共通ヘッダーなし） */}
      <Route path="/login" element={<PlaceholderPage title="ログイン" />} />

      {/* 共通ヘッダー付きの画面 */}
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/items" replace />} />
        <Route path="/items" element={<ItemsPage />} />
        <Route path="/items/new" element={<ItemFormPage />} />
        {/* 確認用の一時変更（確認後に元へ戻す） */}
        <Route path="/items/:id" element={<ItemDetailPage user={{ role: 'admin' }} />} />
        <Route path="/items/:id/edit" element={<ItemFormPage />} />
        <Route path="/mypage" element={<PlaceholderPage title="マイページ" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}


export default App;
