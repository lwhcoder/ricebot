import { SlashCommandBuilder, CommandInteraction, EmbedBuilder } from 'discord.js';

export default {
	data: new SlashCommandBuilder()
		.setName('server')
		.setDescription('Provides information about the server.'),
async execute(interaction: CommandInteraction): Promise<void> {
	const embed = new EmbedBuilder()
		.setColor(0x9B59B6)
		.setTitle('Server Information')
		.addFields(
			{ name: 'Server Name', value: `${interaction.guild?.name ?? 'Unknown'}` },
			{ name: 'Member Count', value: `${interaction.guild?.memberCount ?? 'Unknown'}` }
		)
		.setTimestamp();
	// Use flags for ephemeral if needed in the future
	await interaction.reply({ embeds: [embed] });
	},
};