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
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const fetchItem = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setErrorMessage('');
    setFieldErrors({});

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

  useEffect(() => {
    if (!isAdmin || item?.status !== 'available') {
      return;
    }

    let active = true;
    async function fetchUsers() {
      setUsersLoading(true);
      try {
        const data = await apiRequest('/api/users');
        if (!active) return;
        setUsers(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate('/login');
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
          setUsersLoading(false);
        }
      }
    }

    fetchUsers();
    return () => {
      active = false;
    };
  }, [isAdmin, item?.status, navigate]);

  const handleLoan = async (e) => {
    e.preventDefault();
    if (!item || submitting) return;

    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      await apiRequest('/api/loans', {
        method: 'POST',
        body: {
          item_id: item.id,
          user_id: selectedUserId === '' ? '' : Number(selectedUserId),
          due_date: dueDate,
        },
      });
      setSelectedUserId('');
      setDueDate('');
      await fetchItem();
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
            setErrorMessage(err.message);
          }
          return;
        }
        if (err.status === 403 || err.status === 404 || err.status === 409) {
          setErrorMessage(err.message);
          return;
        }
      }
      setErrorMessage(FALLBACK_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async () => {
    if (!item || !item.current_loan_id || submitting) return;

    const ok = window.confirm(`備品「${item.name}（${item.code}）」を返却しますか？`);
    if (!ok) return;

    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      await apiRequest(`/api/loans/${encodeURIComponent(item.current_loan_id)}/return`, {
        method: 'POST',
      });
      await fetchItem();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        if (err.status === 403 || err.status === 404 || err.status === 409) {
          setErrorMessage(err.message);
          return;
        }
      }
      setErrorMessage(FALLBACK_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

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

            <dt style={{ fontWeight: 'bold' }}>保管場所</dt>
            <dd style={{ margin: 0 }}>{item.location || '—'}</dd>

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

          {isAdmin && item.status === 'available' && (
            <section
              style={{
                marginBottom: '24px',
                paddingTop: '16px',
                borderTop: '1px solid #ddd',
                maxWidth: '480px',
              }}
            >
              <h3>貸出</h3>
              <form onSubmit={handleLoan} noValidate>
                <div style={{ marginBottom: '12px' }}>
                  <label
                    htmlFor="loan-user"
                    style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}
                  >
                    借りる社員（必須）
                  </label>
                  <select
                    id="loan-user"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={usersLoading || submitting}
                    style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
                  >
                    <option value="">
                      {usersLoading ? '読み込み中...' : '選択してください'}
                    </option>
                    {users.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.name}（{u.department}）
                      </option>
                    ))}
                  </select>
                  {fieldErrors.user_id && (
                    <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
                      {fieldErrors.user_id}
                    </p>
                  )}
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label
                    htmlFor="loan-due-date"
                    style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}
                  >
                    返却予定日（必須・翌日〜14日後）
                  </label>
                  <input
                    id="loan-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    disabled={submitting}
                    style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
                  />
                  {fieldErrors.due_date && (
                    <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
                      {fieldErrors.due_date}
                    </p>
                  )}
                </div>

                {fieldErrors.item_id && (
                  <p style={{ color: '#c62828', margin: '0 0 12px 0', fontSize: '14px' }}>
                    {fieldErrors.item_id}
                  </p>
                )}

                <button type="submit" disabled={submitting || usersLoading}>
                  {submitting ? '貸出中...' : '貸し出す'}
                </button>
              </form>
            </section>
          )}

          {isAdmin && item.status === 'lent' && item.current_loan_id && (
            <div
              style={{
                marginBottom: '24px',
                paddingTop: '16px',
                borderTop: '1px solid #ddd',
              }}
            >
              <button type="button" onClick={handleReturn} disabled={submitting}>
                {submitting ? '返却中...' : '返却する'}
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
