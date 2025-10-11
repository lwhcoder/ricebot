import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { bugReports } from '../../database/schema.js';
import { eq, and } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('bug-update')
        .setDescription('Update a bug report status')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Bug report ID')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('status')
                .setDescription('New status')
                .setRequired(true)
                .addChoices(
                    { name: 'Open', value: 'open' },
                    { name: 'In Progress', value: 'in-progress' },
                    { name: 'Resolved', value: 'resolved' },
                    { name: 'Closed', value: 'closed' }
                )
        )
        .addUserOption(option =>
            option.setName('assign_to')
                .setDescription('Assign to a user')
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

        const reportId = interaction.options.getInteger('id', true);
        const newStatus = interaction.options.getString('status', true);
        const assignTo = interaction.options.getUser('assign_to');

        try {
            // Find the bug report
            const report = await db.select().from(bugReports)
                .where(and(
                    eq(bugReports.id, reportId),
                    eq(bugReports.guildId, interaction.guildId!)
                ))
                .limit(1);

            if (report.length === 0) {
                return interaction.reply({
                    content: '❌ Bug report not found!',
                    ephemeral: true
                });
            }

            const bugReport = report[0];

            // Update the bug report
            const updateData: any = {
                status: newStatus,
                updatedAt: new Date()
            };

            if (assignTo) {
                updateData.assignedTo = assignTo.id;
            }

            await db.update(bugReports)
                .set(updateData)
                .where(eq(bugReports.id, reportId));

            // Create success embed
            const embed = new EmbedBuilder()
                .setTitle('✅ Bug Report Updated')
                .setColor(0x10b981)
                .addFields(
                    { name: 'Bug ID', value: `#${reportId}`, inline: true },
                    { name: 'Title', value: bugReport.title, inline: true },
                    { name: 'Status', value: `${bugReport.status} → **${newStatus}**`, inline: true }
                );

            if (assignTo) {
                embed.addFields({ name: 'Assigned To', value: `<@${assignTo.id}>`, inline: true });
            }

            embed.setFooter({ 
                text: `Updated by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
            .setTimestamp();

            // Try to notify the original reporter
            try {
                const originalReporter = await interaction.client.users.fetch(bugReport.userId);
                const dmEmbed = new EmbedBuilder()
                    .setTitle('🐛 Bug Report Update')
                    .setColor(0x6366f1)
                    .setDescription(`Your bug report has been updated in **${interaction.guild.name}**.`)
                    .addFields(
                        { name: 'Title', value: bugReport.title, inline: false },
                        { name: 'New Status', value: newStatus, inline: true },
                        { name: 'Updated By', value: interaction.user.tag, inline: true }
                    );

                if (assignTo) {
                    dmEmbed.addFields({ name: 'Assigned To', value: assignTo.tag, inline: true });
                }

                await originalReporter.send({ embeds: [dmEmbed] });
                embed.addFields({ name: '📨 Notification', value: '✅ Reporter notified via DM', inline: false });
            } catch (dmError) {
                embed.addFields({ name: '📨 Notification', value: '⚠️ Could not notify reporter', inline: false });
            }

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('Error updating bug report:', error);
            await interaction.reply({
                content: '❌ An error occurred while updating the bug report.',
                ephemeral: true
            });
        }
    }
};