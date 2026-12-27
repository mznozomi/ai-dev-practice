import { Link, Outlet } from 'react-router-dom';

function Layout({ user = null, onLogout }) {
  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          padding: '12px 20px',
          borderBottom: '1px solid #ddd',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <Link
            to="/items"
            style={{ fontWeight: 'bold', fontSize: '18px', textDecoration: 'none', color: '#222' }}
          >
            備品貸出管理システム
          </Link>

          <nav style={{ display: 'flex', gap: '16px' }}>
            <Link to="/items">備品一覧</Link>
            <Link to="/mypage">マイページ</Link>
            {isAdmin && <Link to="/items/new">備品登録</Link>}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span>{user ? user.name : '未ログイン'}</span>
          <button type="button" onClick={onLogout} disabled={!onLogout}>
            ログアウト
          </button>
        </div>
      </header>

      <main style={{ padding: '20px' }}>
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
