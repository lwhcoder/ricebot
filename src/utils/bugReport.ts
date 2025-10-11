import { db } from '../database/index.js';
import { bugReports } from '../database/schema.js';
import { eq } from 'drizzle-orm';
import { ModalSubmitInteraction, EmbedBuilder, ChannelType } from 'discord.js';

export class BugReportManager {
    static async handleBugReportModal(interaction: ModalSubmitInteraction) {
        if (!interaction.guild) return;

        const title = interaction.fields.getTextInputValue('bug_title');
        const description = interaction.fields.getTextInputValue('bug_description');
        const severity = interaction.fields.getTextInputValue('bug_severity').toLowerCase();
        const environment = interaction.fields.getTextInputValue('bug_environment') || null;
        const steps = interaction.fields.getTextInputValue('bug_steps') || null;

        // Validate severity
        const validSeverities = ['low', 'medium', 'high', 'critical'];
        const finalSeverity = validSeverities.includes(severity) ? severity : 'medium';

        try {
            // Create full description
            let fullDescription = description;
            if (environment) {
                fullDescription += `\n\n**Environment:** ${environment}`;
            }
            if (steps) {
                fullDescription += `\n\n**Steps to Reproduce:**\n${steps}`;
            }

            // Save to database
            const bugReport = await db.insert(bugReports).values({
                guildId: interaction.guildId!,
                userId: interaction.user.id,
                title,
                description: fullDescription,
                severity: finalSeverity,
                status: 'open'
            }).returning();

            const reportId = bugReport[0].id;

            // Create bug report embed
            const embed = new EmbedBuilder()
                .setTitle(`🐛 Bug Report #${reportId}`)
                .setColor(0xef4444)
                .addFields(
                    { name: '📝 Title', value: title, inline: false },
                    { name: '📄 Description', value: description.substring(0, 1000) + (description.length > 1000 ? '...' : ''), inline: false },
                    { name: '⚠️ Severity', value: finalSeverity.toUpperCase(), inline: true },
                    { name: '👤 Reporter', value: `<@${interaction.user.id}>`, inline: true },
                    { name: '📊 Status', value: 'Open', inline: true }
                )
                .setThumbnail(interaction.user.displayAvatarURL({ extension: 'png' }))
                .setFooter({ 
                    text: `Report ID: ${reportId}`,
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                .setTimestamp();

            if (environment) {
                embed.addFields({ name: '💻 Environment', value: environment, inline: false });
            }

            if (steps) {
                embed.addFields({ name: '🔄 Steps to Reproduce', value: steps.substring(0, 1000) + (steps.length > 1000 ? '...' : ''), inline: false });
            }

            // Try to find a bug reports channel
            let bugChannel = null;
            const channels = interaction.guild.channels.cache.filter(ch => 
                ch.type === ChannelType.GuildText && 
                (ch.name.includes('bug') || ch.name.includes('report'))
            );

            if (channels.size > 0) {
                bugChannel = channels.first();
            }

            if (bugChannel && bugChannel.type === ChannelType.GuildText) {
                const message = await bugChannel.send({ embeds: [embed] });
                
                // Update database with message info
                await db.update(bugReports)
                    .set({ 
                        channelId: bugChannel.id, 
                        messageId: message.id 
                    })
                    .where(eq(bugReports.id, reportId));
            }

            await interaction.reply({
                content: `✅ Bug report #${reportId} has been submitted successfully!` + 
                         (bugChannel ? ` It has been posted in ${bugChannel}.` : ''),
                embeds: [embed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error handling bug report:', error);
            await interaction.reply({
                content: '❌ An error occurred while submitting your bug report. Please try again.',
                ephemeral: true
            });
        }
    }
}