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
exports.reactionRoleSystem = exports.ReactionRoleSystem = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const database_1 = require("../database");
class ReactionRoleSystem {
    addReactionRole(guildId, channelId, messageId, emoji, roleId) {
        return __awaiter(this, void 0, void 0, function* () {
            const newReactionRole = {
                guildId,
                channelId,
                messageId,
                emoji,
                roleId
            };
            const [reactionRole] = yield database_1.db.insert(database_1.reactionRoles).values(newReactionRole).returning();
            return reactionRole;
        });
    }
    removeReactionRole(messageId, emoji) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .delete(database_1.reactionRoles)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.reactionRoles.messageId, messageId), (0, drizzle_orm_1.eq)(database_1.reactionRoles.emoji, emoji)))
                .returning();
            return result.length > 0;
        });
    }
    getReactionRoles(messageId) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.db
                .select()
                .from(database_1.reactionRoles)
                .where((0, drizzle_orm_1.eq)(database_1.reactionRoles.messageId, messageId));
        });
    }
    getAllReactionRoles(guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.db
                .select()
                .from(database_1.reactionRoles)
                .where((0, drizzle_orm_1.eq)(database_1.reactionRoles.guildId, guildId));
        });
    }
    getReactionRole(messageId, emoji) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .select()
                .from(database_1.reactionRoles)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.reactionRoles.messageId, messageId), (0, drizzle_orm_1.eq)(database_1.reactionRoles.emoji, emoji)))
                .limit(1);
            return result[0] || null;
        });
    }
    handleReactionAdd(reaction, user) {
        return __awaiter(this, void 0, void 0, function* () {
            if (user.bot)
                return;
            const messageId = reaction.message.id;
            const emoji = this.getEmojiIdentifier(reaction);
            const reactionRole = yield this.getReactionRole(messageId, emoji);
            if (!reactionRole)
                return;
            try {
                const guild = reaction.message.guild;
                if (!guild)
                    return;
                const member = yield guild.members.fetch(user.id);
                const role = guild.roles.cache.get(reactionRole.roleId);
                if (role && !member.roles.cache.has(role.id)) {
                    yield member.roles.add(role, 'Reaction role added');
                    console.log(`Added role ${role.name} to ${user.tag} via reaction`);
                }
            }
            catch (error) {
                console.error('Error adding reaction role:', error);
            }
        });
    }
    handleReactionRemove(reaction, user) {
        return __awaiter(this, void 0, void 0, function* () {
            if (user.bot)
                return;
            const messageId = reaction.message.id;
            const emoji = this.getEmojiIdentifier(reaction);
            const reactionRole = yield this.getReactionRole(messageId, emoji);
            if (!reactionRole)
                return;
            try {
                const guild = reaction.message.guild;
                if (!guild)
                    return;
                const member = yield guild.members.fetch(user.id);
                const role = guild.roles.cache.get(reactionRole.roleId);
                if (role && member.roles.cache.has(role.id)) {
                    yield member.roles.remove(role, 'Reaction role removed');
                    console.log(`Removed role ${role.name} from ${user.tag} via reaction removal`);
                }
            }
            catch (error) {
                console.error('Error removing reaction role:', error);
            }
        });
    }
    clearReactionRolesForMessage(messageId) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .delete(database_1.reactionRoles)
                .where((0, drizzle_orm_1.eq)(database_1.reactionRoles.messageId, messageId))
                .returning();
            return result.length;
        });
    }
    validateReactionRoles(guild) {
        return __awaiter(this, void 0, void 0, function* () {
            const allReactionRoles = yield this.getAllReactionRoles(guild.id);
            const valid = [];
            const invalid = [];
            for (const rr of allReactionRoles) {
                try {
                    const channel = guild.channels.cache.get(rr.channelId);
                    if (!channel) {
                        invalid.push(rr);
                        continue;
                    }
                    const message = yield channel.messages.fetch(rr.messageId);
                    const role = guild.roles.cache.get(rr.roleId);
                    if (!message || !role) {
                        invalid.push(rr);
                    }
                    else {
                        valid.push(rr);
                    }
                }
                catch (error) {
                    invalid.push(rr);
                }
            }
            return { valid, invalid };
        });
    }
    cleanupInvalidReactionRoles(guild) {
        return __awaiter(this, void 0, void 0, function* () {
            const { invalid } = yield this.validateReactionRoles(guild);
            let cleaned = 0;
            for (const rr of invalid) {
                yield database_1.db
                    .delete(database_1.reactionRoles)
                    .where((0, drizzle_orm_1.eq)(database_1.reactionRoles.id, rr.id));
                cleaned++;
            }
            return cleaned;
        });
    }
    getEmojiIdentifier(reaction) {
        // For custom emojis, use the emoji ID
        if (reaction.emoji.id) {
            return reaction.emoji.id;
        }
        // For unicode emojis, use the emoji itself
        return reaction.emoji.name || '';
    }
    parseEmojiIdentifier(emojiString) {
        // Custom emoji format: <:name:id> or <a:name:id>
        const customEmojiMatch = emojiString.match(/<a?:(\w+):(\d+)>/);
        if (customEmojiMatch) {
            return {
                id: customEmojiMatch[2],
                name: customEmojiMatch[1]
            };
        }
        // Unicode emoji
        return {
            name: emojiString
        };
    }
    formatEmojiForDisplay(emoji, guild) {
        // Try to find custom emoji by ID
        const customEmoji = guild.emojis.cache.get(emoji);
        if (customEmoji) {
            return `<:${customEmoji.name}:${customEmoji.id}>`;
        }
        // Return as unicode emoji
        return emoji;
    }
}
exports.ReactionRoleSystem = ReactionRoleSystem;
exports.reactionRoleSystem = new ReactionRoleSystem();
