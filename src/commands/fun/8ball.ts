import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

const responses = [
    'Yes.',
    'No.',
    'Maybe.',
    'Definitely.',
    'I don’t think so.',
    'Ask again later.',
    'It is certain.',
    'Very doubtful.',
];

export default {
    data: new SlashCommandBuilder()
        .setName('8ball')
        .setDescription('Ask the magic 8-ball a question.')
        .addStringOption(option =>
            option.setName('question')
                .setDescription('Your question')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const question = interaction.options.getString('question', true);
        const response = responses[Math.floor(Math.random() * responses.length)];

        await interaction.reply({ content: `🎱 **Question:** ${question}\n**Answer:** ${response}` });
    },
};