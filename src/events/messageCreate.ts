import { Events, Message } from 'discord.js';
import { levelingSystem } from '../utils/leveling-new';

export default {
    name: Events.MessageCreate,
    async execute(message: Message) {
        // Ignore bots and system messages
        if (message.author.bot || !message.guild || message.system) return;
        
        // Ignore commands (messages starting with common prefixes)
        if (message.content.startsWith('/') || message.content.startsWith('!') || message.content.startsWith('.')) return;
        
        // Ignore empty messages or messages with only whitespace
        if (!message.content.trim()) return;

        const member = message.member;
        if (!member) return;

        try {
            const result = await levelingSystem.addXP(member, message.client);
            
            if (result.leveledUp) {
                console.log(`🎉 ${member.user.tag} leveled up to level ${result.newLevel} in ${message.guild.name}`);
            }
        } catch (error) {
            console.error('Error processing XP gain:', error);
        }
    },
};