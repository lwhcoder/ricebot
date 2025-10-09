import { eq, and } from 'drizzle-orm';
import { db, reactionRoles, type ReactionRole, type NewReactionRole } from '../database';
import { Guild, GuildMember, MessageReaction, User, TextChannel, Message } from 'discord.js';

export class ReactionRoleSystem {
    
    public async addReactionRole(
        guildId: string,
        channelId: string,
        messageId: string,
        emoji: string,
        roleId: string
    ): Promise<ReactionRole> {
        const newReactionRole: NewReactionRole = {
            guildId,
            channelId,
            messageId,
            emoji,
            roleId
        };

        const [reactionRole] = await db.insert(reactionRoles).values(newReactionRole).returning();
        return reactionRole;
    }

    public async removeReactionRole(
        messageId: string,
        emoji: string
    ): Promise<boolean> {
        const result = await db
            .delete(reactionRoles)
            .where(and(
                eq(reactionRoles.messageId, messageId),
                eq(reactionRoles.emoji, emoji)
            ))
            .returning();

        return result.length > 0;
    }

    public async getReactionRoles(messageId: string): Promise<ReactionRole[]> {
        return await db
            .select()
            .from(reactionRoles)
            .where(eq(reactionRoles.messageId, messageId));
    }

    public async getAllReactionRoles(guildId: string): Promise<ReactionRole[]> {
        return await db
            .select()
            .from(reactionRoles)
            .where(eq(reactionRoles.guildId, guildId));
    }

    public async getReactionRole(messageId: string, emoji: string): Promise<ReactionRole | null> {
        const result = await db
            .select()
            .from(reactionRoles)
            .where(and(
                eq(reactionRoles.messageId, messageId),
                eq(reactionRoles.emoji, emoji)
            ))
            .limit(1);

        return result[0] || null;
    }

    public async handleReactionAdd(reaction: MessageReaction, user: User): Promise<void> {
        if (user.bot) return;

        const messageId = reaction.message.id;
        const emoji = this.getEmojiIdentifier(reaction);
        
        const reactionRole = await this.getReactionRole(messageId, emoji);
        if (!reactionRole) return;

        try {
            const guild = reaction.message.guild;
            if (!guild) return;

            const member = await guild.members.fetch(user.id);
            const role = guild.roles.cache.get(reactionRole.roleId);

            if (role && !member.roles.cache.has(role.id)) {
                await member.roles.add(role, 'Reaction role added');
                console.log(`Added role ${role.name} to ${user.tag} via reaction`);
            }
        } catch (error) {
            console.error('Error adding reaction role:', error);
        }
    }

    public async handleReactionRemove(reaction: MessageReaction, user: User): Promise<void> {
        if (user.bot) return;

        const messageId = reaction.message.id;
        const emoji = this.getEmojiIdentifier(reaction);
        
        const reactionRole = await this.getReactionRole(messageId, emoji);
        if (!reactionRole) return;

        try {
            const guild = reaction.message.guild;
            if (!guild) return;

            const member = await guild.members.fetch(user.id);
            const role = guild.roles.cache.get(reactionRole.roleId);

            if (role && member.roles.cache.has(role.id)) {
                await member.roles.remove(role, 'Reaction role removed');
                console.log(`Removed role ${role.name} from ${user.tag} via reaction removal`);
            }
        } catch (error) {
            console.error('Error removing reaction role:', error);
        }
    }

    public async clearReactionRolesForMessage(messageId: string): Promise<number> {
        const result = await db
            .delete(reactionRoles)
            .where(eq(reactionRoles.messageId, messageId))
            .returning();

        return result.length;
    }

    public async validateReactionRoles(guild: Guild): Promise<{
        valid: ReactionRole[];
        invalid: ReactionRole[];
    }> {
        const allReactionRoles = await this.getAllReactionRoles(guild.id);
        const valid: ReactionRole[] = [];
        const invalid: ReactionRole[] = [];

        for (const rr of allReactionRoles) {
            try {
                const channel = guild.channels.cache.get(rr.channelId) as TextChannel;
                if (!channel) {
                    invalid.push(rr);
                    continue;
                }

                const message = await channel.messages.fetch(rr.messageId);
                const role = guild.roles.cache.get(rr.roleId);

                if (!message || !role) {
                    invalid.push(rr);
                } else {
                    valid.push(rr);
                }
            } catch (error) {
                invalid.push(rr);
            }
        }

        return { valid, invalid };
    }

    public async cleanupInvalidReactionRoles(guild: Guild): Promise<number> {
        const { invalid } = await this.validateReactionRoles(guild);
        let cleaned = 0;

        for (const rr of invalid) {
            await db
                .delete(reactionRoles)
                .where(eq(reactionRoles.id, rr.id));
            cleaned++;
        }

        return cleaned;
    }

    private getEmojiIdentifier(reaction: MessageReaction): string {
        // For custom emojis, use the emoji ID
        if (reaction.emoji.id) {
            return reaction.emoji.id;
        }
        // For unicode emojis, use the emoji itself
        return reaction.emoji.name || '';
    }

    public parseEmojiIdentifier(emojiString: string): { id?: string; name: string } {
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

    public formatEmojiForDisplay(emoji: string, guild: Guild): string {
        // Try to find custom emoji by ID
        const customEmoji = guild.emojis.cache.get(emoji);
        if (customEmoji) {
            return `<:${customEmoji.name}:${customEmoji.id}>`;
        }
        
        // Return as unicode emoji
        return emoji;
    }
}

export const reactionRoleSystem = new ReactionRoleSystem();