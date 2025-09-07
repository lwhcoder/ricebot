import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Fetches a random inspirational quote.'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const response = await fetch('https://zenquotes.io/api/random');
        const data = await response.json() as any;

        const quote = data[0]?.q;
        const author = data[0]?.a;

        if (!quote || !author) {
            await interaction.reply({ content: 'Could not fetch a quote.', ephemeral: true });
            return;
        }

        await interaction.reply({ content: `**"${quote}"** - ${author}` });
    },
};