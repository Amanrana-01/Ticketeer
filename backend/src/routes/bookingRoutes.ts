import { Router, type RequestHandler } from 'express';
import type { BookingService } from '../services/bookingService';
import { parseId } from '../validation';

/** POST /api/events/:id/book — mounted under /api/events. */
export function eventBookingRoutes(bookingService: BookingService, requireAuth: RequestHandler): Router {
  const router = Router();
  router.post('/:id/book', requireAuth, (req, res) => {
    const booking = bookingService.book(req.user!.id, parseId(req.params.id), req.body?.tickets);
    res.status(201).json(booking);
  });
  return router;
}

/** /api/bookings — the logged-in user's own bookings. */
export function bookingRoutes(bookingService: BookingService, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/me', (req, res) => {
    res.json(bookingService.listForUser(req.user!.id));
  });

  router.post('/:id/cancel', (req, res) => {
    res.json(bookingService.cancel(req.user!.id, parseId(req.params.id)));
  });

  return router;
}
