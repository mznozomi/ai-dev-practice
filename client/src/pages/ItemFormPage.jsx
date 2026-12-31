import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, apiRequest } from '../api/client.js';

const FALLBACK_ERROR_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

function ItemFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setLoading(true);
      setNotFound(false);
      setErrorMessage('');
      setFieldErrors({});
      setCode('');
      setName('');
      setCategoryId('');
      setLocation('');
      setNote('');

      try {
        if (isEdit) {
          const [categoriesData, itemData] = await Promise.all([
            apiRequest('/api/categories'),
            apiRequest(`/api/items/${encodeURIComponent(id)}`),
          ]);
          if (!active) return;

          setCategories(Array.isArray(categoriesData) ? categoriesData : []);
          setCode(itemData?.code || '');
          setName(itemData?.name || '');
          setCategoryId(
            itemData?.category_id !== undefined && itemData?.category_id !== null
              ? String(itemData.category_id)
              : ''
          );
          setLocation(itemData?.location || '');
          setNote(itemData?.note || '');
        } else {
          const categoriesData = await apiRequest('/api/categories');
          if (!active) return;
          setCategories(Array.isArray(categoriesData) ? categoriesData : []);
        }
      } catch (err) {
        if (!active) return;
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
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const payload = {
        name,
        category_id: categoryId === '' ? '' : Number(categoryId),
        location,
        note,
      };

      if (isEdit) {
        await apiRequest(`/api/items/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: payload,
        });
        navigate(`/items/${encodeURIComponent(id)}`);
      } else {
        const created = await apiRequest('/api/items', {
          method: 'POST',
          body: { code, ...payload },
        });
        if (created?.id) {
          navigate(`/items/${created.id}`);
        } else {
          navigate('/items');
        }
      }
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

  const title = isEdit ? '備品編集' : '備品登録';

  if (loading) {
    return (
      <section>
        <h2>{title}</h2>
        <p>読み込み中...</p>
      </section>
    );
  }

  if (notFound) {
    return (
      <section>
        <h2>{title}</h2>
        <p>指定された備品は存在しません</p>
        <p>
          <Link to="/items">備品一覧へ戻る</Link>
        </p>
      </section>
    );
  }

  return (
    <section style={{ maxWidth: '560px' }}>
      <h2>{title}</h2>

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
            備品コード{isEdit ? '（変更不可）' : '（必須）'}
          </label>
          <input
            id="item-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="例：PC-0001"
            disabled={isEdit}
            style={{
              width: '100%',
              padding: '8px',
              boxSizing: 'border-box',
              backgroundColor: isEdit ? '#f5f5f5' : '#fff',
            }}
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
              <option key={category.id} value={String(category.id)}>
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

        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="item-location" style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px' }}>
            保管場所（任意・50文字以内）
          </label>
          <input
            id="item-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="例：3F 会議室棚A"
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {fieldErrors.location && (
            <p style={{ color: '#c62828', margin: '4px 0 0 0', fontSize: '14px' }}>
              {fieldErrors.location}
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
            {submitting ? (isEdit ? '更新中...' : '登録中...') : isEdit ? '更新する' : '登録する'}
          </button>
          <Link to={isEdit ? `/items/${encodeURIComponent(id)}` : '/items'}>
            {isEdit ? '備品詳細へ戻る' : '備品一覧へ戻る'}
          </Link>
        </div>
      </form>
    </section>
  );
}

export default ItemFormPage;
