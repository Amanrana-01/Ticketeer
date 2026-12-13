import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import type { AuthService } from '../services/authService';

export function authRoutes(authService: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const { name, email, password } = req.body ?? {};
      // `role` is deliberately ignored: public sign-ups are always regular users.
      const result = await authService.register({ name, email, password });
      res.status(201).json(result);
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const { email, password } = req.body ?? {};
      res.json(await authService.login(email, password));
    }),
  );

  return router;
}
