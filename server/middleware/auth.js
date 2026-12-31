// 未ログイン時に 401 を返すミドルウェア（基本設計書 3章・詳細設計書 2章・5章）
export function requireLogin(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'ログインしてください',
      },
    });
  }
  next();
}

// 管理者以外の場合に 403 を返すミドルウェア（基本設計書 3章・詳細設計書 2章・5章）
// requireLogin の後に並べて使用する
export function requireAdmin(req, res, next) {
  if (req.session?.role !== 'admin') {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'この操作を行う権限がありません',
      },
    });
  }
  next();
}
