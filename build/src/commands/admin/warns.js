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
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('warnings')
        .setDescription('View warnings for a member')
        .addUserOption(option => option.setName('user')
        .setDescription('Member to view warnings for')
        .setRequired(true))
        .addBooleanOption(option => option.setName('include_inactive')
        .setDescription('Include removed/inactive warnings')
        .setRequired(false)),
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
            const includeInactive = interaction.options.getBoolean('include_inactive') || false;
            try {
                const member = yield interaction.guild.members.fetch(targetUser.id).catch(() => null);
                // Get warnings
                const warnings = yield warning_1.warningSystem.getWarnings(targetUser.id, interaction.guild.id, !includeInactive);
                const activeWarnings = yield warning_1.warningSystem.getWarningCount(targetUser.id, interaction.guild.id, true);
                if (warnings.length === 0) {
                    const noWarningsEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x10b981) // Green
                        .setTitle('✅ No Warnings')
                        .setDescription(`**${targetUser.tag}** has no ${includeInactive ? '' : 'active '}warnings.`)
                        .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                        .setFooter({
                        text: `Requested by ${interaction.user.tag}`,
                        iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                    })
                        .setTimestamp();
                    return interaction.reply({ embeds: [noWarningsEmbed] });
                }
                // Pagination
                const itemsPerPage = 5;
                const totalPages = Math.ceil(warnings.length / itemsPerPage);
                let currentPage = 1;
                const createWarningsEmbed = (page) => {
                    const startIndex = (page - 1) * itemsPerPage;
                    const pageWarnings = warnings.slice(startIndex, startIndex + itemsPerPage);
                    const embed = new discord_js_1.EmbedBuilder()
                        .setColor(activeWarnings > 0 ? 0xef4444 : 0x6b7280) // Red if active warnings, gray if all inactive
                        .setTitle(`⚠️ Warnings for ${targetUser.tag}`)
                        .setDescription(`**Active Warnings:** ${activeWarnings}\n` +
                        `**Total ${includeInactive ? '' : 'Active '}Warnings:** ${warnings.length}\n` +
                        `**Page:** ${page} of ${totalPages}`)
                        .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                        .setFooter({
                        text: `Requested by ${interaction.user.tag}`,
                        iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                    })
                        .setTimestamp();
                    // Add member status
                    if (member) {
                        embed.addFields({
                            name: '👤 Member Status',
                            value: `Currently in server: ✅`,
                            inline: true
                        });
                    }
                    else {
                        embed.addFields({
                            name: '👤 Member Status',
                            value: `No longer in server: ❌`,
                            inline: true
                        });
                    }
                    // Add warnings
                    pageWarnings.forEach((warning, index) => {
                        const warningNumber = startIndex + index + 1;
                        const moderator = interaction.guild.members.cache.get(warning.moderatorId);
                        const status = warning.active ? '🔴 Active' : '⚪ Removed';
                        embed.addFields({
                            name: `${status} Warning #${warningNumber} (ID: ${warning.id})`,
                            value: `**Reason:** ${warning.reason}\n` +
                                `**Moderator:** ${moderator ? moderator.displayName : warning.moderatorId}\n` +
                                `**Date:** <t:${Math.floor(new Date(warning.createdAt).getTime() / 1000)}:f>`,
                            inline: false
                        });
                    });
                    return embed;
                };
                const embed = createWarningsEmbed(currentPage);
                // Create navigation buttons if needed
                const components = [];
                if (totalPages > 1) {
                    const row = new discord_js_1.ActionRowBuilder()
                        .addComponents(new discord_js_1.ButtonBuilder()
                        .setCustomId('prev_page')
                        .setLabel('← Previous')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(currentPage <= 1), new discord_js_1.ButtonBuilder()
                        .setCustomId('next_page')
                        .setLabel('Next →')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(currentPage >= totalPages));
                    components.push(row);
                }
                // Add action buttons for active warnings
                if (activeWarnings > 0) {
                    const actionRow = new discord_js_1.ActionRowBuilder()
                        .addComponents(new discord_js_1.ButtonBuilder()
                        .setCustomId('clear_warnings')
                        .setLabel('🗑️ Clear All Warnings')
                        .setStyle(discord_js_1.ButtonStyle.Danger));
                    components.push(actionRow);
                }
                const response = yield interaction.reply({
                    embeds: [embed],
                    components,
                    fetchReply: true
                });
                // Handle button interactions
                if (components.length > 0) {
                    const collector = response.createMessageComponentCollector({
                        componentType: discord_js_1.ComponentType.Button,
                        time: 300000 // 5 minutes
                    });
                    collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                        if (buttonInteraction.user.id !== interaction.user.id) {
                            return buttonInteraction.reply({
                                content: '❌ Only the command user can interact with these buttons!',
                                ephemeral: true
                            });
                        }
                        switch (buttonInteraction.customId) {
                            case 'prev_page':
                                if (currentPage > 1) {
                                    currentPage--;
                                    const newEmbed = createWarningsEmbed(currentPage);
                                    const newRow = new discord_js_1.ActionRowBuilder()
                                        .addComponents(new discord_js_1.ButtonBuilder()
                                        .setCustomId('prev_page')
                                        .setLabel('← Previous')
                                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                                        .setDisabled(currentPage <= 1), new discord_js_1.ButtonBuilder()
                                        .setCustomId('next_page')
                                        .setLabel('Next →')
                                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                                        .setDisabled(currentPage >= totalPages));
                                    const newComponents = [newRow];
                                    if (components.length > 1)
                                        newComponents.push(components[1]);
                                    yield buttonInteraction.update({
                                        embeds: [newEmbed],
                                        components: newComponents
                                    });
                                }
                                break;
                            case 'next_page':
                                if (currentPage < totalPages) {
                                    currentPage++;
                                    const newEmbed = createWarningsEmbed(currentPage);
                                    const newRow = new discord_js_1.ActionRowBuilder()
                                        .addComponents(new discord_js_1.ButtonBuilder()
                                        .setCustomId('prev_page')
                                        .setLabel('← Previous')
                                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                                        .setDisabled(currentPage <= 1), new discord_js_1.ButtonBuilder()
                                        .setCustomId('next_page')
                                        .setLabel('Next →')
                                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                                        .setDisabled(currentPage >= totalPages));
                                    const newComponents = [newRow];
                                    if (components.length > 1)
                                        newComponents.push(components[1]);
                                    yield buttonInteraction.update({
                                        embeds: [newEmbed],
                                        components: newComponents
                                    });
                                }
                                break;
                            case 'clear_warnings':
                                try {
                                    const clearedCount = yield warning_1.warningSystem.clearWarnings(targetUser.id, interaction.guild.id);
                                    const clearEmbed = new discord_js_1.EmbedBuilder()
                                        .setColor(0x10b981) // Green
                                        .setTitle('✅ Warnings Cleared')
                                        .setDescription(`Successfully cleared **${clearedCount}** warning${clearedCount !== 1 ? 's' : ''} for **${targetUser.tag}**.`)
                                        .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
                                        .setFooter({
                                        text: `Cleared by ${interaction.user.tag}`,
                                        iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                                    })
                                        .setTimestamp();
                                    yield buttonInteraction.update({
                                        embeds: [clearEmbed],
                                        components: []
                                    });
                                }
                                catch (error) {
                                    console.error('Error clearing warnings:', error);
                                    yield buttonInteraction.reply({
                                        content: '❌ An error occurred while clearing warnings.',
                                        ephemeral: true
                                    });
                                }
                                break;
                        }
                    }));
                    collector.on('end', () => __awaiter(this, void 0, void 0, function* () {
                        try {
                            // Disable all buttons when collector expires
                            const disabledComponents = components.map(row => new discord_js_1.ActionRowBuilder()
                                .addComponents(...row.components.map((button) => discord_js_1.ButtonBuilder.from(button).setDisabled(true))));
                            yield response.edit({ components: disabledComponents });
                        }
                        catch (error) {
                            // Ignore errors when editing expired interactions
                        }
                    }));
                }
            }
            catch (error) {
                console.error('Warnings command error:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while fetching warnings. Please try again.',
                    ephemeral: true
                });
            }
        });
    },
};
