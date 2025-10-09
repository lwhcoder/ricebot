import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';
import { warningSystem } from '../../utils/warning';
import { logger } from '../../utils/logger';

export default {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Issue a warning to a member')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Member to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(true)
                .setMaxLength(500)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const targetUser = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason', true);

        try {
            const member = await interaction.guild.members.fetch(targetUser.id);
            
            if (!member) {
                return await interaction.reply({
                    content: '❌ Member not found in this server!',
                    ephemeral: true
                });
            }

            // Validation checks
            if (targetUser.id === interaction.user.id) {
                return await interaction.reply({
                    content: '⚠️ You cannot warn yourself!',
                    ephemeral: true
                });
            }

            if (targetUser.bot) {
                return await interaction.reply({
                    content: '🤖 You cannot warn bots!',
                    ephemeral: true
                });
            }

            // Check if target has higher or equal role
            const authorMember = interaction.member as any;
            if (member.roles.highest.position >= authorMember.roles.highest.position && 
                interaction.guild.ownerId !== interaction.user.id) {
                return await interaction.reply({
                    content: '⚠️ You cannot warn members with equal or higher roles!',
                    ephemeral: true
                });
            }

            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setColor(0xf59e0b) // Amber
                .setTitle('⚠️ Confirm Warning')
                .setDescription(`Are you sure you want to warn **${member.displayName}**?`)
                .addFields(
                    {
                        name: '👤 Member',
                        value: `${targetUser} (${targetUser.tag})`,
                        inline: true
                    },
                    {
                        name: '👮 Moderator',
                        value: `${interaction.user} (${interaction.user.tag})`,
                        inline: true
                    },
                    {
                        name: '📝 Reason',
                        value: `\`\`\`${reason}\`\`\``,
                        inline: false
                    }
                )
                .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                .setFooter({ 
                    text: 'This warning will be recorded in the database',
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                .setTimestamp();

            const confirmRow = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('warn_confirm')
                        .setLabel('✅ Confirm Warning')
                        .setStyle(ButtonStyle.Danger),
                    new ButtonBuilder()
                        .setCustomId('warn_cancel')
                        .setLabel('❌ Cancel')
                        .setStyle(ButtonStyle.Secondary)
                );

            const response = await interaction.reply({
                embeds: [confirmEmbed],
                components: [confirmRow],
                ephemeral: true,
                fetchReply: true
            });

            // Handle button interactions
            const collector = response.createMessageComponentCollector({ 
                time: 60000 // 1 minute 
            });

            collector.on('collect', async (buttonInteraction) => {
                if (buttonInteraction.user.id !== interaction.user.id) {
                    return buttonInteraction.reply({ 
                        content: '❌ Only the command user can confirm this action!', 
                        ephemeral: true 
                    });
                }

                if (buttonInteraction.customId === 'warn_confirm') {
                    try {
                        // Add warning to database
                        const warning = await warningSystem.addWarning(
                            targetUser.id,
                            interaction.guild!.id,
                            interaction.user.id,
                            reason
                        );

                        // Get total warning count
                        const totalWarnings = await warningSystem.getWarningCount(
                            targetUser.id,
                            interaction.guild!.id
                        );

                        // Log the moderation action
                        await logger.logModeration(
                            'warn',
                            targetUser.id,
                            interaction.guild!.id,
                            interaction.user.id,
                            reason
                        );

                        // Create success embed
                        const successEmbed = new EmbedBuilder()
                            .setColor(0xef4444) // Red
                            .setTitle('⚠️ Warning Issued')
                            .setDescription(`**${member.displayName}** has been warned successfully.`)
                            .addFields(
                                {
                                    name: '📝 Reason',
                                    value: `\`\`\`${reason}\`\`\``,
                                    inline: false
                                },
                                {
                                    name: '🔢 Total Warnings',
                                    value: `**${totalWarnings}** warning${totalWarnings !== 1 ? 's' : ''}`,
                                    inline: true
                                },
                                {
                                    name: '🆔 Warning ID',
                                    value: `#${warning.id}`,
                                    inline: true
                                },
                                {
                                    name: '⏰ Issued',
                                    value: `<t:${Math.floor(Date.now() / 1000)}:f>`,
                                    inline: true
                                }
                            )
                            .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                            .setFooter({ 
                                text: `Warned by ${interaction.user.tag}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                            .setTimestamp();

                        // Try to DM the user
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor(0xf59e0b)
                                .setTitle('⚠️ Warning Received')
                                .setDescription(`You have received a warning in **${interaction.guild!.name}**.`)
                                .addFields(
                                    {
                                        name: '📝 Reason',
                                        value: `\`\`\`${reason}\`\`\``,
                                        inline: false
                                    },
                                    {
                                        name: '👮 Moderator',
                                        value: interaction.user.tag,
                                        inline: true
                                    },
                                    {
                                        name: '🔢 Total Warnings',
                                        value: `${totalWarnings}`,
                                        inline: true
                                    }
                                )
                                .setFooter({ text: 'Please review the server rules to avoid future warnings.' })
                                .setTimestamp();

                            await member.send({ embeds: [dmEmbed] });
                            successEmbed.addFields({
                                name: '📨 Notification',
                                value: '✅ User has been notified via DM',
                                inline: false
                            });
                        } catch (dmError) {
                            successEmbed.addFields({
                                name: '📨 Notification',
                                value: '⚠️ Could not send DM to user',
                                inline: false
                            });
                        }

                        await buttonInteraction.update({
                            embeds: [successEmbed],
                            components: []
                        });

                    } catch (error) {
                        console.error('Error issuing warning:', error);
                        await buttonInteraction.update({
                            content: '❌ An error occurred while issuing the warning. Please try again.',
                            embeds: [],
                            components: []
                        });
                    }

                } else if (buttonInteraction.customId === 'warn_cancel') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor(0x6b7280) // Gray
                        .setTitle('❌ Warning Cancelled')
                        .setDescription('The warning has been cancelled and was not issued.');

                    await buttonInteraction.update({
                        embeds: [cancelEmbed],
                        components: []
                    });
                }
            });

            collector.on('end', async () => {
                try {
                    // Disable buttons when collector expires
                    const disabledRow = new ActionRowBuilder<ButtonBuilder>()
                        .addComponents(
                            ...confirmRow.components.map(button => 
                                ButtonBuilder.from(button).setDisabled(true)
                            )
                        );
                    await response.edit({ components: [disabledRow] });
                } catch (error) {
                    // Ignore errors when editing expired interactions
                }
            });

        } catch (error) {
            console.error('Warn command error:', error);
            await interaction.reply({
                content: '❌ An error occurred while processing the warning. Please try again.',
                ephemeral: true
            });
        }
    },
};