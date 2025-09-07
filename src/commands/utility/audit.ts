import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { checkAdminOrModPermission } from '../../utils/permissions';
export default {
    data: new SlashCommandBuilder()
        .setName('audit')
        .setDescription('Displays recent server activity logs.'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const guild = interaction.guild;

        if (!guild) {
            await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
            return;
        }

        if (!checkAdminOrModPermission(interaction)) {
            await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
            return;
        }

        const auditLogs = await guild.fetchAuditLogs({ limit: 5 });
        const entries = auditLogs.entries.map(entry => ({
            action: entry.action,
            user: entry.executor?.tag || 'Unknown',
            target: entry.target?.toString() || 'Unknown',
            reason: entry.reason || 'No reason provided',
        }));

        const logMessage = entries.map(entry => `**Action:** ${entry.action}\n**User:** ${entry.user}\n**Target:** ${entry.target}\n**Reason:** ${entry.reason}`).join('\n\n');

        await interaction.reply({ content: logMessage || 'No recent audit logs found.', ephemeral: true });
    },
};