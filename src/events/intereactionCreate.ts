import { Events, MessageFlags, Interaction } from 'discord.js';
import { GiveawayManager } from '../utils/giveaway.js';
import { BugReportManager } from '../utils/bugReport.js';
import { TicketManager } from '../utils/ticket.js';

interface Command {
    execute: (interaction: Interaction) => Promise<void>;
}

interface Client {
    commands: Map<string, Command>;
}

export default {
    name: Events.InteractionCreate,
    async execute(interaction: Interaction): Promise<void> {
        // Handle slash commands
        if (interaction.isChatInputCommand()) {
            const command: Command | undefined = (interaction.client as unknown as Client).commands.get(interaction.commandName);

            if (!command) {
                console.error(`No command matching ${interaction.commandName} was found.`);
                return;
            }

            try {
                await command.execute(interaction);
            } catch (error) {
                console.error(error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
                } else {
                    await interaction.reply({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
                }
            }
        }
        
        // Handle button interactions
        else if (interaction.isButton()) {
            try {
                if (interaction.customId === 'giveaway_enter') {
                    await GiveawayManager.handleGiveawayEntry(interaction);
                }
                else if (interaction.customId.startsWith('ticket_claim_')) {
                    const ticketId = parseInt(interaction.customId.split('_')[2]);
                    await TicketManager.handleTicketClaim(interaction, ticketId);
                }
                else if (interaction.customId.startsWith('ticket_close_')) {
                    // This can be handled by the close command
                    await interaction.reply({
                        content: 'Please use the `/ticket-close` command to close this ticket.',
                        ephemeral: true
                    });
                }
            } catch (error) {
                console.error('Error handling button interaction:', error);
                if (!interaction.replied) {
                    await interaction.reply({
                        content: 'An error occurred while processing your request.',
                        ephemeral: true
                    });
                }
            }
        }
        
        // Handle modal submissions
        else if (interaction.isModalSubmit()) {
            try {
                if (interaction.customId === 'bug_report_modal') {
                    await BugReportManager.handleBugReportModal(interaction);
                }
                else if (interaction.customId === 'ticket_create_modal') {
                    await TicketManager.handleTicketModal(interaction);
                }
            } catch (error) {
                console.error('Error handling modal submission:', error);
                if (!interaction.replied) {
                    await interaction.reply({
                        content: 'An error occurred while processing your submission.',
                        ephemeral: true
                    });
                }
            }
        }
    },
};