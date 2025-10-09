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
Object.defineProperty(exports, "__esModule", { value: true });
exports.levelingSystem = exports.LevelingSystem = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const database_1 = require("../database");
class LevelingSystem {
    constructor() {
        this.cooldowns = new Map();
    }
    getUserKey(userId, guildId) {
        return `${guildId}-${userId}`;
    }
    // User Level Management
    getUserLevel(userId, guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            const userLevel = yield database_1.db
                .select()
                .from(database_1.userLevels)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.userLevels.userId, userId), (0, drizzle_orm_1.eq)(database_1.userLevels.guildId, guildId)))
                .limit(1);
            if (userLevel.length === 0) {
                // Create new user if doesn't exist
                const newUser = {
                    userId,
                    guildId,
                    xp: 0,
                    level: 0,
                    totalMessages: 0,
                    lastMessageTimestamp: 0
                };
                const [created] = yield database_1.db.insert(database_1.userLevels).values(newUser).returning();
                return created;
            }
            return userLevel[0];
        });
    }
    setUserXP(userId, guildId, xp) {
        return __awaiter(this, void 0, void 0, function* () {
            const normalizedXP = Math.max(0, xp);
            const newLevel = this.calculateLevelFromXP(normalizedXP);
            const [updated] = yield database_1.db
                .update(database_1.userLevels)
                .set({
                xp: normalizedXP,
                level: newLevel,
                updatedAt: new Date()
            })
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.userLevels.userId, userId), (0, drizzle_orm_1.eq)(database_1.userLevels.guildId, guildId)))
                .returning();
            return updated || (yield this.getUserLevel(userId, guildId));
        });
    }
    // Level Calculations
    calculateLevelFromXP(xp) {
        return Math.floor(0.1 * Math.sqrt(xp));
    }
    calculateXPForLevel(level) {
        return Math.floor(Math.pow(level / 0.1, 2));
    }
    getXPToNextLevel(currentXP) {
        const currentLevel = this.calculateLevelFromXP(currentXP);
        const nextLevelXP = this.calculateXPForLevel(currentLevel + 1);
        const currentLevelXP = this.calculateXPForLevel(currentLevel);
        return {
            current: currentXP - currentLevelXP,
            needed: nextLevelXP - currentLevelXP,
            remaining: nextLevelXP - currentXP
        };
    }
    // Configuration Management
    getConfig(guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            const config = yield database_1.db
                .select()
                .from(database_1.levelConfigs)
                .where((0, drizzle_orm_1.eq)(database_1.levelConfigs.guildId, guildId))
                .limit(1);
            if (config.length === 0) {
                // Create default config
                const defaultConfig = {
                    guildId,
                    enabled: true,
                    xpMin: 15,
                    xpMax: 25,
                    cooldown: 60000,
                    announceInDM: false
                };
                const [created] = yield database_1.db.insert(database_1.levelConfigs).values(defaultConfig).returning();
                return created;
            }
            return config[0];
        });
    }
    updateConfig(guildId, updates) {
        return __awaiter(this, void 0, void 0, function* () {
            const [updated] = yield database_1.db
                .update(database_1.levelConfigs)
                .set(Object.assign(Object.assign({}, updates), { updatedAt: new Date() }))
                .where((0, drizzle_orm_1.eq)(database_1.levelConfigs.guildId, guildId))
                .returning();
            return updated || (yield this.getConfig(guildId));
        });
    }
    // Level Roles Management
    getLevelRoles(guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.db
                .select()
                .from(database_1.levelRoles)
                .where((0, drizzle_orm_1.eq)(database_1.levelRoles.guildId, guildId));
        });
    }
    setLevelRole(guildId, level, roleId) {
        return __awaiter(this, void 0, void 0, function* () {
            const existing = yield database_1.db
                .select()
                .from(database_1.levelRoles)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.levelRoles.guildId, guildId), (0, drizzle_orm_1.eq)(database_1.levelRoles.level, level)))
                .limit(1);
            if (existing.length > 0) {
                const [updated] = yield database_1.db
                    .update(database_1.levelRoles)
                    .set({ roleId })
                    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.levelRoles.guildId, guildId), (0, drizzle_orm_1.eq)(database_1.levelRoles.level, level)))
                    .returning();
                return updated;
            }
            else {
                const newRole = { guildId, level, roleId };
                const [created] = yield database_1.db.insert(database_1.levelRoles).values(newRole).returning();
                return created;
            }
        });
    }
    removeLevelRole(guildId, level) {
        return __awaiter(this, void 0, void 0, function* () {
            yield database_1.db
                .delete(database_1.levelRoles)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.levelRoles.guildId, guildId), (0, drizzle_orm_1.eq)(database_1.levelRoles.level, level)));
        });
    }
    // XP Addition and Level Up Logic
    addXP(member, client) {
        return __awaiter(this, void 0, void 0, function* () {
            const config = yield this.getConfig(member.guild.id);
            if (!config.enabled) {
                return { leveledUp: false, newLevel: 0, oldLevel: 0 };
            }
            const userId = member.id;
            const guildId = member.guild.id;
            const now = Date.now();
            // Check cooldown
            const cooldownKey = this.getUserKey(userId, guildId);
            const lastMessage = this.cooldowns.get(cooldownKey) || 0;
            if (now - lastMessage < config.cooldown) {
                return { leveledUp: false, newLevel: 0, oldLevel: 0 };
            }
            this.cooldowns.set(cooldownKey, now);
            const userLevel = yield this.getUserLevel(userId, guildId);
            // Generate random XP
            const xpGained = Math.floor(Math.random() * (config.xpMax - config.xpMin + 1)) + config.xpMin;
            const oldLevel = userLevel.level;
            const newXP = userLevel.xp + xpGained;
            const newLevel = this.calculateLevelFromXP(newXP);
            // Update user data
            yield database_1.db
                .update(database_1.userLevels)
                .set({
                xp: newXP,
                level: newLevel,
                totalMessages: userLevel.totalMessages + 1,
                lastMessageTimestamp: now,
                updatedAt: new Date()
            })
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.userLevels.userId, userId), (0, drizzle_orm_1.eq)(database_1.userLevels.guildId, guildId)));
            const leveledUp = newLevel > oldLevel;
            // Handle role progression if leveled up
            if (leveledUp) {
                yield this.handleRoleProgression(member, newLevel, oldLevel);
                yield this.announceLevel(member, newLevel, config, client);
            }
            return { leveledUp, newLevel, oldLevel };
        });
    }
    handleRoleProgression(member, newLevel, oldLevel) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const guild = member.guild;
                const levelRolesList = yield this.getLevelRoles(guild.id);
                // Remove all previous level roles
                const rolesToRemove = [];
                for (const levelRole of levelRolesList) {
                    if (levelRole.level <= oldLevel && member.roles.cache.has(levelRole.roleId)) {
                        const role = guild.roles.cache.get(levelRole.roleId);
                        if (role) {
                            rolesToRemove.push(role);
                        }
                    }
                }
                if (rolesToRemove.length > 0) {
                    yield member.roles.remove(rolesToRemove, 'Level role update');
                }
                // Add new level role
                const newLevelRole = levelRolesList.find(lr => lr.level === newLevel);
                if (newLevelRole) {
                    const newRole = guild.roles.cache.get(newLevelRole.roleId);
                    if (newRole) {
                        yield member.roles.add(newRole, `Reached level ${newLevel}`);
                    }
                }
            }
            catch (error) {
                console.error('Error handling role progression:', error);
            }
        });
    }
    announceLevel(member, newLevel, config, client) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userLevel = yield this.getUserLevel(member.id, member.guild.id);
                const xpProgress = this.getXPToNextLevel(userLevel.xp);
                const embed = {
                    color: 0x6366f1, // Modern indigo color
                    title: '🎉 Level Up!',
                    description: `**${member.displayName}** just reached **Level ${newLevel}**!`,
                    thumbnail: {
                        url: member.user.displayAvatarURL({ extension: 'png' })
                    },
                    fields: [
                        {
                            name: '✨ New Level',
                            value: `${newLevel}`,
                            inline: true
                        },
                        {
                            name: '🎯 Total XP',
                            value: `${userLevel.xp.toLocaleString()}`,
                            inline: true
                        },
                        {
                            name: '📈 Progress',
                            value: `${xpProgress.current}/${xpProgress.needed} XP to next level`,
                            inline: true
                        }
                    ],
                    timestamp: new Date().toISOString(),
                    footer: {
                        text: 'Keep chatting to gain more XP!',
                        iconURL: member.guild.iconURL({ extension: 'png' }) || undefined
                    }
                };
                // Check if user gets a new role
                const levelRolesList = yield this.getLevelRoles(member.guild.id);
                const newRole = levelRolesList.find(lr => lr.level === newLevel);
                if (newRole) {
                    const role = member.guild.roles.cache.get(newRole.roleId);
                    if (role) {
                        embed.fields.push({
                            name: '🎭 New Role',
                            value: `<@&${newRole.roleId}>`,
                            inline: false
                        });
                    }
                }
                if (config.announceInDM) {
                    try {
                        yield member.send({ embeds: [embed] });
                    }
                    catch (error) {
                        console.log(`Could not DM ${member.user.tag} about level up`);
                    }
                }
                if (config.announcementChannelId) {
                    const channel = member.guild.channels.cache.get(config.announcementChannelId);
                    if (channel) {
                        yield channel.send({ embeds: [embed] });
                    }
                }
            }
            catch (error) {
                console.error('Error announcing level:', error);
            }
        });
    }
    // Leaderboard
    getLeaderboard(guildId_1) {
        return __awaiter(this, arguments, void 0, function* (guildId, limit = 10, offset = 0) {
            return yield database_1.db
                .select()
                .from(database_1.userLevels)
                .where((0, drizzle_orm_1.eq)(database_1.userLevels.guildId, guildId))
                .orderBy((0, drizzle_orm_1.desc)(database_1.userLevels.level), (0, drizzle_orm_1.desc)(database_1.userLevels.xp))
                .limit(limit)
                .offset(offset);
        });
    }
    getUserRank(userId, guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            const allUsers = yield this.getLeaderboard(guildId, 1000);
            const userIndex = allUsers.findIndex(user => user.userId === userId);
            return userIndex >= 0 ? userIndex + 1 : 0;
        });
    }
    getLeaderboardCount(guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .select()
                .from(database_1.userLevels)
                .where((0, drizzle_orm_1.eq)(database_1.userLevels.guildId, guildId));
            return result.length;
        });
    }
}
exports.LevelingSystem = LevelingSystem;
exports.levelingSystem = new LevelingSystem();
