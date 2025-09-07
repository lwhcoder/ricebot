import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('hangman')
        .setDescription('Starts a game of hangman.'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        await interaction.reply({ content: 'Hangman game is under development!', ephemeral: true });
    },
};