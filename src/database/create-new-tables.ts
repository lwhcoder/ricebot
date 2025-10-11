import { Database } from 'bun:sqlite';
import path from 'node:path';

async function createNewTables() {
    console.log('🚀 Creating new tables...');
    
    const dbPath = path.join(__dirname, './bot.db');
    const sqlite = new Database(dbPath);
    
    try {
        // Create giveaways table
        sqlite.exec(`
            CREATE TABLE IF NOT EXISTS giveaways (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                guild_id TEXT NOT NULL,
                channel_id TEXT NOT NULL,
                message_id TEXT NOT NULL,
                host_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                prize TEXT NOT NULL,
                winner_count INTEGER DEFAULT 1 NOT NULL,
                requirements TEXT,
                is_active INTEGER DEFAULT 1 NOT NULL,
                ends_at INTEGER NOT NULL,
                created_at INTEGER DEFAULT (unixepoch()) NOT NULL
            );
        `);
        console.log('✅ Giveaways table created');

        // Create giveaway_entries table
        sqlite.exec(`
            CREATE TABLE IF NOT EXISTS giveaway_entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                giveaway_id INTEGER NOT NULL,
                user_id TEXT NOT NULL,
                entered_at INTEGER DEFAULT (unixepoch()) NOT NULL,
                FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE
            );
        `);
        console.log('✅ Giveaway entries table created');

        // Create unique index for giveaway entries
        sqlite.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS giveaway_entries_giveaway_id_user_id_unique 
            ON giveaway_entries (giveaway_id, user_id);
        `);

        // Create bug_reports table
        sqlite.exec(`
            CREATE TABLE IF NOT EXISTS bug_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                severity TEXT NOT NULL,
                status TEXT DEFAULT 'open' NOT NULL,
                assigned_to TEXT,
                channel_id TEXT,
                message_id TEXT,
                created_at INTEGER DEFAULT (unixepoch()) NOT NULL,
                updated_at INTEGER DEFAULT (unixepoch()) NOT NULL
            );
        `);
        console.log('✅ Bug reports table created');

        // Create tickets table
        sqlite.exec(`
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                channel_id TEXT NOT NULL,
                category_id TEXT,
                subject TEXT NOT NULL,
                description TEXT,
                priority TEXT DEFAULT 'normal' NOT NULL,
                status TEXT DEFAULT 'open' NOT NULL,
                claimed_by TEXT,
                claimed_at INTEGER,
                closed_by TEXT,
                closed_at INTEGER,
                created_at INTEGER DEFAULT (unixepoch()) NOT NULL,
                updated_at INTEGER DEFAULT (unixepoch()) NOT NULL
            );
        `);
        console.log('✅ Tickets table created');

        // Create ticket_messages table
        sqlite.exec(`
            CREATE TABLE IF NOT EXISTS ticket_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                ticket_id INTEGER NOT NULL,
                user_id TEXT NOT NULL,
                username TEXT NOT NULL,
                content TEXT NOT NULL,
                attachments TEXT,
                message_id TEXT NOT NULL,
                created_at INTEGER DEFAULT (unixepoch()) NOT NULL,
                FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
            );
        `);
        console.log('✅ Ticket messages table created');

        console.log('🎉 All new tables created successfully!');
        sqlite.close();
        
    } catch (error) {
        console.error('❌ Error creating tables:', error);
        sqlite.close();
        throw error;
    }
}

// Run the migration
createNewTables()
    .then(() => {
        console.log('✅ Migration completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    });