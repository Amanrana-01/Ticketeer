/** Shared domain types used across services, routes and middleware. */

export type Role = 'user' | 'admin';

/** Returns the current time; injected so time-based rules are testable. */
export type Clock = () => Date;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/** The identity attached to a request after JWT verification. */
export interface AuthUser {
  id: number;
  role: Role;
}

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'other'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event?: Event;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
