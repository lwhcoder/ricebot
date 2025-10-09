"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../utils/permissions");
const warning_1 = require("../../utils/warning");
const logger_1 = require("../../utils/logger");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('warn')
        .setDescription('Issue a warning to a member')
        .addUserOption(option => option.setName('user')
        .setDescription('Member to warn')
        .setRequired(true))
        .addStringOption(option => option.setName('reason')
        .setDescription('Reason for the warning')
        .setRequired(true)
        .setMaxLength(500)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({
                    content: '⚠️ This command can only be used in servers!',
                    ephemeral: true
                });
            }
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const targetUser = interaction.options.getUser('user', true);
            const reason = interaction.options.getString('reason', true);
            try {
                const member = yield interaction.guild.members.fetch(targetUser.id);
                if (!member) {
                    return yield interaction.reply({
                        content: '❌ Member not found in this server!',
                        ephemeral: true
                    });
                }
                // Validation checks
                if (targetUser.id === interaction.user.id) {
                    return yield interaction.reply({
                        content: '⚠️ You cannot warn yourself!',
                        ephemeral: true
                    });
                }
                if (targetUser.bot) {
                    return yield interaction.reply({
                        content: '🤖 You cannot warn bots!',
                        ephemeral: true
                    });
                }
                // Check if target has higher or equal role
                const authorMember = interaction.member;
                if (member.roles.highest.position >= authorMember.roles.highest.position &&
                    interaction.guild.ownerId !== interaction.user.id) {
                    return yield interaction.reply({
                        content: '⚠️ You cannot warn members with equal or higher roles!',
                        ephemeral: true
                    });
                }
                // Create confirmation embed
                const confirmEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0xf59e0b) // Amber
                    .setTitle('⚠️ Confirm Warning')
                    .setDescription(`Are you sure you want to warn **${member.displayName}**?`)
                    .addFields({
                    name: '👤 Member',
                    value: `${targetUser} (${targetUser.tag})`,
                    inline: true
                }, {
                    name: '👮 Moderator',
                    value: `${interaction.user} (${interaction.user.tag})`,
                    inline: true
                }, {
                    name: '📝 Reason',
                    value: `\`\`\`${reason}\`\`\``,
                    inline: false
                })
                    .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                    .setFooter({
                    text: 'This warning will be recorded in the database',
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                    .setTimestamp();
                const confirmRow = new discord_js_1.ActionRowBuilder()
                    .addComponents(new discord_js_1.ButtonBuilder()
                    .setCustomId('warn_confirm')
                    .setLabel('✅ Confirm Warning')
                    .setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder()
                    .setCustomId('warn_cancel')
                    .setLabel('❌ Cancel')
                    .setStyle(discord_js_1.ButtonStyle.Secondary));
                const response = yield interaction.reply({
                    embeds: [confirmEmbed],
                    components: [confirmRow],
                    ephemeral: true,
                    fetchReply: true
                });
                // Handle button interactions
                const collector = response.createMessageComponentCollector({
                    time: 60000 // 1 minute 
                });
                collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                    if (buttonInteraction.user.id !== interaction.user.id) {
                        return buttonInteraction.reply({
                            content: '❌ Only the command user can confirm this action!',
                            ephemeral: true
                        });
                    }
                    if (buttonInteraction.customId === 'warn_confirm') {
                        try {
                            // Add warning to database
                            const warning = yield warning_1.warningSystem.addWarning(targetUser.id, interaction.guild.id, interaction.user.id, reason);
                            // Get total warning count
                            const totalWarnings = yield warning_1.warningSystem.getWarningCount(targetUser.id, interaction.guild.id);
                            // Log the moderation action
                            yield logger_1.logger.logModeration('warn', targetUser.id, interaction.guild.id, interaction.user.id, reason);
                            // Create success embed
                            const successEmbed = new discord_js_1.EmbedBuilder()
                                .setColor(0xef4444) // Red
                                .setTitle('⚠️ Warning Issued')
                                .setDescription(`**${member.displayName}** has been warned successfully.`)
                                .addFields({
                                name: '📝 Reason',
                                value: `\`\`\`${reason}\`\`\``,
                                inline: false
                            }, {
                                name: '🔢 Total Warnings',
                                value: `**${totalWarnings}** warning${totalWarnings !== 1 ? 's' : ''}`,
                                inline: true
                            }, {
                                name: '🆔 Warning ID',
                                value: `#${warning.id}`,
                                inline: true
                            }, {
                                name: '⏰ Issued',
                                value: `<t:${Math.floor(Date.now() / 1000)}:f>`,
                                inline: true
                            })
                                .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                                .setFooter({
                                text: `Warned by ${interaction.user.tag}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                                .setTimestamp();
                            // Try to DM the user
                            try {
                                const dmEmbed = new discord_js_1.EmbedBuilder()
                                    .setColor(0xf59e0b)
                                    .setTitle('⚠️ Warning Received')
                                    .setDescription(`You have received a warning in **${interaction.guild.name}**.`)
                                    .addFields({
                                    name: '📝 Reason',
                                    value: `\`\`\`${reason}\`\`\``,
                                    inline: false
                                }, {
                                    name: '👮 Moderator',
                                    value: interaction.user.tag,
                                    inline: true
                                }, {
                                    name: '🔢 Total Warnings',
                                    value: `${totalWarnings}`,
                                    inline: true
                                })
                                    .setFooter({ text: 'Please review the server rules to avoid future warnings.' })
                                    .setTimestamp();
                                yield member.send({ embeds: [dmEmbed] });
                                successEmbed.addFields({
                                    name: '📨 Notification',
                                    value: '✅ User has been notified via DM',
                                    inline: false
                                });
                            }
                            catch (dmError) {
                                successEmbed.addFields({
                                    name: '📨 Notification',
                                    value: '⚠️ Could not send DM to user',
                                    inline: false
                                });
                            }
                            yield buttonInteraction.update({
                                embeds: [successEmbed],
                                components: []
                            });
                        }
                        catch (error) {
                            console.error('Error issuing warning:', error);
                            yield buttonInteraction.update({
                                content: '❌ An error occurred while issuing the warning. Please try again.',
                                embeds: [],
                                components: []
                            });
                        }
                    }
                    else if (buttonInteraction.customId === 'warn_cancel') {
                        const cancelEmbed = new discord_js_1.EmbedBuilder()
                            .setColor(0x6b7280) // Gray
                            .setTitle('❌ Warning Cancelled')
                            .setDescription('The warning has been cancelled and was not issued.');
                        yield buttonInteraction.update({
                            embeds: [cancelEmbed],
                            components: []
                        });
                    }
                }));
                collector.on('end', () => __awaiter(this, void 0, void 0, function* () {
                    try {
                        // Disable buttons when collector expires
                        const disabledRow = new discord_js_1.ActionRowBuilder()
                            .addComponents(...confirmRow.components.map(button => discord_js_1.ButtonBuilder.from(button).setDisabled(true)));
                        yield response.edit({ components: [disabledRow] });
                    }
                    catch (error) {
                        // Ignore errors when editing expired interactions
                    }
                }));
            }
            catch (error) {
                console.error('Warn command error:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while processing the warning. Please try again.',
                    ephemeral: true
                });
            }
        });
    },
};
