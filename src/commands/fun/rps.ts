import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

const choices = ['rock', 'paper', 'scissors'];

export default {
    data: new SlashCommandBuilder()
        .setName('rps')
        .setDescription('Play rock-paper-scissors with the bot.')
        .addStringOption(option =>
            option.setName('choice')
                .setDescription('Your choice: rock, paper, or scissors')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const userChoice = interaction.options.getString('choice', true).toLowerCase();
        const botChoice = choices[Math.floor(Math.random() * choices.length)];

        if (!choices.includes(userChoice)) {
            await interaction.reply({ content: 'Invalid choice. Please choose rock, paper, or scissors.', ephemeral: true });
            return;
        }

        let result = '';
        if (userChoice === botChoice) {
            result = 'It\'s a tie!';
        } else if (
            (userChoice === 'rock' && botChoice === 'scissors') ||
            (userChoice === 'paper' && botChoice === 'rock') ||
            (userChoice === 'scissors' && botChoice === 'paper')
        ) {
            result = 'You win!';
        } else {
            result = 'You lose!';
        }

        await interaction.reply({ content: `You chose **${userChoice}**. I chose **${botChoice}**. ${result}` });
    },
};