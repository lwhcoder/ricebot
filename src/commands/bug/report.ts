import { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('bug-report')
        .setDescription('Report a bug using a detailed form'),
    
    async execute(interaction: ChatInputCommandInteraction) {
        const modal = new ModalBuilder()
            .setCustomId('bug_report_modal')
            .setTitle('🐛 Bug Report');

        // Bug title input
        const titleInput = new TextInputBuilder()
            .setCustomId('bug_title')
            .setLabel('Bug Title')
            .setPlaceholder('Brief description of the bug...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(100);

        // Bug description input
        const descriptionInput = new TextInputBuilder()
            .setCustomId('bug_description')
            .setLabel('Detailed Description')
            .setPlaceholder('Describe the bug in detail, steps to reproduce, expected behavior, etc.')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMaxLength(2000);

        // Severity input
        const severityInput = new TextInputBuilder()
            .setCustomId('bug_severity')
            .setLabel('Severity Level')
            .setPlaceholder('low, medium, high, or critical')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(10);

        // Environment/Context input
        const environmentInput = new TextInputBuilder()
            .setCustomId('bug_environment')
            .setLabel('Environment/Context (Optional)')
            .setPlaceholder('Discord client, operating system, browser, etc.')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(200);

        // Steps to reproduce input
        const stepsInput = new TextInputBuilder()
            .setCustomId('bug_steps')
            .setLabel('Steps to Reproduce (Optional)')
            .setPlaceholder('1. Do this...\n2. Then do that...\n3. Bug occurs...')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(false)
            .setMaxLength(1000);

        // Add inputs to action rows
        const titleRow = new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput);
        const descriptionRow = new ActionRowBuilder<TextInputBuilder>().addComponents(descriptionInput);
        const severityRow = new ActionRowBuilder<TextInputBuilder>().addComponents(severityInput);
        const environmentRow = new ActionRowBuilder<TextInputBuilder>().addComponents(environmentInput);
        const stepsRow = new ActionRowBuilder<TextInputBuilder>().addComponents(stepsInput);

        modal.addComponents(titleRow, descriptionRow, severityRow, environmentRow, stepsRow);

        await interaction.showModal(modal);
    }
};