import type Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { conflict, unauthorized } from '../errors';
import type { AuthUser, PublicUser, Role } from '../types';
import { requireEmail, requireString } from '../validation';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

export interface RegisterInput {
  name: unknown;
  email: unknown;
  password: unknown;
  /** Only trusted callers (seed script, tests) may create admins. */
  role?: Role;
}

const TOKEN_TTL = '12h';

/** Handles user registration, credential checks and JWT issuing/verification. */
export class AuthService {
  constructor(private readonly db: Database.Database, private readonly jwtSecret: string) {}

  async register(input: RegisterInput): Promise<{ token: string; user: PublicUser }> {
    const name = requireString(input.name, 'Name', { max: 100 });
    const email = requireEmail(input.email);
    const password = requireString(input.password, 'Password', { min: 6, max: 100 });

    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) throw conflict('Email is already registered');

    const passwordHash = await bcrypt.hash(password, 10);
    const role: Role = input.role ?? 'user';
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);

    const user: PublicUser = { id: Number(result.lastInsertRowid), name, email, role };
    return { token: this.signToken(user), user };
  }

  async login(emailInput: unknown, passwordInput: unknown): Promise<{ token: string; user: PublicUser }> {
    const email = typeof emailInput === 'string' ? emailInput.trim().toLowerCase() : '';
    const password = typeof passwordInput === 'string' ? passwordInput : '';

    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    const valid = row ? await bcrypt.compare(password, row.password_hash) : false;
    if (!row || !valid) throw unauthorized('Invalid email or password');

    const user = toPublicUser(row);
    return { token: this.signToken(user), user };
  }

  /** Verifies a JWT and returns the identity it carries, or throws 401. */
  verifyToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      return { id: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw unauthorized('Invalid or expired token');
    }
  }

  private signToken(user: PublicUser): string {
    return jwt.sign({ role: user.role }, this.jwtSecret, { subject: String(user.id), expiresIn: TOKEN_TTL });
  }
}

function toPublicUser(row: UserRow): PublicUser {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}
