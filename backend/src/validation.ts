import { badRequest } from './errors';

/** Small, dependency-free validators that throw a 400 AppError with a clear message. */

export function requireString(value: unknown, field: string, { min = 1, max = 200 } = {}): string {
  if (typeof value !== 'string' || value.trim().length < min) {
    throw badRequest(`${field} is required${min > 1 ? ` and must be at least ${min} characters` : ''}`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return trimmed;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireEmail(value: unknown): string {
  if (typeof value !== 'string' || !EMAIL_PATTERN.test(value.trim())) {
    throw badRequest('A valid email is required');
  }
  return value.trim().toLowerCase();
}

/** Accepts whole numbers only (rejects 1.5, "2", NaN, etc.). */
export function requireInteger(value: unknown, field: string, { min = 0 } = {}): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw badRequest(`${field} must be a whole number of at least ${min}`);
  }
  return value;
}

/** Ticket counts are always whole numbers of at least one. */
export const requireTicketCount = (value: unknown): number => requireInteger(value, 'Tickets', { min: 1 });

export function requireNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw badRequest(`${field} must be a number of at least 0`);
  }
  return value;
}

export function requireDate(value: unknown, field: string): Date {
  const date = typeof value === 'string' ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    throw badRequest(`${field} must be a valid ISO date-time`);
  }
  return date;
}

/** Parses an optional numeric query-string parameter. */
export function optionalNumberQuery(value: unknown, field: string): number | undefined {
  if (value === undefined || value === '') return undefined;
  const parsed = Number(value);
  if (Number.isNaN(parsed)) throw badRequest(`${field} must be a number`);
  return parsed;
}

/** Parses an optional date query-string parameter. */
export function optionalDateQuery(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === '') return undefined;
  return requireDate(value, field);
}

/** Parses a positive integer route id such as /events/:id. */
export function parseId(value: string, field = 'id'): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw badRequest(`${field} must be a positive integer`);
  return id;
}
