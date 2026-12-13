import Database from 'better-sqlite3';

/**
 * Opens (or creates) the SQLite database and ensures the schema exists.
 * Pass ':memory:' for an isolated database in tests.
 */
export function createDatabase(filename: string): Database.Database {
  const db = new Database(filename);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            TEXT    NOT NULL UNIQUE,
      name            TEXT    NOT NULL,
      venue           TEXT    NOT NULL,
      category        TEXT    NOT NULL,
      description     TEXT    NOT NULL DEFAULT '',
      date_time       TEXT    NOT NULL,
      price           REAL    NOT NULL CHECK (price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets      INTEGER NOT NULL CHECK (tickets >= 1),
      total_price  REAL    NOT NULL,
      status       TEXT    NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      booked_at    TEXT    NOT NULL,
      cancelled_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
  `);

  return db;
}
