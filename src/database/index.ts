import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import path from 'node:path';
import * as schema from './schema';

const dbPath = path.join(__dirname, './bot.db');
const sqlite = new Database(dbPath);
export const db = drizzle(sqlite, { schema });

export * from './schema';