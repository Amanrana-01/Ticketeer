import express, { type Express } from 'express';
import cors from 'cors';
import type Database from 'better-sqlite3';
import { AuthService } from './services/authService';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { EventService } from './services/eventService';
import { BookingService } from './services/bookingService';
import { bookingRoutes, eventBookingRoutes } from './routes/bookingRoutes';
import type { Clock } from './types';

export interface AppDeps {
  db: Database.Database;
  jwtSecret: string;
  clock?: Clock;
}

/** Composition root: wires services into routers. No global state, so tests get isolated apps. */
export function createApp({ db, jwtSecret, clock = () => new Date() }: AppDeps): Express {
  const authService = new AuthService(db, jwtSecret);
  const eventService = new EventService(db, clock);
  const bookingService = new BookingService(db, clock);
  const requireAuth = authenticate(authService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventBookingRoutes(bookingService, requireAuth));
  app.use('/api/events', eventRoutes(eventService, requireAuth));
  app.use('/api/bookings', bookingRoutes(bookingService, requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
