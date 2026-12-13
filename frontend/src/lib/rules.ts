import type { Booking, EventItem } from '../types';

/** UI-side mirrors of the backend business rules, used to enable/disable buttons. */

export const hasStarted = (event: Pick<EventItem, 'dateTime'>, now = new Date()) => new Date(event.dateTime) <= now;

export const isSoldOut = (event: Pick<EventItem, 'seatsAvailable'>) => event.seatsAvailable <= 0;

/** Why the Book button is disabled, or null when booking is allowed. */
export function bookingBlockReason(event: EventItem, now = new Date()): string | null {
  if (hasStarted(event, now)) return 'Event started';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}

export const canCancel = (booking: Booking, now = new Date()) =>
  booking.status === 'confirmed' && !hasStarted(booking.event, now);

/** Clamp a requested ticket count into the valid range [1, seatsAvailable]. */
export function clampTickets(requested: number, seatsAvailable: number): number {
  if (!Number.isFinite(requested)) return 1;
  return Math.min(Math.max(1, Math.floor(requested)), Math.max(1, seatsAvailable));
}
