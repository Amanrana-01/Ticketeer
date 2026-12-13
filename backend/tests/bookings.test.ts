import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { setup, TestContext, auth, registerUser, loginAsAdmin, createEvent } from './helpers';

describe('Bookings API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = setup();
    adminToken = await loginAsAdmin(ctx);
    userToken = (await registerUser(ctx)).token;
  });

  const book = (eventId: number, body: unknown, token = userToken) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send(body as object);

  const seatsOf = async (eventId: number) =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(userToken))).body.seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores a full booking record and decreases seats', async () => {
      const event = await createEvent(ctx, adminToken, { price: 40, seatsAvailable: 10 });

      const res = await book(event.id, { tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        eventId: event.id,
        userId: expect.any(Number),
        tickets: 2,
        totalPrice: 80,
        status: 'confirmed',
        bookedAt: '2030-01-01T10:00:00.000Z',
      });
      expect(await seatsOf(event.id)).toBe(8);
    });

    it('charges the ticket price at the time of booking even if the price later changes', async () => {
      const event = await createEvent(ctx, adminToken, { price: 25 });
      await book(event.id, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ price: 100 });

      const mine = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));
      expect(mine.body[0].totalPrice).toBe(50);
    });

    it('allows booking exactly the remaining seats (sell-out)', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 3 });
      expect((await book(event.id, { tickets: 3 })).status).toBe(201);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it.each([
      [{ tickets: 0 }],
      [{ tickets: -1 }],
      [{ tickets: 1.5 }],
      [{ tickets: '2' }],
      [{}],
    ])('rejects invalid ticket count %o with 400 and leaves seats unchanged', async (body) => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 5 });
      const res = await book(event.id, body);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets must be a whole number/i);
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('rejects requesting more tickets than seats available and leaves seats unchanged', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 2 });
      const res = await book(event.id, { tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/only 2 seats? available/i);
      expect(await seatsOf(event.id)).toBe(2);
    });

    it('rejects booking an event whose start time has passed', async () => {
      const event = await createEvent(ctx, adminToken, { dateTime: '2030-02-01T10:00:00.000Z' });
      ctx.setNow(new Date('2030-02-01T10:00:00.000Z'));

      const res = await book(event.id, { tickets: 1 });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await book(9999, { tickets: 1 })).status).toBe(404);
    });

    it('requires authentication', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only the logged-in user’s bookings, newest first, with event details', async () => {
      const event = await createEvent(ctx, adminToken, { name: 'Opera Gala' });
      const other = await registerUser(ctx);

      await book(event.id, { tickets: 1 });
      ctx.setNow(new Date('2030-01-02T10:00:00.000Z'));
      await book(event.id, { tickets: 2 });
      await book(event.id, { tickets: 4 }, other.token);

      const res = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body[0].event).toMatchObject({ id: event.id, name: 'Opera Gala' });
    });

    it('requires authentication', async () => {
      expect((await request(ctx.app).get('/api/bookings/me')).status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (bookingId: number, token = userToken) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

    it('cancels the booking and returns its tickets to the event', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, { tickets: 4 })).body;

      const res = await cancel(booking.id);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: booking.id, status: 'cancelled', cancelledAt: expect.any(String) });
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('cannot cancel the same booking twice', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, { tickets: 4 })).body;
      await cancel(booking.id);

      const res = await cancel(booking.id);
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('only the user who made the booking can cancel it', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, { tickets: 4 })).body;
      const intruder = await registerUser(ctx);

      const res = await cancel(booking.id, intruder.token);
      expect(res.status).toBe(403);
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('cannot cancel once the event has started', async () => {
      const event = await createEvent(ctx, adminToken, { dateTime: '2030-02-01T10:00:00.000Z', seatsAvailable: 10 });
      const booking = (await book(event.id, { tickets: 4 })).body;
      ctx.setNow(new Date('2030-02-01T11:00:00.000Z'));

      const res = await cancel(booking.id);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(9999)).status).toBe(404);
    });
  });
});
