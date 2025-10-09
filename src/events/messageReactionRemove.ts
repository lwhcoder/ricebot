import { Events, MessageReaction, User } from 'discord.js';
import { reactionRoleSystem } from '../utils/reaction-roles';

export default {
    name: Events.MessageReactionRemove,
    async execute(reaction: MessageReaction, user: User) {
        // If the reaction is partial, fetch it
        if (reaction.partial) {
            try {
                await reaction.fetch();
            } catch (error) {
                console.error('Error fetching reaction:', error);
                return;
            }
        }

        // Handle reaction role removal
        await reactionRoleSystem.handleReactionRemove(reaction, user);
    },
};