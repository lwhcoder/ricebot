import fs from 'node:fs';
import path from 'node:path';
import { db, userLevels, levelConfigs, levelRoles, userWarnings, eventLogs, type NewUserLevel, type NewLevelConfig, type NewLevelRole, type NewUserWarning, type NewEventLog } from '../database';

interface OldUserLevel {
    userId: string;
    guildId: string;
    xp: number;
    level: number;
    totalMessages: number;
    lastMessageTimestamp: number;
}

interface OldLevelConfig {
    enabled: boolean;
    xpPerMessage: {
        min: number;
        max: number;
    };
    cooldown: number;
    levelRoles: { [level: string]: string };
    announcementChannel?: string;
    announceInDM: boolean;
}

interface OldLogEvent {
    timestamp: string;
    event: string;
    user?: {
        id: string;
        tag: string;
    };
    command?: string;
    guild?: string;
    guildId?: string;
    channelId?: string;
    addedRoles?: string[];
    removedRoles?: string[];
    moderatorId?: string;
    reason?: string;
    duration?: number;
}

export class DataMigration {
    private dataPath: string;

    constructor() {
        this.dataPath = path.join(__dirname, '../data');
    }

    private loadJsonFile<T>(filePath: string): T | null {
        try {
            if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                return JSON.parse(content);
            }
        } catch (error) {
            console.error(`Error loading ${filePath}:`, error);
        }
        return null;
    }

    public async migrateUserLevels(): Promise<void> {
        console.log('🔄 Migrating user levels...');
        
        const usersPath = path.join(this.dataPath, 'levels/users.json');
        const oldUsers = this.loadJsonFile<{ [key: string]: OldUserLevel }>(usersPath);
        
        if (!oldUsers) {
            console.log('⚠️ No user levels data found to migrate');
            return;
        }

        const userLevelsData: NewUserLevel[] = Object.values(oldUsers).map(user => ({
            userId: user.userId,
            guildId: user.guildId,
            xp: user.xp,
            level: user.level,
            totalMessages: user.totalMessages,
            lastMessageTimestamp: user.lastMessageTimestamp,
            createdAt: new Date(user.lastMessageTimestamp || Date.now()),
            updatedAt: new Date()
        }));

        if (userLevelsData.length > 0) {
            await db.insert(userLevels).values(userLevelsData);
            console.log(`✅ Migrated ${userLevelsData.length} user level records`);
        }
    }

    public async migrateLevelConfig(): Promise<void> {
        console.log('🔄 Migrating level configuration...');
        
        const configPath = path.join(this.dataPath, 'levels/config.json');
        const oldConfig = this.loadJsonFile<OldLevelConfig>(configPath);
        
        if (!oldConfig) {
            console.log('⚠️ No level config data found to migrate');
            return;
        }

        // For migration, we'll use a default guild ID since the old config wasn't guild-specific
        const defaultGuildId = '1395473856092704859'; // Replace with your guild ID

        const newConfig: NewLevelConfig = {
            guildId: defaultGuildId,
            enabled: oldConfig.enabled,
            xpMin: oldConfig.xpPerMessage.min,
            xpMax: oldConfig.xpPerMessage.max,
            cooldown: oldConfig.cooldown,
            announcementChannelId: oldConfig.announcementChannel,
            announceInDM: oldConfig.announceInDM,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await db.insert(levelConfigs).values(newConfig);

        // Migrate level roles
        const levelRolesData: NewLevelRole[] = Object.entries(oldConfig.levelRoles).map(([level, roleId]) => ({
            guildId: defaultGuildId,
            level: parseInt(level),
            roleId,
            createdAt: new Date()
        }));

        if (levelRolesData.length > 0) {
            await db.insert(levelRoles).values(levelRolesData);
            console.log(`✅ Migrated level config and ${levelRolesData.length} level roles`);
        }
    }

    public async migrateWarnings(): Promise<void> {
        console.log('🔄 Migrating warnings...');
        
        const warningsPath = path.join(this.dataPath, 'warns/users.json');
        const oldWarnings = this.loadJsonFile<{ [userId: string]: number }>(warningsPath);
        
        if (!oldWarnings) {
            console.log('⚠️ No warnings data found to migrate');
            return;
        }

        const defaultGuildId = '1395473856092704859'; // Replace with your guild ID
        const defaultModeratorId = '1201694369401557033'; // Replace with a default moderator ID

        const warningsData: NewUserWarning[] = [];
        
        for (const [userId, warningCount] of Object.entries(oldWarnings)) {
            // Create individual warning records for each count
            for (let i = 0; i < warningCount; i++) {
                warningsData.push({
                    userId,
                    guildId: defaultGuildId,
                    moderatorId: defaultModeratorId,
                    reason: 'Migrated from old warning system',
                    active: true,
                    createdAt: new Date()
                });
            }
        }

        if (warningsData.length > 0) {
            await db.insert(userWarnings).values(warningsData);
            console.log(`✅ Migrated ${warningsData.length} warning records`);
        }
    }

    public async migrateLogs(): Promise<void> {
        console.log('🔄 Migrating event logs...');
        
        const logsPath = path.join(this.dataPath, 'logs/bot-events-log.json');
        const oldLogs = this.loadJsonFile<OldLogEvent[]>(logsPath);
        
        if (!oldLogs || !Array.isArray(oldLogs)) {
            console.log('⚠️ No logs data found to migrate');
            return;
        }

        const eventLogsData: NewEventLog[] = oldLogs.map(log => ({
            eventType: log.event,
            userId: log.user?.id || null,
            guildId: log.guildId || null,
            channelId: log.channelId || null,
            data: JSON.stringify({
                ...(log.user && { user: log.user }),
                ...(log.command && { command: log.command }),
                ...(log.guild && { guild: log.guild }),
                ...(log.addedRoles && { addedRoles: log.addedRoles }),
                ...(log.removedRoles && { removedRoles: log.removedRoles }),
                ...(log.moderatorId && { moderatorId: log.moderatorId }),
                ...(log.reason && { reason: log.reason }),
                ...(log.duration && { duration: log.duration })
            }),
            createdAt: new Date(log.timestamp)
        }));

        if (eventLogsData.length > 0) {
            await db.insert(eventLogs).values(eventLogsData);
            console.log(`✅ Migrated ${eventLogsData.length} event log records`);
        }
    }

    public async migrateAll(): Promise<void> {
        console.log('🚀 Starting data migration from JSON to SQLite...\n');
        
        try {
            await this.migrateUserLevels();
            await this.migrateLevelConfig();
            await this.migrateWarnings();
            await this.migrateLogs();
            
            console.log('\n✅ Data migration completed successfully!');
            console.log('📝 You can now delete the old JSON files in the data/ directory');
        } catch (error) {
            console.error('❌ Migration failed:', error);
            throw error;
        }
    }
}

// Run migration if this file is executed directly
const isMainModule = process.argv[1] === __filename || process.argv[1].endsWith('/migrate-data.ts');

if (isMainModule) {
    const migration = new DataMigration();
    migration.migrateAll()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}