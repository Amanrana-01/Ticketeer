import type Database from 'better-sqlite3';
import { badRequest, conflict, notFound } from '../errors';
import { EVENT_CATEGORIES, type Clock, type Event, type EventCategory } from '../types';
import { requireDate, requireInteger, requireNonNegativeNumber, requireString } from '../validation';

export interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  date_time: string;
  price: number;
  seats_available: number;
  created_at: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** Maps a database row to the API representation. */
export function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    description: row.description,
    dateTime: row.date_time,
    price: row.price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
  };
}

/** Event management: CRUD, search and seat capacity. */
export class EventService {
  constructor(private readonly db: Database.Database, private readonly clock: Clock) {}

  create(input: Record<string, unknown>): Event {
    const data = this.validate(input);
    this.assertCodeAvailable(data.code);

    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, description, date_time, price, seats_available)
         VALUES (@code, @name, @venue, @category, @description, @date_time, @price, @seats_available)`,
      )
      .run(data);
    return this.getById(Number(result.lastInsertRowid));
  }

  /** Partial update: only provided fields change, and each is validated like on create. */
  update(id: number, input: Record<string, unknown>): Event {
    const current = this.getById(id);
    const merged = {
      code: current.code,
      name: current.name,
      venue: current.venue,
      category: current.category,
      description: current.description,
      dateTime: current.dateTime,
      price: current.price,
      seatsAvailable: current.seatsAvailable,
      ...stripUndefined(input),
    };
    // Only enforce "must be in the future" when the date is actually being changed.
    const data = this.validate(merged, { requireFuture: input.dateTime !== undefined });
    this.assertCodeAvailable(data.code, id);

    this.db
      .prepare(
        `UPDATE events SET code = @code, name = @name, venue = @venue, category = @category,
           description = @description, date_time = @date_time, price = @price, seats_available = @seats_available
         WHERE id = @id`,
      )
      .run({ ...data, id });
    return this.getById(id);
  }

  delete(id: number): void {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    if (result.changes === 0) throw notFound('Event not found');
  }

  getById(id: number): Event {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!row) throw notFound('Event not found');
    return toEvent(row);
  }

  listUpcoming(): Event[] {
    return this.search({});
  }

  /** Searches upcoming events; every filter is optional and filters are AND-ed together. */
  search(filters: EventSearchFilters): Event[] {
    const clauses = ['date_time > @now'];
    const params: Record<string, unknown> = { now: this.clock().toISOString() };

    if (filters.name) {
      clauses.push('name LIKE @name');
      params.name = `%${filters.name}%`;
    }
    if (filters.venue) {
      clauses.push('venue LIKE @venue');
      params.venue = `%${filters.venue}%`;
    }
    if (filters.category) {
      clauses.push('category = @category');
      params.category = filters.category.toLowerCase();
    }
    if (filters.from) {
      clauses.push('date_time >= @from');
      params.from = filters.from.toISOString();
    }
    if (filters.to) {
      clauses.push('date_time <= @to');
      params.to = filters.to.toISOString();
    }
    if (filters.minPrice !== undefined) {
      clauses.push('price >= @minPrice');
      params.minPrice = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('price <= @maxPrice');
      params.maxPrice = filters.maxPrice;
    }

    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${clauses.join(' AND ')} ORDER BY date_time ASC, id ASC`)
      .all(params) as EventRow[];
    return rows.map(toEvent);
  }

  addSeats(id: number, seatsInput: unknown): Event {
    const seats = requireInteger(seatsInput, 'Seats', { min: 1 });
    this.getById(id);
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
    return this.getById(id);
  }

  private assertCodeAvailable(code: string, ignoreId?: number): void {
    const clash = this.db
      .prepare('SELECT id FROM events WHERE code = ? COLLATE NOCASE AND id != ?')
      .get(code, ignoreId ?? -1);
    if (clash) throw conflict(`Event code "${code}" already exists`);
  }

  private validate(input: Record<string, unknown>, { requireFuture = true } = {}) {
    const category = String(input.category ?? '').toLowerCase();
    if (!(EVENT_CATEGORIES as readonly string[]).includes(category)) {
      throw badRequest(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
    }

    const date = requireDate(input.dateTime, 'Date');
    if (requireFuture && date <= this.clock()) throw badRequest('Event date must be in the future');

    return {
      code: requireString(input.code, 'Event code', { max: 30 }).toUpperCase(),
      name: requireString(input.name, 'Name'),
      venue: requireString(input.venue, 'Venue'),
      category,
      description: typeof input.description === 'string' ? input.description.trim() : '',
      date_time: date.toISOString(),
      price: requireNonNegativeNumber(input.price, 'Price'),
      seats_available: requireInteger(input.seatsAvailable, 'Seats available', { min: 0 }),
    };
  }
}

function stripUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
}
