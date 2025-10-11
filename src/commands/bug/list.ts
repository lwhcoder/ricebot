import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { bugReports } from '../../database/schema.js';
import { eq, and, desc } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('bug-list')
        .setDescription('List bug reports')
        .addStringOption(option =>
            option.setName('status')
                .setDescription('Filter by status')
                .setRequired(false)
                .addChoices(
                    { name: 'Open', value: 'open' },
                    { name: 'In Progress', value: 'in-progress' },
                    { name: 'Resolved', value: 'resolved' },
                    { name: 'Closed', value: 'closed' }
                )
        )
        .addStringOption(option =>
            option.setName('severity')
                .setDescription('Filter by severity')
                .setRequired(false)
                .addChoices(
                    { name: 'Low', value: 'low' },
                    { name: 'Medium', value: 'medium' },
                    { name: 'High', value: 'high' },
                    { name: 'Critical', value: 'critical' }
                )
        )
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Filter by reporter')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const status = interaction.options.getString('status');
        const severity = interaction.options.getString('severity');
        const user = interaction.options.getUser('user');

        try {
            let query = db.select().from(bugReports)
                .where(eq(bugReports.guildId, interaction.guildId!))
                .orderBy(desc(bugReports.createdAt));

            // Apply filters
            const conditions = [eq(bugReports.guildId, interaction.guildId!)];
            
            if (status) {
                conditions.push(eq(bugReports.status, status));
            }
            if (severity) {
                conditions.push(eq(bugReports.severity, severity));
            }
            if (user) {
                conditions.push(eq(bugReports.userId, user.id));
            }

            const reports = await db.select().from(bugReports)
                .where(and(...conditions))
                .orderBy(desc(bugReports.createdAt))
                .limit(10);

            if (reports.length === 0) {
                return interaction.reply({
                    content: '📋 No bug reports found with the specified filters.',
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle('🐛 Bug Reports')
                .setColor(0xef4444)
                .setDescription(`Found **${reports.length}** bug report${reports.length !== 1 ? 's' : ''}`)
                .setThumbnail(interaction.guild.iconURL({ extension: 'png' }))
                .setTimestamp();

            for (const report of reports) {
                const statusEmoji = {
                    'open': '🔴',
                    'in-progress': '🟡',
                    'resolved': '🟢',
                    'closed': '⚫'
                };

                const severityEmoji = {
                    'low': '🟢',
                    'medium': '🟡',
                    'high': '🟠',
                    'critical': '🔴'
                };

                embed.addFields({
                    name: `#${report.id} - ${report.title}`,
                    value: `**Status:** ${statusEmoji[report.status as keyof typeof statusEmoji]} ${report.status}\n` +
                           `**Severity:** ${severityEmoji[report.severity as keyof typeof severityEmoji]} ${report.severity}\n` +
                           `**Reporter:** <@${report.userId}>\n` +
                           `**Created:** <t:${Math.floor(report.createdAt.getTime() / 1000)}:R>\n` +
                           (report.assignedTo ? `**Assigned:** <@${report.assignedTo}>\n` : '') +
                           `**Description:** ${report.description.substring(0, 100)}${report.description.length > 100 ? '...' : ''}`,
                    inline: false
                });
            }

            if (reports.length === 10) {
                embed.setFooter({ text: 'Showing first 10 results. Use filters to narrow down.' });
            }

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('Error listing bug reports:', error);
            await interaction.reply({
                content: '❌ An error occurred while fetching bug reports.',
                ephemeral: true
            });
        }
    }
};