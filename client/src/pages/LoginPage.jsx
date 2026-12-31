import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage('');

    try {
      const user = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (onLogin) {
        onLogin(user);
      }
      navigate('/items', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 400 || err.status === 403 || err.status === 409) {
          setErrorMessage(err.message);
          return;
        }
      }
      setErrorMessage(FALLBACK_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      style={{
        maxWidth: '400px',
        margin: '64px auto',
        padding: '24px',
        border: '1px solid #ddd',
        borderRadius: '8px',
        boxSizing: 'border-box',
      }}
    >
      <h1 style={{ fontSize: '20px', marginTop: 0, marginBottom: '20px' }}>
        備品貸出管理システム
      </h1>
      <h2 style={{ fontSize: '18px', marginTop: 0, marginBottom: '16px' }}>ログイン</h2>

      {errorMessage && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '6px',
            fontSize: '14px',
          }}
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: '16px' }}>
          <label
            htmlFor="login-email"
            style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}
          >
            メールアドレス
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            disabled={submitting}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label
            htmlFor="login-password"
            style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}
          >
            パスワード
          </label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={submitting}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ width: '100%', padding: '10px' }}
        >
          {submitting ? 'ログイン中...' : 'ログイン'}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
