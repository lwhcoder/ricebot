"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactionRoles = exports.eventLogs = exports.userWarnings = exports.levelRoles = exports.levelConfigs = exports.userLevels = void 0;
const sqlite_core_1 = require("drizzle-orm/sqlite-core");
const drizzle_orm_1 = require("drizzle-orm");
// User levels table
exports.userLevels = (0, sqlite_core_1.sqliteTable)('user_levels', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    userId: (0, sqlite_core_1.text)('user_id').notNull(),
    guildId: (0, sqlite_core_1.text)('guild_id').notNull(),
    xp: (0, sqlite_core_1.integer)('xp').default(0).notNull(),
    level: (0, sqlite_core_1.integer)('level').default(0).notNull(),
    totalMessages: (0, sqlite_core_1.integer)('total_messages').default(0).notNull(),
    lastMessageTimestamp: (0, sqlite_core_1.integer)('last_message_timestamp').default(0).notNull(),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
    updatedAt: (0, sqlite_core_1.integer)('updated_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
}, (table) => ({
    userGuildUnique: (0, sqlite_core_1.unique)().on(table.userId, table.guildId)
}));
// Level configurations table
exports.levelConfigs = (0, sqlite_core_1.sqliteTable)('level_configs', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    guildId: (0, sqlite_core_1.text)('guild_id').notNull().unique(),
    enabled: (0, sqlite_core_1.integer)('enabled', { mode: 'boolean' }).default(true).notNull(),
    xpMin: (0, sqlite_core_1.integer)('xp_min').default(15).notNull(),
    xpMax: (0, sqlite_core_1.integer)('xp_max').default(25).notNull(),
    cooldown: (0, sqlite_core_1.integer)('cooldown').default(60000).notNull(),
    announcementChannelId: (0, sqlite_core_1.text)('announcement_channel_id'),
    announceInDM: (0, sqlite_core_1.integer)('announce_in_dm', { mode: 'boolean' }).default(false).notNull(),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
    updatedAt: (0, sqlite_core_1.integer)('updated_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
});
// Level roles table
exports.levelRoles = (0, sqlite_core_1.sqliteTable)('level_roles', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    guildId: (0, sqlite_core_1.text)('guild_id').notNull(),
    level: (0, sqlite_core_1.integer)('level').notNull(),
    roleId: (0, sqlite_core_1.text)('role_id').notNull(),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
}, (table) => ({
    guildLevelUnique: (0, sqlite_core_1.unique)().on(table.guildId, table.level)
}));
// User warnings table
exports.userWarnings = (0, sqlite_core_1.sqliteTable)('user_warnings', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    userId: (0, sqlite_core_1.text)('user_id').notNull(),
    guildId: (0, sqlite_core_1.text)('guild_id').notNull(),
    moderatorId: (0, sqlite_core_1.text)('moderator_id').notNull(),
    reason: (0, sqlite_core_1.text)('reason').notNull(),
    active: (0, sqlite_core_1.integer)('active', { mode: 'boolean' }).default(true).notNull(),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
});
// Event logs table
exports.eventLogs = (0, sqlite_core_1.sqliteTable)('event_logs', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    eventType: (0, sqlite_core_1.text)('event_type').notNull(),
    userId: (0, sqlite_core_1.text)('user_id'),
    guildId: (0, sqlite_core_1.text)('guild_id'),
    channelId: (0, sqlite_core_1.text)('channel_id'),
    data: (0, sqlite_core_1.text)('data', { mode: 'json' }),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
});
// Reaction roles table
exports.reactionRoles = (0, sqlite_core_1.sqliteTable)('reaction_roles', {
    id: (0, sqlite_core_1.integer)('id').primaryKey({ autoIncrement: true }),
    guildId: (0, sqlite_core_1.text)('guild_id').notNull(),
    channelId: (0, sqlite_core_1.text)('channel_id').notNull(),
    messageId: (0, sqlite_core_1.text)('message_id').notNull(),
    emoji: (0, sqlite_core_1.text)('emoji').notNull(), // Either unicode emoji or custom emoji ID
    roleId: (0, sqlite_core_1.text)('role_id').notNull(),
    createdAt: (0, sqlite_core_1.integer)('created_at', { mode: 'timestamp' }).default((0, drizzle_orm_1.sql) `(unixepoch())`).notNull(),
}, (table) => ({
    messageEmojiUnique: (0, sqlite_core_1.unique)().on(table.messageId, table.emoji)
}));
