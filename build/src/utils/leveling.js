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
exports.levelingSystem = exports.LevelingSystem = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
class LevelingSystem {
    constructor() {
        this.cooldowns = new Map();
        this.usersPath = node_path_1.default.join(__dirname, '../data/levels/users.json');
        this.configPath = node_path_1.default.join(__dirname, '../data/levels/config.json');
    }
    loadUsers() {
        try {
            if (node_fs_1.default.existsSync(this.usersPath)) {
                return JSON.parse(node_fs_1.default.readFileSync(this.usersPath, 'utf8'));
            }
        }
        catch (error) {
            console.error('Error loading users data:', error);
        }
        return {};
    }
    saveUsers(users) {
        try {
            node_fs_1.default.writeFileSync(this.usersPath, JSON.stringify(users, null, 2));
        }
        catch (error) {
            console.error('Error saving users data:', error);
        }
    }
    loadConfig() {
        try {
            if (node_fs_1.default.existsSync(this.configPath)) {
                return JSON.parse(node_fs_1.default.readFileSync(this.configPath, 'utf8'));
            }
        }
        catch (error) {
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
    saveConfig(config) {
        try {
            node_fs_1.default.writeFileSync(this.configPath, JSON.stringify(config, null, 2));
        }
        catch (error) {
            console.error('Error saving config:', error);
        }
    }
    getUserKey(userId, guildId) {
        return `${guildId}-${userId}`;
    }
    getUserLevel(userId, guildId) {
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
    calculateLevelFromXP(xp) {
        // Formula: level = floor(0.1 * sqrt(xp))
        return Math.floor(0.1 * Math.sqrt(xp));
    }
    calculateXPForLevel(level) {
        // Formula: xp = (level / 0.1)^2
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
    addXP(member, client) {
        return __awaiter(this, void 0, void 0, function* () {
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
                yield this.handleRoleProgression(member, newLevel, oldLevel, config);
                yield this.announceLevel(member, newLevel, config, client);
            }
            return { leveledUp, newLevel, oldLevel };
        });
    }
    handleRoleProgression(member, newLevel, oldLevel, config) {
        return __awaiter(this, void 0, void 0, function* () {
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
                    yield member.roles.remove(rolesToRemove, 'Level role update');
                }
                // Add new level role
                const newRoleId = config.levelRoles[newLevel.toString()];
                if (newRoleId) {
                    const newRole = guild.roles.cache.get(newRoleId);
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
                        yield member.send({ embeds: [embed] });
                    }
                    catch (error) {
                        console.log(`Could not DM ${member.user.tag} about level up`);
                    }
                }
                if (config.announcementChannel) {
                    const channel = member.guild.channels.cache.get(config.announcementChannel);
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
    getLeaderboard(guildId, limit = 10) {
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
    setUserXP(userId, guildId, xp) {
        const users = this.loadUsers();
        const key = this.getUserKey(userId, guildId);
        const userLevel = this.getUserLevel(userId, guildId);
        userLevel.xp = Math.max(0, xp);
        userLevel.level = this.calculateLevelFromXP(userLevel.xp);
        users[key] = userLevel;
        this.saveUsers(users);
        return userLevel;
    }
    getConfig() {
        return this.loadConfig();
    }
}
exports.LevelingSystem = LevelingSystem;
exports.levelingSystem = new LevelingSystem();
