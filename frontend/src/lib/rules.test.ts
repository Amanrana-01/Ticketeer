import { describe, it, expect } from 'vitest';
import { bookingBlockReason, canCancel, clampTickets } from './rules';
import type { Booking, EventItem } from '../types';

const NOW = new Date('2030-01-01T10:00:00Z');
const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1, code: 'E1', name: 'Show', venue: 'Hall', category: 'concert', description: '',
  dateTime: '2030-02-01T10:00:00Z', price: 10, seatsAvailable: 5, ...overrides,
});

describe('bookingBlockReason', () => {
  it('allows booking an upcoming event with seats', () => {
    expect(bookingBlockReason(event(), NOW)).toBeNull();
  });
  it('blocks a sold-out event', () => {
    expect(bookingBlockReason(event({ seatsAvailable: 0 }), NOW)).toBe('Sold out');
  });
  it('blocks an event that has started', () => {
    expect(bookingBlockReason(event({ dateTime: '2030-01-01T10:00:00Z' }), NOW)).toBe('Event started');
  });
});

describe('canCancel', () => {
  const booking = (overrides: Partial<Booking> = {}): Booking => ({
    id: 1, eventId: 1, tickets: 1, totalPrice: 10, status: 'confirmed', bookedAt: '', cancelledAt: null,
    event: event(), ...overrides,
  });
  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel(booking(), NOW)).toBe(true);
  });
  it('does not allow cancelling twice', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });
  it('does not allow cancelling after the event started', () => {
    expect(canCancel(booking({ event: event({ dateTime: '2029-12-31T10:00:00Z' }) }), NOW)).toBe(false);
  });
});

describe('clampTickets', () => {
  it.each([
    [0, 5, 1],
    [3, 5, 3],
    [9, 5, 5],
    [2.7, 5, 2],
    [Number.NaN, 5, 1],
  ])('clamps %d with %d seats to %d', (requested: number, seats: number, expected: number) => {
    expect(clampTickets(requested, seats)).toBe(expected);
  });
});
