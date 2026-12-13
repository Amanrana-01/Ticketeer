import type Database from 'better-sqlite3';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import type { Booking, BookingStatus, Clock } from '../types';
import { requireInteger } from '../validation';
import { toEvent, type EventRow } from './eventService';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

/**
 * Booking rules. Seat changes and booking writes run inside a single SQLite
 * transaction so seats available can never drift from the bookings table.
 */
export class BookingService {
  constructor(private readonly db: Database.Database, private readonly clock: Clock) {}

  book(userId: number, eventId: number, ticketsInput: unknown): Booking {
    if (typeof ticketsInput !== 'number' || !Number.isInteger(ticketsInput) || ticketsInput < 1) {
      throw badRequest('Tickets must be a whole number of at least 1');
    }
    const tickets = requireInteger(ticketsInput, 'Tickets', { min: 1 });

    return this.db.transaction(() => {
      const event = this.findEventRow(eventId);
      const now = this.clock();

      if (new Date(event.date_time) <= now) throw badRequest('This event has already started and cannot be booked');
      if (tickets > event.seats_available) {
        const n = event.seats_available;
        throw conflict(`Only ${n} seat${n === 1 ? '' : 's'} available for this event`);
      }

      this.db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);
      const result = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
           VALUES (?, ?, ?, ?, 'confirmed', ?)`,
        )
        .run(userId, eventId, tickets, roundMoney(event.price * tickets), now.toISOString());

      return this.getById(Number(result.lastInsertRowid));
    })();
  }

  /** The user's bookings, newest first, each with its event embedded. */
  listForUser(userId: number): Booking[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.id AS e_id, e.code, e.name, e.venue, e.category, e.description, e.date_time,
                e.price, e.seats_available, e.created_at
           FROM bookings b JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as Array<BookingRow & EventRow & { e_id: number }>;

    return rows.map((row) => ({ ...toBooking(row), event: toEvent({ ...row, id: row.e_id }) }));
  }

  cancel(userId: number, bookingId: number): Booking {
    return this.db.transaction(() => {
      const booking = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow | undefined;
      if (!booking) throw notFound('Booking not found');
      if (booking.user_id !== userId) throw forbidden('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw conflict('This booking is already cancelled');

      const event = this.findEventRow(booking.event_id);
      const now = this.clock();
      if (new Date(event.date_time) <= now) throw badRequest('This event has already started and cannot be cancelled');

      this.db
        .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?")
        .run(now.toISOString(), bookingId);
      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
        .run(booking.tickets, booking.event_id);

      return this.getById(bookingId);
    })();
  }

  private getById(id: number): Booking {
    return toBooking(this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow);
  }

  private findEventRow(eventId: number): EventRow {
    const event = this.db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as EventRow | undefined;
    if (!event) throw notFound('Event not found');
    return event;
  }
}

/** Avoids floating-point artefacts like 0.1 * 3 = 0.30000000000000004. */
function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
