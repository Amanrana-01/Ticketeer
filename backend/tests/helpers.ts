import request from 'supertest';
import type { Express } from 'express';
import type Database from 'better-sqlite3';
import { createDatabase } from '../src/db';
import { createApp } from '../src/app';
import { AuthService } from '../src/services/authService';

export const TEST_SECRET = 'test-secret';

/** A fixed "today" so date-based rules are deterministic. */
export const DEFAULT_NOW = new Date('2030-01-01T10:00:00.000Z');

export interface TestContext {
  app: Express;
  db: Database.Database;
  /** Move the application clock (used to simulate time passing). */
  setNow: (date: Date) => void;
}

/** Builds a fresh app backed by a throwaway SQLite database. */
export function setup(): TestContext {
  let now = DEFAULT_NOW;
  const db = createDatabase(':memory:');
  const app = createApp({ db, jwtSecret: TEST_SECRET, clock: () => now });
  return { app, db, setNow: (date) => (now = date) };
}

let userCounter = 0;

/** Registers a regular user through the API and returns their token. */
export async function registerUser(ctx: TestContext, overrides: Partial<{ name: string; email: string; password: string }> = {}) {
  userCounter += 1;
  const body = {
    name: 'Test User',
    email: `user${userCounter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(ctx.app).post('/api/auth/register').send(body);
  return { token: res.body.token as string, user: res.body.user };
}

/** Creates an admin directly in the database and logs in through the API. */
export async function loginAsAdmin(ctx: TestContext) {
  userCounter += 1;
  const email = `admin${userCounter}@example.com`;
  await new AuthService(ctx.db, TEST_SECRET).register({
    name: 'Admin',
    email,
    password: 'adminpass',
    role: 'admin',
  });
  const res = await request(ctx.app).post('/api/auth/login').send({ email, password: 'adminpass' });
  return res.body.token as string;
}

let codeCounter = 0;

/** A valid event payload; dates are in the future relative to DEFAULT_NOW. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  codeCounter += 1;
  return {
    code: `EVT-${codeCounter}`,
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    description: 'An evening of rock music',
    dateTime: '2030-06-01T19:00:00.000Z',
    price: 50,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event as admin and returns the created event. */
export async function createEvent(ctx: TestContext, adminToken: string, overrides: Record<string, unknown> = {}) {
  const res = await request(ctx.app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(eventPayload(overrides));
  if (res.status !== 201) throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
