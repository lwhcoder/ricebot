import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('unlock')
        .setDescription('Unlock a channel to allow everyone to send messages')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('The channel to unlock (defaults to current channel)')
                .setRequired(false)),

    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const channel = (interaction.options.getChannel('channel') || interaction.channel) as TextChannel;

        try {
            await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
                SendMessages: null // Reset to default
            });

            await interaction.reply({
                content: `🔓 **${channel.name}** has been unlocked!`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Unlock command error:', error);
            await interaction.reply({
                content: '❌ Failed to unlock channel. Make sure the bot has permission to manage channels.',
                ephemeral: true
            });
        }
    },
};