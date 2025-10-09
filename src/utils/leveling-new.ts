import { eq, and, desc } from 'drizzle-orm';
import { Client, Guild, GuildMember, TextChannel } from 'discord.js';
import { db, userLevels, levelConfigs, levelRoles, type UserLevel, type LevelConfig, type LevelRole, type NewUserLevel, type NewLevelConfig, type NewLevelRole } from '../database';

interface LevelProgress {
    current: number;
    needed: number;
    remaining: number;
}

interface LevelUpResult {
    leveledUp: boolean;
    newLevel: number;
    oldLevel: number;
}

export class LevelingSystem {
    private cooldowns: Map<string, number> = new Map();

    private getUserKey(userId: string, guildId: string): string {
        return `${guildId}-${userId}`;
    }

    // User Level Management
    public async getUserLevel(userId: string, guildId: string): Promise<UserLevel> {
        const userLevel = await db
            .select()
            .from(userLevels)
            .where(and(
                eq(userLevels.userId, userId),
                eq(userLevels.guildId, guildId)
            ))
            .limit(1);

        if (userLevel.length === 0) {
            // Create new user if doesn't exist
            const newUser: NewUserLevel = {
                userId,
                guildId,
                xp: 0,
                level: 0,
                totalMessages: 0,
                lastMessageTimestamp: 0
            };

            const [created] = await db.insert(userLevels).values(newUser).returning();
            return created;
        }

        return userLevel[0];
    }

    public async setUserXP(userId: string, guildId: string, xp: number): Promise<UserLevel> {
        const normalizedXP = Math.max(0, xp);
        const newLevel = this.calculateLevelFromXP(normalizedXP);

        const [updated] = await db
            .update(userLevels)
            .set({
                xp: normalizedXP,
                level: newLevel,
                updatedAt: new Date()
            })
            .where(and(
                eq(userLevels.userId, userId),
                eq(userLevels.guildId, guildId)
            ))
            .returning();

        return updated || await this.getUserLevel(userId, guildId);
    }

    // Level Calculations
    public calculateLevelFromXP(xp: number): number {
        return Math.floor(0.1 * Math.sqrt(xp));
    }

    public calculateXPForLevel(level: number): number {
        return Math.floor(Math.pow(level / 0.1, 2));
    }

    public getXPToNextLevel(currentXP: number): LevelProgress {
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
    public async getConfig(guildId: string): Promise<LevelConfig> {
        const config = await db
            .select()
            .from(levelConfigs)
            .where(eq(levelConfigs.guildId, guildId))
            .limit(1);

        if (config.length === 0) {
            // Create default config
            const defaultConfig: NewLevelConfig = {
                guildId,
                enabled: true,
                xpMin: 15,
                xpMax: 25,
                cooldown: 60000,
                announceInDM: false
            };

            const [created] = await db.insert(levelConfigs).values(defaultConfig).returning();
            return created;
        }

        return config[0];
    }

    public async updateConfig(guildId: string, updates: Partial<NewLevelConfig>): Promise<LevelConfig> {
        const [updated] = await db
            .update(levelConfigs)
            .set({ 
                ...updates, 
                updatedAt: new Date() 
            })
            .where(eq(levelConfigs.guildId, guildId))
            .returning();

        return updated || await this.getConfig(guildId);
    }

    // Level Roles Management
    public async getLevelRoles(guildId: string): Promise<LevelRole[]> {
        return await db
            .select()
            .from(levelRoles)
            .where(eq(levelRoles.guildId, guildId));
    }

    public async setLevelRole(guildId: string, level: number, roleId: string): Promise<LevelRole> {
        const existing = await db
            .select()
            .from(levelRoles)
            .where(and(
                eq(levelRoles.guildId, guildId),
                eq(levelRoles.level, level)
            ))
            .limit(1);

        if (existing.length > 0) {
            const [updated] = await db
                .update(levelRoles)
                .set({ roleId })
                .where(and(
                    eq(levelRoles.guildId, guildId),
                    eq(levelRoles.level, level)
                ))
                .returning();
            return updated;
        } else {
            const newRole: NewLevelRole = { guildId, level, roleId };
            const [created] = await db.insert(levelRoles).values(newRole).returning();
            return created;
        }
    }

    public async removeLevelRole(guildId: string, level: number): Promise<void> {
        await db
            .delete(levelRoles)
            .where(and(
                eq(levelRoles.guildId, guildId),
                eq(levelRoles.level, level)
            ));
    }

    // XP Addition and Level Up Logic
    public async addXP(member: GuildMember, client: Client): Promise<LevelUpResult> {
        const config = await this.getConfig(member.guild.id);
        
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

        const userLevel = await this.getUserLevel(userId, guildId);
        
        // Generate random XP
        const xpGained = Math.floor(Math.random() * (config.xpMax - config.xpMin + 1)) + config.xpMin;
        
        const oldLevel = userLevel.level;
        const newXP = userLevel.xp + xpGained;
        const newLevel = this.calculateLevelFromXP(newXP);
        
        // Update user data
        await db
            .update(userLevels)
            .set({
                xp: newXP,
                level: newLevel,
                totalMessages: userLevel.totalMessages + 1,
                lastMessageTimestamp: now,
                updatedAt: new Date()
            })
            .where(and(
                eq(userLevels.userId, userId),
                eq(userLevels.guildId, guildId)
            ));

        const leveledUp = newLevel > oldLevel;

        // Handle role progression if leveled up
        if (leveledUp) {
            await this.handleRoleProgression(member, newLevel, oldLevel);
            await this.announceLevel(member, newLevel, config, client);
        }

        return { leveledUp, newLevel, oldLevel };
    }

    private async handleRoleProgression(member: GuildMember, newLevel: number, oldLevel: number): Promise<void> {
        try {
            const guild = member.guild;
            const levelRolesList = await this.getLevelRoles(guild.id);
            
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
                await member.roles.remove(rolesToRemove, 'Level role update');
            }

            // Add new level role
            const newLevelRole = levelRolesList.find(lr => lr.level === newLevel);
            if (newLevelRole) {
                const newRole = guild.roles.cache.get(newLevelRole.roleId);
                if (newRole) {
                    await member.roles.add(newRole, `Reached level ${newLevel}`);
                }
            }
        } catch (error) {
            console.error('Error handling role progression:', error);
        }
    }

    private async announceLevel(member: GuildMember, newLevel: number, config: LevelConfig, client: Client): Promise<void> {
        try {
            const userLevel = await this.getUserLevel(member.id, member.guild.id);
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
            const levelRolesList = await this.getLevelRoles(member.guild.id);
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
                    await member.send({ embeds: [embed] });
                } catch (error) {
                    console.log(`Could not DM ${member.user.tag} about level up`);
                }
            }

            if (config.announcementChannelId) {
                const channel = member.guild.channels.cache.get(config.announcementChannelId) as TextChannel;
                if (channel) {
                    await channel.send({ embeds: [embed] });
                }
            }
        } catch (error) {
            console.error('Error announcing level:', error);
        }
    }

    // Leaderboard
    public async getLeaderboard(guildId: string, limit: number = 10, offset: number = 0): Promise<UserLevel[]> {
        return await db
            .select()
            .from(userLevels)
            .where(eq(userLevels.guildId, guildId))
            .orderBy(desc(userLevels.level), desc(userLevels.xp))
            .limit(limit)
            .offset(offset);
    }

    public async getUserRank(userId: string, guildId: string): Promise<number> {
        const allUsers = await this.getLeaderboard(guildId, 1000);
        const userIndex = allUsers.findIndex(user => user.userId === userId);
        return userIndex >= 0 ? userIndex + 1 : 0;
    }

    public async getLeaderboardCount(guildId: string): Promise<number> {
        const result = await db
            .select()
            .from(userLevels)
            .where(eq(userLevels.guildId, guildId));
        return result.length;
    }
}

export const levelingSystem = new LevelingSystem();