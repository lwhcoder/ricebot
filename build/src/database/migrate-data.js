"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataMigration = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const database_1 = require("../database");
class DataMigration {
    constructor() {
        this.dataPath = node_path_1.default.join(__dirname, '../data');
    }
    loadJsonFile(filePath) {
        try {
            if (node_fs_1.default.existsSync(filePath)) {
                const content = node_fs_1.default.readFileSync(filePath, 'utf8');
                return JSON.parse(content);
            }
        }
        catch (error) {
            console.error(`Error loading ${filePath}:`, error);
        }
        return null;
    }
    migrateUserLevels() {
        return __awaiter(this, void 0, void 0, function* () {
            console.log('🔄 Migrating user levels...');
            const usersPath = node_path_1.default.join(this.dataPath, 'levels/users.json');
            const oldUsers = this.loadJsonFile(usersPath);
            if (!oldUsers) {
                console.log('⚠️ No user levels data found to migrate');
                return;
            }
            const userLevelsData = Object.values(oldUsers).map(user => ({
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
                yield database_1.db.insert(database_1.userLevels).values(userLevelsData);
                console.log(`✅ Migrated ${userLevelsData.length} user level records`);
            }
        });
    }
    migrateLevelConfig() {
        return __awaiter(this, void 0, void 0, function* () {
            console.log('🔄 Migrating level configuration...');
            const configPath = node_path_1.default.join(this.dataPath, 'levels/config.json');
            const oldConfig = this.loadJsonFile(configPath);
            if (!oldConfig) {
                console.log('⚠️ No level config data found to migrate');
                return;
            }
            // For migration, we'll use a default guild ID since the old config wasn't guild-specific
            const defaultGuildId = '1395473856092704859'; // Replace with your guild ID
            const newConfig = {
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
            yield database_1.db.insert(database_1.levelConfigs).values(newConfig);
            // Migrate level roles
            const levelRolesData = Object.entries(oldConfig.levelRoles).map(([level, roleId]) => ({
                guildId: defaultGuildId,
                level: parseInt(level),
                roleId,
                createdAt: new Date()
            }));
            if (levelRolesData.length > 0) {
                yield database_1.db.insert(database_1.levelRoles).values(levelRolesData);
                console.log(`✅ Migrated level config and ${levelRolesData.length} level roles`);
            }
        });
    }
    migrateWarnings() {
        return __awaiter(this, void 0, void 0, function* () {
            console.log('🔄 Migrating warnings...');
            const warningsPath = node_path_1.default.join(this.dataPath, 'warns/users.json');
            const oldWarnings = this.loadJsonFile(warningsPath);
            if (!oldWarnings) {
                console.log('⚠️ No warnings data found to migrate');
                return;
            }
            const defaultGuildId = '1395473856092704859'; // Replace with your guild ID
            const defaultModeratorId = '1201694369401557033'; // Replace with a default moderator ID
            const warningsData = [];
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
                yield database_1.db.insert(database_1.userWarnings).values(warningsData);
                console.log(`✅ Migrated ${warningsData.length} warning records`);
            }
        });
    }
    migrateLogs() {
        return __awaiter(this, void 0, void 0, function* () {
            console.log('🔄 Migrating event logs...');
            const logsPath = node_path_1.default.join(this.dataPath, 'logs/bot-events-log.json');
            const oldLogs = this.loadJsonFile(logsPath);
            if (!oldLogs || !Array.isArray(oldLogs)) {
                console.log('⚠️ No logs data found to migrate');
                return;
            }
            const eventLogsData = oldLogs.map(log => {
                var _a;
                return ({
                    eventType: log.event,
                    userId: ((_a = log.user) === null || _a === void 0 ? void 0 : _a.id) || null,
                    guildId: log.guildId || null,
                    channelId: log.channelId || null,
                    data: JSON.stringify(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, (log.user && { user: log.user })), (log.command && { command: log.command })), (log.guild && { guild: log.guild })), (log.addedRoles && { addedRoles: log.addedRoles })), (log.removedRoles && { removedRoles: log.removedRoles })), (log.moderatorId && { moderatorId: log.moderatorId })), (log.reason && { reason: log.reason })), (log.duration && { duration: log.duration }))),
                    createdAt: new Date(log.timestamp)
                });
            });
            if (eventLogsData.length > 0) {
                yield database_1.db.insert(database_1.eventLogs).values(eventLogsData);
                console.log(`✅ Migrated ${eventLogsData.length} event log records`);
            }
        });
    }
    migrateAll() {
        return __awaiter(this, void 0, void 0, function* () {
            console.log('🚀 Starting data migration from JSON to SQLite...\n');
            try {
                yield this.migrateUserLevels();
                yield this.migrateLevelConfig();
                yield this.migrateWarnings();
                yield this.migrateLogs();
                console.log('\n✅ Data migration completed successfully!');
                console.log('📝 You can now delete the old JSON files in the data/ directory');
            }
            catch (error) {
                console.error('❌ Migration failed:', error);
                throw error;
            }
        });
    }
}
exports.DataMigration = DataMigration;
// Run migration if this file is executed directly
const isMainModule = process.argv[1] === __filename || process.argv[1].endsWith('/migrate-data.ts');
if (isMainModule) {
    const migration = new DataMigration();
    migration.migrateAll()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}
