import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import fetch from 'node-fetch';

export default {
    data: new SlashCommandBuilder()
        .setName('gif')
        .setDescription('Searches for a GIF.')
        .addStringOption(option =>
            option.setName('query')
                .setDescription('Search term for the GIF')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const query = interaction.options.getString('query', true);
        const response = await fetch(`https://api.giphy.com/v1/gifs/search?api_key=EmgY4pSx0noqNchDNwJezqFfRb0G7AfF&q=${encodeURIComponent(query)}&limit=1`);
        const data = await response.json() as {
            data: Array<{
                images?: {
                    original?: {
                        url?: string;
                    };
                };
            }>;
        };

        const gifUrl = data.data[0]?.images?.original?.url;

        if (!gifUrl) {
            await interaction.reply({ content: 'No GIFs found for your query.', ephemeral: true });
            return;
        }

        await interaction.reply({ content: gifUrl });
    },
};