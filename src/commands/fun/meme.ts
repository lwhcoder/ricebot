import { SlashCommandBuilder, CommandInteraction } from 'discord.js';
import fetch from 'node-fetch';

export default {
    data: new SlashCommandBuilder()
        .setName('meme')
        .setDescription('Fetches a random meme from Reddit.'),
    async execute(interaction: CommandInteraction): Promise<void> {
        const response = await fetch('https://www.reddit.com/r/memes/random/.json');
        const data = await response.json() as any;
        const meme = data[0]?.data?.children[0]?.data;

        if (!meme) {
            await interaction.reply({ content: 'Could not fetch a meme.', ephemeral: true });
            return;
        }

        await interaction.reply({
            content: meme.title,
            files: [meme.url]
        });
    },
};