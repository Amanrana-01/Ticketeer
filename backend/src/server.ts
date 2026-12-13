import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { config } from './config';
import { createDatabase } from './db';
import { ensureAdmin } from './seed';

fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });
const db = createDatabase(config.databaseFile);

ensureAdmin(db).then(() => {
  createApp({ db, jwtSecret: config.jwtSecret }).listen(config.port, () => {
    console.log(`Event booking API listening on http://localhost:${config.port}`);
  });
});
