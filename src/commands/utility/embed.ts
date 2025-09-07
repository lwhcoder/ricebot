import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel } from 'discord.js';
import { checkAdminOrModPermission } from '../../utils/permissions';
export default {
    data: new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Send a custom embed to a specified channel.')
        .addStringOption(option =>
            option.setName('json')
                .setDescription('The JSON data for the embed')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('The channel to send the embed to')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const jsonInput = interaction.options.getString('json', true);
        const targetChannel = interaction.options.getChannel('channel', true) as TextChannel;

        // Check if the target channel is a text channel
        if (!targetChannel.isTextBased()) {
            await interaction.reply({ content: 'The specified channel is not a text channel.', ephemeral: true });
            return;
        }

        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
            return;
        }

        try {
            // Parse the JSON input
            const messageData = JSON.parse(jsonInput);

            // Validate the structure of the JSON
            if (!messageData || typeof messageData !== 'object') {
                await interaction.reply({ content: 'Invalid JSON data for the message.', ephemeral: true });
                return;
            }

            // Extract content, embeds, and attachments
            const { content, embeds, attachments } = messageData;

            // Validate embeds
            if (embeds && !Array.isArray(embeds)) {
                await interaction.reply({ content: 'The "embeds" field must be an array.', ephemeral: true });
                return;
            }

            // Ensure all embed properties are supported
            const validatedEmbeds = embeds?.map((embed:any) => ({
                title: embed.title || undefined,
                description: embed.description || undefined,
                color: embed.color || undefined,
                fields: embed.fields || undefined,
                thumbnail: embed.thumbnail ? { url: embed.thumbnail.url } : undefined,
                image: embed.image ? { url: embed.image.url } : undefined,
                footer: embed.footer ? { text: embed.footer.text, icon_url: embed.footer.icon_url } : undefined,
                author: embed.author ? { name: embed.author.name, url: embed.author.url, icon_url: embed.author.icon_url } : undefined,
                url: embed.url || undefined,
                timestamp: embed.timestamp || undefined,
            }));

            // Send the message to the specified channel
            await targetChannel.send({
                content: content || null,
                embeds: validatedEmbeds || [],
                files: attachments || [],
            });

            await interaction.reply({ content: `Message sent to ${targetChannel.name}.`, ephemeral: true });
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to parse or send the message. Ensure the JSON is valid.', ephemeral: true });
        }
    },
};