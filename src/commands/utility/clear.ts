import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('clear')
        .setDescription('Delete a specified number of messages')
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to delete (1-100)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(100)),

    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const amount = interaction.options.getInteger('amount', true);
        const channel = interaction.channel as TextChannel;

        try {
            await interaction.deferReply({ ephemeral: true });

            const messages = await channel.bulkDelete(amount, true);

            await interaction.editReply({
                content: `✅ Successfully deleted **${messages.size}** messages!`
            });

        } catch (error) {
            console.error('Clear command error:', error);
            await interaction.editReply({
                content: '❌ Failed to delete messages. Messages older than 14 days cannot be bulk deleted.'
            });
        }
    },
};