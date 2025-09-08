import fs from 'node:fs';
import path from 'node:path';
import { Client, Guild, GuildMember, TextChannel } from 'discord.js';

interface UserLevel {
    userId: string;
    guildId: string;
    xp: number;
    level: number;
    totalMessages: number;
    lastMessageTimestamp: number;
}

interface LevelConfig {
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
    
export class LevelingSystem {
    private usersPath: string;
    private configPath: string;
    private cooldowns: Map<string, number> = new Map();

    constructor() {
        this.usersPath = path.join(__dirname, '../data/levels/users.json');
        this.configPath = path.join(__dirname, '../data/levels/config.json');
    }

    private loadUsers(): { [key: string]: UserLevel } {
        try {
            if (fs.existsSync(this.usersPath)) {
                return JSON.parse(fs.readFileSync(this.usersPath, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading users data:', error);
        }
        return {};
    }

    private saveUsers(users: { [key: string]: UserLevel }): void {
        try {
            fs.writeFileSync(this.usersPath, JSON.stringify(users, null, 2));
        } catch (error) {
            console.error('Error saving users data:', error);
        }
    }

    private loadConfig(): LevelConfig {
        try {
            if (fs.existsSync(this.configPath)) {
                return JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading config:', error);
        }
        // Return default config
        return {
            enabled: true,
            xpPerMessage: { min: 15, max: 25 },
            cooldown: 60000,
            levelRoles: {},
            announceInDM: false
        };
    }

    public saveConfig(config: LevelConfig): void {
        try {
            fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2));
        } catch (error) {
            console.error('Error saving config:', error);
        }
    }

    private getUserKey(userId: string, guildId: string): string {
        return `${guildId}-${userId}`;
    }

    public getUserLevel(userId: string, guildId: string): UserLevel {
        const users = this.loadUsers();
        const key = this.getUserKey(userId, guildId);
        
        return users[key] || {
            userId,
            guildId,
            xp: 0,
            level: 0,
            totalMessages: 0,
            lastMessageTimestamp: 0
        };
    }

    public calculateLevelFromXP(xp: number): number {
        // Formula: level = floor(0.1 * sqrt(xp))
        return Math.floor(0.1 * Math.sqrt(xp));
    }

    public calculateXPForLevel(level: number): number {
        // Formula: xp = (level / 0.1)^2
        return Math.floor(Math.pow(level / 0.1, 2));
    }

    public getXPToNextLevel(currentXP: number): { current: number, needed: number, remaining: number } {
        const currentLevel = this.calculateLevelFromXP(currentXP);
        const nextLevelXP = this.calculateXPForLevel(currentLevel + 1);
        const currentLevelXP = this.calculateXPForLevel(currentLevel);
        
        return {
            current: currentXP - currentLevelXP,
            needed: nextLevelXP - currentLevelXP,
            remaining: nextLevelXP - currentXP
        };
    }

    public async addXP(member: GuildMember, client: Client): Promise<{ leveledUp: boolean, newLevel: number, oldLevel: number }> {
        const config = this.loadConfig();
        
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

        const users = this.loadUsers();
        const userLevel = this.getUserLevel(userId, guildId);
        
        // Generate random XP
        const xpGained = Math.floor(Math.random() * (config.xpPerMessage.max - config.xpPerMessage.min + 1)) + config.xpPerMessage.min;
        
        const oldLevel = userLevel.level;
        userLevel.xp += xpGained;
        userLevel.totalMessages += 1;
        userLevel.lastMessageTimestamp = now;
        
        const newLevel = this.calculateLevelFromXP(userLevel.xp);
        userLevel.level = newLevel;
        
        const leveledUp = newLevel > oldLevel;
        
        // Save updated user data
        users[cooldownKey] = userLevel;
        this.saveUsers(users);

        // Handle role progression if leveled up
        if (leveledUp) {
            await this.handleRoleProgression(member, newLevel, oldLevel, config);
            await this.announceLevel(member, newLevel, config, client);
        }

        return { leveledUp, newLevel, oldLevel };
    }

    private async handleRoleProgression(member: GuildMember, newLevel: number, oldLevel: number, config: LevelConfig): Promise<void> {
        try {
            const guild = member.guild;
            
            // Remove all previous level roles
            const rolesToRemove = [];
            for (const [level, roleId] of Object.entries(config.levelRoles)) {
                if (parseInt(level) <= oldLevel && member.roles.cache.has(roleId)) {
                    const role = guild.roles.cache.get(roleId);
                    if (role) {
                        rolesToRemove.push(role);
                    }
                }
            }

            if (rolesToRemove.length > 0) {
                await member.roles.remove(rolesToRemove, 'Level role update');
            }

            // Add new level role
            const newRoleId = config.levelRoles[newLevel.toString()];
            if (newRoleId) {
                const newRole = guild.roles.cache.get(newRoleId);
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
            const embed = {
                color: 0xbb33ff,
                title: '🎉 Level Up!',
                description: `Congratulations **${member.user.tag}**! You've reached **Level ${newLevel}**!`,
                thumbnail: {
                    url: member.user.displayAvatarURL({ extension: 'png' })
                },
                fields: [
                    {
                        name: 'New Level',
                        value: `${newLevel}`,
                        inline: true
                    },
                    {
                        name: 'Total XP',
                        value: `${this.getUserLevel(member.id, member.guild.id).xp}`,
                        inline: true
                    }
                ],
                timestamp: new Date().toISOString(),
                footer: {
                    text: 'Keep chatting to gain more XP!'
                }
            };

            // Check if user gets a new role
            const roleId = config.levelRoles[newLevel.toString()];
            if (roleId) {
                const role = member.guild.roles.cache.get(roleId);
                if (role) {
                    embed.fields.push({
                        name: '🎭 New Role',
                        value: `<@&${roleId}>`,
                        inline: true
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

            if (config.announcementChannel) {
                const channel = member.guild.channels.cache.get(config.announcementChannel) as TextChannel;
                if (channel) {
                    await channel.send({ embeds: [embed] });
                }
            }
        } catch (error) {
            console.error('Error announcing level:', error);
        }
    }

    public getLeaderboard(guildId: string, limit: number = 10): UserLevel[] {
        const users = this.loadUsers();
        
        return Object.values(users)
            .filter(user => user.guildId === guildId)
            .sort((a, b) => {
                if (b.level !== a.level) {
                    return b.level - a.level;
                }
                return b.xp - a.xp;
            })
            .slice(0, limit);
    }

    public setUserXP(userId: string, guildId: string, xp: number): UserLevel {
        const users = this.loadUsers();
        const key = this.getUserKey(userId, guildId);
        
        const userLevel = this.getUserLevel(userId, guildId);
        userLevel.xp = Math.max(0, xp);
        userLevel.level = this.calculateLevelFromXP(userLevel.xp);
        
        users[key] = userLevel;
        this.saveUsers(users);
        
        return userLevel;
    }

    public getConfig(): LevelConfig {
        return this.loadConfig();
    }
}

export const levelingSystem = new LevelingSystem();