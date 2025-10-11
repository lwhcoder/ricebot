import { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('ticket-create')
        .setDescription('Create a support ticket'),
    
    async execute(interaction: ChatInputCommandInteraction) {
        const modal = new ModalBuilder()
            .setCustomId('ticket_create_modal')
            .setTitle('🎫 Create Support Ticket');

        // Subject input
        const subjectInput = new TextInputBuilder()
            .setCustomId('ticket_subject')
            .setLabel('Subject/Title')
            .setPlaceholder('Brief summary of your issue...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(100);

        // Description input
        const descriptionInput = new TextInputBuilder()
            .setCustomId('ticket_description')
            .setLabel('Description')
            .setPlaceholder('Detailed description of your issue or request...')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMaxLength(2000);

        // Priority input
        const priorityInput = new TextInputBuilder()
            .setCustomId('ticket_priority')
            .setLabel('Priority Level')
            .setPlaceholder('low, normal, high, or urgent')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setValue('normal')
            .setMaxLength(10);

        // Contact input
        const contactInput = new TextInputBuilder()
            .setCustomId('ticket_contact')
            .setLabel('Additional Contact Info (Optional)')
            .setPlaceholder('Email, Discord tag, or other contact method...')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(200);

        // Add inputs to action rows
        const subjectRow = new ActionRowBuilder<TextInputBuilder>().addComponents(subjectInput);
        const descriptionRow = new ActionRowBuilder<TextInputBuilder>().addComponents(descriptionInput);
        const priorityRow = new ActionRowBuilder<TextInputBuilder>().addComponents(priorityInput);
        const contactRow = new ActionRowBuilder<TextInputBuilder>().addComponents(contactInput);

        modal.addComponents(subjectRow, descriptionRow, priorityRow, contactRow);

        await interaction.showModal(modal);
    }
};