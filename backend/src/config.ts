import path from 'node:path';

/** Runtime configuration, read from environment variables with local-dev defaults. */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseFile: process.env.DATABASE_FILE ?? path.resolve(__dirname, '..', 'data', 'events.db'),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@events.local',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
};
