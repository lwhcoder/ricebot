import { db, eventLogs } from '../database';
import { desc, eq } from 'drizzle-orm';

interface LogViewerOptions {
    limit?: number;
    eventType?: string;
    userId?: string;
    guildId?: string;
}

class LogViewer {
    async viewLogs(options: LogViewerOptions = {}) {
        const { limit = 20, eventType, userId, guildId } = options;
        
        console.log('🔍 Fetching logs from database...\n');
        
        let query = db.select().from(eventLogs);
        
        // Apply filters
        const conditions = [];
        if (eventType) conditions.push(eq(eventLogs.eventType, eventType));
        if (userId) conditions.push(eq(eventLogs.userId, userId));
        if (guildId) conditions.push(eq(eventLogs.guildId, guildId));
        
        const logs = await query
            .orderBy(desc(eventLogs.createdAt))
            .limit(limit);
        
        if (logs.length === 0) {
            console.log('📭 No logs found matching your criteria.');
            return;
        }
        
        console.log(`📋 Found ${logs.length} log entries:\n`);
        console.log('═'.repeat(80));
        
        logs.forEach((log, index) => {
            const emoji = this.getEventEmoji(log.eventType);
            const timestamp = new Date(log.createdAt).toLocaleString();
            
            console.log(`${emoji} #${index + 1} | ${log.eventType.toUpperCase()}`);
            console.log(`⏰ Time: ${timestamp}`);
            console.log(`👤 User: ${log.userId || 'System'}`);
            console.log(`🏠 Guild: ${log.guildId || 'N/A'}`);
            console.log(`📢 Channel: ${log.channelId || 'N/A'}`);
            
            if (log.data) {
                try {
                    const data = JSON.parse(log.data as string);
                    console.log(`📊 Data: ${JSON.stringify(data, null, 2)}`);
                } catch (error) {
                    console.log(`📊 Data: ${log.data}`);
                }
            }
            
            console.log('─'.repeat(80));
        });
        
        console.log(`\n✅ Displayed ${logs.length} log entries`);
    }
    
    async getStats() {
        console.log('📊 Log Statistics:\n');
        
        // Get total count
        const totalLogs = await db.select().from(eventLogs);
        console.log(`📋 Total logs: ${totalLogs.length}`);
        
        // Get event type counts
        const eventCounts: Record<string, number> = {};
        totalLogs.forEach(log => {
            eventCounts[log.eventType] = (eventCounts[log.eventType] || 0) + 1;
        });
        
        console.log('\n📈 Events by type:');
        Object.entries(eventCounts)
            .sort(([,a], [,b]) => b - a)
            .forEach(([type, count]) => {
                const emoji = this.getEventEmoji(type);
                console.log(`  ${emoji} ${type}: ${count}`);
            });
        
        // Get recent activity (last 24 hours)
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const recentLogs = totalLogs.filter(log => 
            new Date(log.createdAt) > yesterday
        );
        
        console.log(`\n⏰ Last 24 hours: ${recentLogs.length} events`);
    }
    
    private getEventEmoji(eventType: string): string {
        const emojiMap: Record<string, string> = {
            command: '🎮',
            member_join: '📥',
            member_leave: '📤',
            role_update: '🎭',
            warn: '⚠️',
            ban: '🔨',
            kick: '👢',
            mute: '🔇',
            unban: '🔓'
        };
        return emojiMap[eventType] || '📝';
    }
}

// CLI interface
async function main() {
    const args = process.argv.slice(2);
    const viewer = new LogViewer();
    
    if (args.includes('--stats')) {
        await viewer.getStats();
        return;
    }
    
    const options: LogViewerOptions = {};
    
    // Parse command line arguments
    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--limit':
                options.limit = parseInt(args[i + 1]) || 20;
                i++;
                break;
            case '--type':
                options.eventType = args[i + 1];
                i++;
                break;
            case '--user':
                options.userId = args[i + 1];
                i++;
                break;
            case '--guild':
                options.guildId = args[i + 1];
                i++;
                break;
            case '--help':
                console.log(`
📋 Log Viewer Commands:

Basic usage:
  bun run src/utils/log-viewer.ts

Options:
  --limit <number>     Number of logs to show (default: 20)
  --type <event>       Filter by event type (command, member_join, etc.)
  --user <userId>      Filter by user ID
  --guild <guildId>    Filter by guild ID
  --stats              Show log statistics
  --help               Show this help message

Examples:
  bun run src/utils/log-viewer.ts --limit 50
  bun run src/utils/log-viewer.ts --type command
  bun run src/utils/log-viewer.ts --user 1234567890123456789
  bun run src/utils/log-viewer.ts --stats
                `);
                return;
        }
    }
    
    await viewer.viewLogs(options);
}

// Run if this file is executed directly
const isMainModule = process.argv[1] === __filename || process.argv[1].endsWith('/log-viewer.ts');
if (isMainModule) {
    main().catch(console.error);
}

export { LogViewer };