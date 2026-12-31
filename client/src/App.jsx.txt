import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ApiError, apiRequest } from './api/client.js';
import Layout from './components/Layout.jsx';
import ItemsPage from './pages/ItemsPage.jsx';
import ItemDetailPage from './pages/ItemDetailPage.jsx';
import ItemFormPage from './pages/ItemFormPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyPage from './pages/MyPage.jsx';

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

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

function ForbiddenPage() {
  return (
    <section>
      <h2>権限エラー</h2>
      <p>この操作を行う権限がありません</p>
      <p>
        <Link to="/items">備品一覧へ戻る</Link>
      </p>
    </section>
  );
}

function RequireAuthLayout({ user, authLoading, authError, onRetry, onLogout, loggingOut, logoutError }) {
  if (authLoading) {
    return (
      <main style={{ padding: '20px' }}>
        <p>読み込み中...</p>
      </main>
    );
  }

  if (authError && !user) {
    return (
      <main style={{ padding: '20px' }}>
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '6px',
          }}
        >
          {authError}
        </div>
        <button type="button" onClick={onRetry}>
          再試行
        </button>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      loggingOut={loggingOut}
      logoutError={logoutError}
    />
  );
}

function RequireAdmin({ user, children }) {
  if (user?.role !== 'admin') {
    return <ForbiddenPage />;
  }
  return children;
}

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const fetchMe = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');

    try {
      const me = await apiRequest('/api/auth/me');
      setUser(me);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        return;
      }
      setUser(null);
      setAuthError(FALLBACK_ERROR_MESSAGE);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    setAuthError('');
    setLogoutError('');
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError('');

    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
      setUser(null);
      navigate('/login', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        navigate('/login', { replace: true });
        return;
      }
      setLogoutError(FALLBACK_ERROR_MESSAGE);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <Routes>
      {/* ログイン画面（共通ヘッダーなし） */}
      <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />

      {/* 認証必須・共通ヘッダー付きの画面 */}
      <Route
        element={
          <RequireAuthLayout
            user={user}
            authLoading={authLoading}
            authError={authError}
            onRetry={fetchMe}
            onLogout={handleLogout}
            loggingOut={loggingOut}
            logoutError={logoutError}
          />
        }
      >
        <Route path="/" element={<Navigate to="/items" replace />} />
        <Route path="/items" element={<ItemsPage />} />
        <Route
          path="/items/new"
          element={
            <RequireAdmin user={user}>
              <ItemFormPage />
            </RequireAdmin>
          }
        />
        <Route path="/items/:id" element={<ItemDetailPage user={user} />} />
        <Route
          path="/items/:id/edit"
          element={
            <RequireAdmin user={user}>
              <ItemFormPage />
            </RequireAdmin>
          }
        />
        <Route path="/mypage" element={<MyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
