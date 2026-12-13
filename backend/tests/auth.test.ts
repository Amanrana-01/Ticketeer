import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { setup, TestContext, auth } from './helpers';

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = setup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a token without the password', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com', role: 'user' });
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('stores the password hashed, never in plain text', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });

      const row = ctx.db.prepare('SELECT password_hash FROM users WHERE email = ?').get('alice@example.com') as {
        password_hash: string;
      };
      expect(row.password_hash).not.toBe('secret123');
    });

    it('normalises the email to lower case', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'Alice@Example.COM', password: 'secret123' });
      expect(res.body.user.email).toBe('alice@example.com');
    });

    it('rejects a duplicate email with 409', async () => {
      const body = { name: 'Alice', email: 'alice@example.com', password: 'secret123' };
      await request(ctx.app).post('/api/auth/register').send(body);
      const res = await request(ctx.app).post('/api/auth/register').send(body);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it.each([
      [{ email: 'a@b.com', password: 'secret123' }, /name/i],
      [{ name: 'A', email: 'not-an-email', password: 'secret123' }, /email/i],
      [{ name: 'A', email: 'a@b.com', password: '123' }, /password/i],
    ])('rejects invalid input %o with 400', async (body, message) => {
      const res = await request(ctx.app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(message);
    });

    it('never lets a client self-register as admin', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Eve', email: 'eve@example.com', password: 'secret123', role: 'admin' });
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: 'secret123' });
    });

    it('returns a token for valid credentials', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: 'secret123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ email: 'bob@example.com', role: 'user' });
    });

    it('rejects a wrong password with 401', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: 'wrong' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid email or password/i);
    });

    it('rejects an unknown email with 401', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'secret123' });
      expect(res.status).toBe(401);
    });

    it('issues a token that unlocks protected endpoints', async () => {
      const login = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: 'secret123' });
      const res = await request(ctx.app).get('/api/events').set(auth(login.body.token));
      expect(res.status).toBe(200);
    });
  });

  describe('protected endpoints', () => {
    it('reject requests without a token', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('reject requests with a forged token', async () => {
      const res = await request(ctx.app).get('/api/events').set(auth('not.a.real.token'));
      expect(res.status).toBe(401);
    });
  });
});
