import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { setup, TestContext, auth, registerUser, loginAsAdmin, eventPayload, createEvent } from './helpers';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = setup();
    adminToken = await loginAsAdmin(ctx);
    userToken = (await registerUser(ctx)).token;
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event with every required field', async () => {
      const payload = eventPayload({ code: 'ROCK-2030' });
      const res = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        code: 'ROCK-2030',
        name: payload.name,
        venue: payload.venue,
        category: 'concert',
        dateTime: payload.dateTime,
        price: 50,
        seatsAvailable: 100,
      });
    });

    it('forbids regular users with 403', async () => {
      const res = await request(ctx.app).post('/api/events').set(auth(userToken)).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post('/api/events').send(eventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects a duplicate event code with 409 and a clear error', async () => {
      await createEvent(ctx, adminToken, { code: 'DUP-1' });
      const res = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventPayload({ code: 'DUP-1' }));

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code .*already exists/i);
    });

    it('treats event codes case-insensitively', async () => {
      await createEvent(ctx, adminToken, { code: 'abc-1' });
      const res = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventPayload({ code: 'ABC-1' }));
      expect(res.status).toBe(409);
    });

    it.each([
      [{ code: '' }, /code/i],
      [{ name: '' }, /name/i],
      [{ venue: '' }, /venue/i],
      [{ category: 'opera-ish' }, /category/i],
      [{ dateTime: 'not a date' }, /date/i],
      [{ price: -5 }, /price/i],
      [{ seatsAvailable: 2.5 }, /seats/i],
      [{ seatsAvailable: -1 }, /seats/i],
    ])('rejects invalid field %o with 400', async (override, message) => {
      const res = await request(ctx.app).post('/api/events').set(auth(adminToken)).send(eventPayload(override));
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(message);
    });

    it('rejects an event scheduled in the past', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(auth(adminToken))
        .send(eventPayload({ dateTime: '2029-01-01T10:00:00.000Z' }));
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/future/i);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent(ctx, adminToken, { name: 'Later', dateTime: '2030-09-01T10:00:00.000Z' });
      await createEvent(ctx, adminToken, { name: 'Sooner', dateTime: '2030-02-01T10:00:00.000Z' });
      await createEvent(ctx, adminToken, { name: 'Soon gone', dateTime: '2030-01-05T10:00:00.000Z' });

      ctx.setNow(new Date('2030-01-10T00:00:00.000Z'));
      const res = await request(ctx.app).get('/api/events').set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { name: string }) => e.name)).toEqual(['Sooner', 'Later']);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent(ctx, adminToken, {
        name: 'Jazz Evening', venue: 'Blue Hall', category: 'concert', price: 30, dateTime: '2030-03-01T19:00:00.000Z',
      });
      await createEvent(ctx, adminToken, {
        name: 'Tech Summit', venue: 'Expo Center', category: 'conference', price: 200, dateTime: '2030-05-10T09:00:00.000Z',
      });
      await createEvent(ctx, adminToken, {
        name: 'Cup Final', venue: 'National Stadium', category: 'sports', price: 80, dateTime: '2030-07-20T15:00:00.000Z',
      });
    });

    const search = (query: Record<string, string>) =>
      request(ctx.app).get('/api/events/search').query(query).set(auth(userToken));
    const names = (body: Array<{ name: string }>) => body.map((e) => e.name);

    it('matches name partially and case-insensitively', async () => {
      const res = await search({ name: 'jazz' });
      expect(res.status).toBe(200);
      expect(names(res.body)).toEqual(['Jazz Evening']);
    });

    it('filters by venue', async () => {
      expect(names((await search({ venue: 'stadium' })).body)).toEqual(['Cup Final']);
    });

    it('filters by category', async () => {
      expect(names((await search({ category: 'conference' })).body)).toEqual(['Tech Summit']);
    });

    it('filters by date range (inclusive)', async () => {
      const res = await search({ from: '2030-03-01T00:00:00.000Z', to: '2030-06-01T00:00:00.000Z' });
      expect(names(res.body)).toEqual(['Jazz Evening', 'Tech Summit']);
    });

    it('filters by price range (inclusive)', async () => {
      expect(names((await search({ minPrice: '30', maxPrice: '80' })).body)).toEqual(['Jazz Evening', 'Cup Final']);
    });

    it('combines filters', async () => {
      expect(names((await search({ category: 'concert', maxPrice: '20' })).body)).toEqual([]);
    });

    it('returns every upcoming event when no filters are given', async () => {
      expect((await search({})).body).toHaveLength(3);
    });

    it('rejects a non-numeric price filter with 400', async () => {
      expect((await search({ minPrice: 'cheap' })).status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ name: 'Renamed', price: 75 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: event.id, name: 'Renamed', price: 75, venue: event.venue });
    });

    it('rejects changing the code to one that another event uses', async () => {
      await createEvent(ctx, adminToken, { code: 'TAKEN' });
      const event = await createEvent(ctx, adminToken, { code: 'MINE' });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ code: 'TAKEN' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code .*already exists/i);
    });

    it('allows keeping the event’s own code', async () => {
      const event = await createEvent(ctx, adminToken, { code: 'SAME' });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ code: 'SAME' });
      expect(res.status).toBe(200);
    });

    it('validates updated fields', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ price: -1 });
      expect(res.status).toBe(400);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).put('/api/events/9999').set(auth(adminToken)).send({ name: 'X' });
      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(userToken)).send({ name: 'X' });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(adminToken));
      expect(res.status).toBe(204);

      const list = await request(ctx.app).get('/api/events').set(auth(userToken));
      expect(list.body).toHaveLength(0);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).delete('/api/events/9999').set(auth(adminToken));
      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(userToken));
      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats to an event', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it.each([0, -3, 1.5, '5'])('rejects seats = %o with 400', async (seats) => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send({ seats });
      expect(res.status).toBe(400);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(auth(userToken)).send({ seats: 5 });
      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).post('/api/events/9999/add-seats').set(auth(adminToken)).send({ seats: 5 });
      expect(res.status).toBe(404);
    });
  });
});
