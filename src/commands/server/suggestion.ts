import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder, TextChannel } from 'discord.js';

const SUGGESTIONS_CHANNEL_ID = '1395484286634823702';

export const data = new SlashCommandBuilder()
    .setName('suggestion')
    .setDescription('Submit a suggestion to the server.')
    .addStringOption(option =>
        option.setName('text')
            .setDescription('Your suggestion')
            .setRequired(true)
    );

export async function execute(interaction: ChatInputCommandInteraction) {
    const suggestion = interaction.options.getString('text', true);

    const embed = new EmbedBuilder()
        .setTitle('New Suggestion')
        .setDescription(suggestion)
        .setColor(0x00AE86)
        .setFooter({ text: `Suggested by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
        .setTimestamp();

    const channel = interaction.client.channels.cache.get(SUGGESTIONS_CHANNEL_ID);

    const { MessageFlags } = require('discord.js');
    if (!channel || !channel.isTextBased() || !(channel instanceof TextChannel)) {
        await interaction.reply({ content: 'Suggestions channel not found.', flags: MessageFlags.Ephemeral });
        return;
    }

    await channel.send({ embeds: [embed] });
    await interaction.reply({ content: 'Your suggestion has been submitted!', flags: MessageFlags.Ephemeral });
}