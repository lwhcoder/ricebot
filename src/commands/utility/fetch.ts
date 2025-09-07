import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { checkAdminOrModPermission } from '../../utils/permissions';
export default {
    data: new SlashCommandBuilder()
        .setName('fetch')
        .setDescription('Fetches information about a message or user.')
        .addStringOption(option =>
            option.setName('messageid')
                .setDescription('The message ID to fetch')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const messageId = interaction.options.getString('messageid', true);

        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
            return;
        }

        try {
            const message = await interaction.channel?.messages.fetch(messageId);
            if (!message) {
                await interaction.reply({ content: 'Message not found.', ephemeral: true });
                return;
            }

            await interaction.reply({ 
                content: `**Message Author:** ${message.author.tag}\n**Content:** ${message.content || 'No content'}\n**Created:** <t:${Math.floor(message.createdTimestamp / 1000)}:F>`,
                ephemeral: true 
            });
        } catch (error) {
            await interaction.reply({ content: 'Failed to fetch the message.', ephemeral: true });
        }
    },
};