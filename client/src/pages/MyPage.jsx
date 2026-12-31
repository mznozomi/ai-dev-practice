import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function MyPage() {
  const navigate = useNavigate();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchMyLoans() {
      setLoading(true);
      setErrorMessage('');

      try {
        const data = await apiRequest('/api/me/loans');
        if (!active) return;
        setLoans(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate('/login', { replace: true });
            return;
          }
          if (err.status === 403 || err.status === 409) {
            setErrorMessage(err.message);
            return;
          }
        }
        setErrorMessage(FALLBACK_ERROR_MESSAGE);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMyLoans();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <section>
      <h2>マイページ</h2>
      <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>借りている備品</h3>

      {errorMessage && (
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
          {errorMessage}
        </div>
      )}

      {loading ? (
        <p>読み込み中...</p>
      ) : errorMessage ? null : loans.length === 0 ? (
        <p>現在借りている備品はありません。</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #ccc', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>備品コード</th>
              <th style={{ padding: '8px' }}>備品名</th>
              <th style={{ padding: '8px' }}>カテゴリ</th>
              <th style={{ padding: '8px' }}>貸出日時</th>
              <th style={{ padding: '8px' }}>返却予定日</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '8px' }}>{loan.item_code}</td>
                <td style={{ padding: '8px' }}>
                  <Link to={`/items/${loan.item_id}`}>{loan.item_name}</Link>
                </td>
                <td style={{ padding: '8px' }}>{loan.category_name}</td>
                <td style={{ padding: '8px' }}>{loan.lent_at}</td>
                <td style={{ padding: '8px' }}>{loan.due_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p style={{ marginTop: '20px' }}>
        <Link to="/items">備品一覧へ戻る</Link>
      </p>
    </section>
  );
}

export default MyPage;
