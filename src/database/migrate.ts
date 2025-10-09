import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { Database } from 'bun:sqlite';
import path from 'node:path';

const dbPath = path.join(__dirname, './bot.db');
const sqlite = new Database(dbPath);
const db = drizzle(sqlite);

async function migrateDatabase() {
  console.log('🚀 Running database migrations...');
  
  try {
    await migrate(db, { 
      migrationsFolder: path.join(__dirname, '../../drizzle') 
    });
    console.log('✅ Database migrations completed successfully!');
  } catch (error) {
    console.error('❌ Database migration failed:', error);
    process.exit(1);
  }
  
  sqlite.close();
}

migrateDatabase();