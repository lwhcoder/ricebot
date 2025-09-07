import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel, PermissionsBitField } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock a channel to prevent everyone from sending messages')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('The channel to lock (defaults to current channel)')
                .setRequired(false)),

    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const channel = (interaction.options.getChannel('channel') || interaction.channel) as TextChannel;

        try {
            await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
                SendMessages: false
            });

            await interaction.reply({
                content: `🔒 **${channel.name}** has been locked!`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Lock command error:', error);
            await interaction.reply({
                content: '❌ Failed to lock channel. Make sure the bot has permission to manage channels.',
                ephemeral: true
            });
        }
    },
};