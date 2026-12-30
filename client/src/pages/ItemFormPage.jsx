import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function ItemFormPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      setLoading(true);
      setErrorMessage('');

      try {
        const data = await apiRequest('/api/categories');
        if (active) {
          setCategories(Array.isArray(data) ? data : []);
        }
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
          setLoading(false);
        }
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const created = await apiRequest('/api/items', {
        method: 'POST',
        body: {
          code,
          name,
          category_id: categoryId === '' ? '' : Number(categoryId),
          note,
        },
      });

      if (created?.id) {
        navigate(`/items/${created.id}`);
      } else {
        navigate('/items');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        if (err.status === 400) {
          const nextErrors = {};
          for (const detail of err.details) {
            if (detail?.field && detail?.message) {
              nextErrors[detail.field] = detail.message;
            }
          }
          setFieldErrors(nextErrors);
          if (Object.keys(nextErrors).length === 0) {
            setErrorMessage(err.message);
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
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section>
        <h2>備品登録</h2>
        <p>読み込み中...</p>
      </section>
    );
  }

  return (
    <section style={{ maxWidth: '560px' }}>
      <h2>備品登録</h2>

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

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="item-code" style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}>
            備品コード（必須）
          </label>
          <input
            id="item-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="例：PC-0001"
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {fieldErrors.code && (
            <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
              {fieldErrors.code}
            </p>
          )}
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="item-name" style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}>
            備品名（必須）
          </label>
          <input
            id="item-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="1〜50文字"
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {fieldErrors.name && (
            <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="item-category" style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}>
            カテゴリ（必須）
          </label>
          <select
            id="item-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          >
            <option value="">選択してください</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {fieldErrors.category_id && (
            <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
              {fieldErrors.category_id}
            </p>
          )}
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="item-note" style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}>
            備考（任意・200文字以内）
          </label>
          <textarea
            id="item-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {fieldErrors.note && (
            <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
              {fieldErrors.note}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button type="submit" disabled={submitting}>
            {submitting ? '登録中...' : '登録する'}
          </button>
          <Link to="/items">備品一覧へ戻る</Link>
        </div>
      </form>
    </section>
  );
}

export default ItemFormPage;
