import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const STATUS_LABELS = {
  available: '貸出可',
  lent: '貸出中',
  retired: '廃棄',
};

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function ItemsPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const fetchItems = useCallback(
    async (searchKeyword = '') => {
      setLoading(true);
      setErrorMessage('');
      setFieldErrors({});

      try {
        const encoded = encodeURIComponent(searchKeyword.trim());
        const data = await apiRequest(`/api/items?keyword=${encoded}`);
        const list = Array.isArray(data?.items) ? data.items : [];
        setItems(list);
        setTotal(typeof data?.total === 'number' ? data.total : list.length);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate('/login');
            return;
          }
          if (err.status === 400) {
            const nextFieldErrors = {};
            for (const detail of err.details) {
              if (detail?.field && detail?.message) {
                nextFieldErrors[detail.field] = detail.message;
              }
            }
            if (Object.keys(nextFieldErrors).length > 0) {
              setFieldErrors(nextFieldErrors);
            } else {
              setFieldErrors({ keyword: err.message });
            }
            return;
          }
          if (err.status === 403 || err.status === 409) {
            setErrorMessage(err.message);
            return;
          }
        }
        setErrorMessage(FALLBACK_ERROR_MESSAGE);
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    fetchItems('');
  }, [fetchItems]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchItems(keyword);
  };

  const handleClear = () => {
    setKeyword('');
    fetchItems('');
  };

  return (
    <section>
      <h2>備品一覧</h2>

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

      <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="備品名・備品コード・保管場所で検索"
            aria-label="検索キーワード"
            style={{ padding: '6px 10px', minWidth: '240px' }}
          />
          <button type="submit">検索</button>
          <button type="button" onClick={handleClear}>
            クリア
          </button>
        </div>
        {fieldErrors.keyword && (
          <p style={{ color: '#c62828', margin: '6px 0 0 0', fontSize: '14px' }}>
            {fieldErrors.keyword}
          </p>
        )}
      </form>

      {loading ? (
        <p>読み込み中...</p>
      ) : errorMessage ? null : items.length === 0 ? (
        <p>該当する備品がありません。</p>
      ) : (
        <>
          <p style={{ marginBottom: '8px' }}>件数：{total}件</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ccc', textAlign: 'left' }}>
                <th style={{ padding: '8px' }}>備品コード</th>
                <th style={{ padding: '8px' }}>備品名</th>
                <th style={{ padding: '8px' }}>カテゴリ</th>
                <th style={{ padding: '8px' }}>状態</th>
                <th style={{ padding: '8px' }}>保管場所</th>
                <th style={{ padding: '8px' }}>備考</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '8px' }}>{item.code}</td>
                  <td style={{ padding: '8px' }}>
                    <Link to={`/items/${item.id}`}>{item.name}</Link>
                  </td>
                  <td style={{ padding: '8px' }}>{item.category_name}</td>
                  <td style={{ padding: '8px' }}>{STATUS_LABELS[item.status] || item.status}</td>
                  <td style={{ padding: '8px' }}>{item.location || ''}</td>
                  <td style={{ padding: '8px' }}>{item.note || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export default ItemsPage;
