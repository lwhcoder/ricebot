import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a user from the server')
        .addStringOption(option =>
            option.setName('userid')
                .setDescription('The user ID to unban')
                .setRequired(true)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const userId = interaction.options.getString('userid', true);

        try {
            // Check if the user is actually banned
            const bans = await interaction.guild?.bans.fetch();
            const bannedUser = bans?.get(userId);

            if (!bannedUser) {
                return await interaction.reply({
                    content: '❌ User is not banned or user ID is invalid!',
                    ephemeral: true
                });
            }

            await interaction.guild?.members.unban(userId, `Unbanned by ${interaction.user.tag}`);
            
            await interaction.reply({
                content: `✅ **${bannedUser.user.tag}** has been unbanned!`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Unban command error:', error);
            await interaction.reply({
                content: '❌ Failed to unban user. Make sure the bot has permission to manage bans and the user ID is valid.',
                ephemeral: true
            });
        }
    },
};