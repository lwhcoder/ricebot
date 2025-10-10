import { sql } from 'drizzle-orm';
import { db } from './src/database/index'; // Adjust path as needed

async function clearAllData() {
    try {
        // Get all table names
        const tables = db.all(sql`
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name NOT LIKE 'sqlite_%'
        `) as { name: string }[];

        // Disable foreign key constraints temporarily
        await db.run(sql`PRAGMA foreign_keys = OFF`);

        // Clear all tables
        for (const table of tables) {
            await db.run(sql.raw(`DELETE FROM ${table.name}`));
            console.log(`Cleared table: ${table.name}`);
        }

        // Re-enable foreign key constraints
        await db.run(sql`PRAGMA foreign_keys = ON`);

        console.log('All data cleared successfully!');
    } catch (error) {
        console.error('Error clearing data:', error);
    }
}

// Execute the function
clearAllData();
