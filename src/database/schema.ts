import { sqliteTable, text, integer, real, primaryKey, unique } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// User levels table
export const userLevels = sqliteTable('user_levels', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull(),
  guildId: text('guild_id').notNull(),
  xp: integer('xp').default(0).notNull(),
  level: integer('level').default(0).notNull(),
  totalMessages: integer('total_messages').default(0).notNull(),
  lastMessageTimestamp: integer('last_message_timestamp').default(0).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
}, (table) => ({
  userGuildUnique: unique().on(table.userId, table.guildId)
}));

// Level configurations table
export const levelConfigs = sqliteTable('level_configs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  guildId: text('guild_id').notNull().unique(),
  enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
  xpMin: integer('xp_min').default(15).notNull(),
  xpMax: integer('xp_max').default(25).notNull(),
  cooldown: integer('cooldown').default(60000).notNull(),
  announcementChannelId: text('announcement_channel_id'),
  announceInDM: integer('announce_in_dm', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
});

// Level roles table
export const levelRoles = sqliteTable('level_roles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  guildId: text('guild_id').notNull(),
  level: integer('level').notNull(),
  roleId: text('role_id').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
}, (table) => ({
  guildLevelUnique: unique().on(table.guildId, table.level)
}));

// User warnings table
export const userWarnings = sqliteTable('user_warnings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull(),
  guildId: text('guild_id').notNull(),
  moderatorId: text('moderator_id').notNull(),
  reason: text('reason').notNull(),
  active: integer('active', { mode: 'boolean' }).default(true).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
});

// Event logs table
export const eventLogs = sqliteTable('event_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  eventType: text('event_type').notNull(),
  userId: text('user_id'),
  guildId: text('guild_id'),
  channelId: text('channel_id'),
  data: text('data', { mode: 'json' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
});

// Reaction roles table
export const reactionRoles = sqliteTable('reaction_roles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  guildId: text('guild_id').notNull(),
  channelId: text('channel_id').notNull(),
  messageId: text('message_id').notNull(),
  emoji: text('emoji').notNull(), // Either unicode emoji or custom emoji ID
  roleId: text('role_id').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`).notNull(),
}, (table) => ({
  messageEmojiUnique: unique().on(table.messageId, table.emoji)
}));

// Export types for use in application
export type UserLevel = typeof userLevels.$inferSelect;
export type NewUserLevel = typeof userLevels.$inferInsert;
export type LevelConfig = typeof levelConfigs.$inferSelect;
export type NewLevelConfig = typeof levelConfigs.$inferInsert;
export type LevelRole = typeof levelRoles.$inferSelect;
export type NewLevelRole = typeof levelRoles.$inferInsert;
export type UserWarning = typeof userWarnings.$inferSelect;
export type NewUserWarning = typeof userWarnings.$inferInsert;
export type EventLog = typeof eventLogs.$inferSelect;
export type NewEventLog = typeof eventLogs.$inferInsert;
export type ReactionRole = typeof reactionRoles.$inferSelect;
export type NewReactionRole = typeof reactionRoles.$inferInsert;