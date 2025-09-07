import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete messages from a specific user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user whose messages to delete')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to check (1-100)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(100)),

    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const user = interaction.options.getUser('user', true);
        const amount = interaction.options.getInteger('amount', true);
        const channel = interaction.channel as TextChannel;

        try {
            await interaction.deferReply({ ephemeral: true });

            const messages = await channel.messages.fetch({ limit: amount });
            const userMessages = messages.filter(msg => msg.author.id === user.id);

            if (userMessages.size === 0) {
                return await interaction.editReply({
                    content: `❌ No messages found from **${user.tag}** in the last ${amount} messages.`
                });
            }

            await channel.bulkDelete(userMessages, true);

            await interaction.editReply({
                content: `✅ Successfully deleted **${userMessages.size}** messages from **${user.tag}**!`
            });

        } catch (error) {
            console.error('Purge command error:', error);
            await interaction.editReply({
                content: '❌ Failed to delete messages. Messages older than 14 days cannot be bulk deleted.'
            });
        }
    },
};