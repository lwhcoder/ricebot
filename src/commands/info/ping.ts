import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Replies with Pong!'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('🏓 Pong!')
            .setDescription('The bot is online and responsive.')
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    },
};