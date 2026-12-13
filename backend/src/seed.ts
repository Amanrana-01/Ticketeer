import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { config } from './config';
import { createDatabase } from './db';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

/** Creates the configured admin account if it does not exist yet. */
export async function ensureAdmin(db: Database.Database): Promise<void> {
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(config.adminEmail);
  if (exists) return;
  await new AuthService(db, config.jwtSecret).register({
    name: 'Administrator',
    email: config.adminEmail,
    password: config.adminPassword,
    role: 'admin',
  });
  console.log(`Created admin account ${config.adminEmail}`);
}

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number, hour = 19) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0); // local time, so "19:00" shows as 7 PM to the person seeding
  return date.toISOString();
};

/** Sample events so a fresh install has something to browse. */
const SAMPLE_EVENTS = [
  { code: 'NEON-NIGHTS', name: 'Neon Nights Live', venue: 'Skyline Arena, Mumbai', category: 'concert', price: 1499, seatsAvailable: 250, dateTime: inDays(7), description: 'Synth-pop headliners under a sky of lasers.' },
  { code: 'DEVSUMMIT-26', name: 'DevSummit 2026', venue: 'Expo Centre, Bengaluru', category: 'conference', price: 2999, seatsAvailable: 400, dateTime: inDays(14, 9), description: 'Two days of talks on AI, cloud and developer experience.' },
  { code: 'DERBY-FINAL', name: 'City Derby Final', venue: 'National Stadium, Delhi', category: 'sports', price: 899, seatsAvailable: 1200, dateTime: inDays(10, 15), description: 'The season decider between two local rivals.' },
  { code: 'HAMLET-REDUX', name: 'Hamlet Redux', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', price: 799, seatsAvailable: 120, dateTime: inDays(5), description: 'A modern staging of the Shakespeare classic.' },
  { code: 'LAUGH-RIOT', name: 'Laugh Riot Open Mic', venue: 'The Comedy Cellar, Pune', category: 'comedy', price: 499, seatsAvailable: 4, dateTime: inDays(3, 20), description: 'Fresh voices, sharp sets — almost sold out.' },
  { code: 'MONSOON-FEST', name: 'Monsoon Music Festival', venue: 'Riverside Grounds, Goa', category: 'festival', price: 3499, seatsAvailable: 800, dateTime: inDays(30, 16), description: 'Three stages, forty artists, one weekend.' },
];

async function seed() {
  fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });
  const db = createDatabase(config.databaseFile);
  await ensureAdmin(db);

  const events = new EventService(db, () => new Date());
  for (const event of SAMPLE_EVENTS) {
    const exists = db.prepare('SELECT id FROM events WHERE code = ?').get(event.code);
    if (!exists) events.create(event);
  }
  console.log(`Seeded ${SAMPLE_EVENTS.length} sample events into ${config.databaseFile}`);
}

if (require.main === module) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
