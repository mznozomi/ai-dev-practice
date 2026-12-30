export class ApiError extends Error {
  constructor({ status, code, message, details = [] }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const FALLBACK_MESSAGE = 'エラーが発生しました。時間をおいて再度お試しください';

/**
 * /api/... へリクエストを送る共通関数。
 * 成功時は JSON（204 の場合は null）を返し、
 * 失敗時は詳細設計書 2章の形式に沿った ApiError を投げる。
 */
export async function apiRequest(path, options = {}) {
  const { body, headers, ...rest } = options;

  const fetchOptions = {
    credentials: 'same-origin',
    ...rest,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
  };

  if (body !== undefined) {
    fetchOptions.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(path, fetchOptions);
  } catch {
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: FALLBACK_MESSAGE,
    });
  }

  // ログアウト・廃棄などの 204 No Content は本文がないため null を返す
  if (res.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const apiError = data?.error;
    throw new ApiError({
      status: res.status,
      code: apiError?.code || 'INTERNAL_ERROR',
      message: apiError?.message || FALLBACK_MESSAGE,
      details: Array.isArray(apiError?.details) ? apiError.details : [],
    });
  }

  return data;
}
