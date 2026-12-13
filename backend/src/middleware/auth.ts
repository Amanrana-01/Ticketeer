import type { RequestHandler } from 'express';
import { forbidden, unauthorized } from '../errors';
import type { AuthService } from '../services/authService';

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches req.user. */
export function authenticate(authService: AuthService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(unauthorized());
    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Must run after `authenticate`; allows only admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(forbidden('Admin access required'));
  next();
};
