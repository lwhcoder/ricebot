import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('trivia')
        .setDescription('Starts a trivia game.'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        await interaction.reply({ content: 'Trivia game is under development!', ephemeral: true });
    },
};