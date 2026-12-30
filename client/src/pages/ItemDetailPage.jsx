import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const STATUS_LABELS = {
  available: '貸出可',
  lent: '貸出中',
  retired: '廃棄',
};

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function ItemDetailPage({ user = null }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchItem = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setErrorMessage('');

    try {
      const data = await apiRequest(`/api/items/${encodeURIComponent(id)}`);
      setItem(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        if (err.status === 404) {
          setNotFound(true);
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
  }, [id, navigate]);

  useEffect(() => {
    fetchItem();
  }, [fetchItem]);

  const handleRetire = async () => {
    if (!item || submitting) return;

    const ok = window.confirm(`備品「${item.name}（${item.code}）」を廃棄しますか？`);
    if (!ok) return;

    setSubmitting(true);
    setErrorMessage('');

    try {
      await apiRequest(`/api/items/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      navigate('/items');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        if (err.status === 404) {
          setNotFound(true);
          return;
        }
        if (err.status === 403 || err.status === 409) {
          setErrorMessage(err.message);
          return;
        }
      }
      setErrorMessage(FALLBACK_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section>
        <h2>備品詳細</h2>
        <p>読み込み中...</p>
      </section>
    );
  }

  if (notFound) {
    return (
      <section>
        <h2>備品詳細</h2>
        <p>指定された備品は存在しません</p>
        <p>
          <Link to="/items">備品一覧へ戻る</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2>備品詳細</h2>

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

      {item && (
        <>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: '140px 1fr',
              gap: '8px 16px',
              maxWidth: '600px',
              marginBottom: '20px',
            }}
          >
            <dt style={{ fontWeight: 'bold' }}>備品コード</dt>
            <dd style={{ margin: 0 }}>{item.code}</dd>

            <dt style={{ fontWeight: 'bold' }}>備品名</dt>
            <dd style={{ margin: 0 }}>{item.name}</dd>

            <dt style={{ fontWeight: 'bold' }}>カテゴリ</dt>
            <dd style={{ margin: 0 }}>{item.category_name}</dd>

            <dt style={{ fontWeight: 'bold' }}>状態</dt>
            <dd style={{ margin: 0 }}>{STATUS_LABELS[item.status] || item.status}</dd>

            <dt style={{ fontWeight: 'bold' }}>備考</dt>
            <dd style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.note || '—'}</dd>

            {item.status === 'lent' && (
              <>
                <dt style={{ fontWeight: 'bold' }}>借りている社員</dt>
                <dd style={{ margin: 0 }}>{item.borrower_name || '—'}</dd>

                <dt style={{ fontWeight: 'bold' }}>返却予定日</dt>
                <dd style={{ margin: 0 }}>{item.due_date || '—'}</dd>
              </>
            )}
          </dl>

          {isAdmin && item.status !== 'retired' && (
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <Link to={`/items/${item.id}/edit`}>編集</Link>
              <button
                type="button"
                onClick={handleRetire}
                disabled={submitting}
              >
                {submitting ? '廃棄中...' : '廃棄'}
              </button>
            </div>
          )}
        </>
      )}

      <p>
        <Link to="/items">備品一覧へ戻る</Link>
      </p>
    </section>
  );
}

export default ItemDetailPage;
