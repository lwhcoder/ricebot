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
const reaction_roles_1 = require("../../utils/reaction-roles");
const logger_1 = require("../../utils/logger");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('reactionroles')
        .setDescription('Manage reaction roles (Admin only)')
        .addSubcommand(subcommand => subcommand
        .setName('add')
        .setDescription('Add a reaction role to a message')
        .addStringOption(option => option.setName('message_id')
        .setDescription('The message ID to add reaction role to')
        .setRequired(true))
        .addStringOption(option => option.setName('emoji')
        .setDescription('The emoji to react with (unicode or custom)')
        .setRequired(true))
        .addRoleOption(option => option.setName('role')
        .setDescription('The role to assign when reacted')
        .setRequired(true))
        .addChannelOption(option => option.setName('channel')
        .setDescription('Channel containing the message (current channel if not specified)')
        .setRequired(false)))
        .addSubcommand(subcommand => subcommand
        .setName('remove')
        .setDescription('Remove a reaction role from a message')
        .addStringOption(option => option.setName('message_id')
        .setDescription('The message ID to remove reaction role from')
        .setRequired(true))
        .addStringOption(option => option.setName('emoji')
        .setDescription('The emoji to remove')
        .setRequired(true))
        .addChannelOption(option => option.setName('channel')
        .setDescription('Channel containing the message (current channel if not specified)')
        .setRequired(false)))
        .addSubcommand(subcommand => subcommand
        .setName('list')
        .setDescription('List all reaction roles in the server'))
        .addSubcommand(subcommand => subcommand
        .setName('clear')
        .setDescription('Clear all reaction roles from a message')
        .addStringOption(option => option.setName('message_id')
        .setDescription('The message ID to clear reaction roles from')
        .setRequired(true))
        .addChannelOption(option => option.setName('channel')
        .setDescription('Channel containing the message (current channel if not specified)')
        .setRequired(false)))
        .addSubcommand(subcommand => subcommand
        .setName('cleanup')
        .setDescription('Remove invalid reaction roles (deleted messages/roles)'))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageRoles),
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
            const subcommand = interaction.options.getSubcommand();
            try {
                switch (subcommand) {
                    case 'add':
                        yield this.handleAdd(interaction);
                        break;
                    case 'remove':
                        yield this.handleRemove(interaction);
                        break;
                    case 'list':
                        yield this.handleList(interaction);
                        break;
                    case 'clear':
                        yield this.handleClear(interaction);
                        break;
                    case 'cleanup':
                        yield this.handleCleanup(interaction);
                        break;
                }
            }
            catch (error) {
                console.error('Error in reactionroles command:', error);
                const reply = {
                    content: '❌ An error occurred while processing the reaction role command.',
                    ephemeral: true
                };
                if (interaction.replied || interaction.deferred) {
                    yield interaction.editReply(reply);
                }
                else {
                    yield interaction.reply(reply);
                }
            }
        });
    },
    handleAdd(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const messageId = interaction.options.getString('message_id', true);
            const emojiString = interaction.options.getString('emoji', true);
            const role = interaction.options.getRole('role', true);
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            if (!channel || !channel.isTextBased()) {
                return interaction.reply({
                    content: '❌ Please specify a valid text channel!',
                    ephemeral: true
                });
            }
            try {
                // Fetch the message
                const message = yield channel.messages.fetch(messageId);
                // Parse emoji
                const emojiData = reaction_roles_1.reactionRoleSystem.parseEmojiIdentifier(emojiString);
                const emojiIdentifier = emojiData.id || emojiData.name;
                // Check if reaction role already exists
                const existingRR = yield reaction_roles_1.reactionRoleSystem.getReactionRole(messageId, emojiIdentifier);
                if (existingRR) {
                    return interaction.reply({
                        content: `❌ A reaction role already exists for that emoji on this message!`,
                        ephemeral: true
                    });
                }
                // Add reaction to message
                yield message.react(emojiString);
                // Add to database
                yield reaction_roles_1.reactionRoleSystem.addReactionRole(interaction.guild.id, channel.id, messageId, emojiIdentifier, role.id);
                // Log the action
                yield logger_1.logger.logEvent({
                    eventType: 'reaction_role_add',
                    userId: interaction.user.id,
                    guildId: interaction.guild.id,
                    channelId: channel.id,
                    data: {
                        messageId,
                        emoji: emojiString,
                        roleId: role.id,
                        roleName: role.name
                    }
                });
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x10b981) // Green
                    .setTitle('✅ Reaction Role Added')
                    .setDescription('Successfully created a new reaction role!')
                    .addFields({
                    name: '📨 Message',
                    value: `[Jump to message](${message.url})`,
                    inline: true
                }, {
                    name: '😀 Emoji',
                    value: emojiString,
                    inline: true
                }, {
                    name: '🎭 Role',
                    value: `${role}`,
                    inline: true
                }, {
                    name: '📍 Channel',
                    value: `${channel}`,
                    inline: true
                })
                    .setFooter({
                    text: `Created by ${interaction.user.displayName}`,
                    iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                })
                    .setTimestamp();
                yield interaction.reply({ embeds: [embed] });
            }
            catch (error) {
                if (error.code === 10008) { // Unknown Message
                    return interaction.reply({
                        content: '❌ Message not found! Please check the message ID and channel.',
                        ephemeral: true
                    });
                }
                else if (error.code === 50013) { // Missing Permissions
                    return interaction.reply({
                        content: '❌ I don\'t have permission to add reactions to that message!',
                        ephemeral: true
                    });
                }
                else {
                    throw error;
                }
            }
        });
    },
    handleRemove(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const messageId = interaction.options.getString('message_id', true);
            const emojiString = interaction.options.getString('emoji', true);
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const emojiData = reaction_roles_1.reactionRoleSystem.parseEmojiIdentifier(emojiString);
            const emojiIdentifier = emojiData.id || emojiData.name;
            const removed = yield reaction_roles_1.reactionRoleSystem.removeReactionRole(messageId, emojiIdentifier);
            if (!removed) {
                return interaction.reply({
                    content: '❌ No reaction role found for that emoji on the specified message!',
                    ephemeral: true
                });
            }
            // Try to remove the reaction from the message
            try {
                const message = yield channel.messages.fetch(messageId);
                const reaction = message.reactions.cache.find(r => (r.emoji.id === emojiData.id) || (r.emoji.name === emojiData.name));
                if (reaction) {
                    yield reaction.users.remove(interaction.client.user.id);
                }
            }
            catch (error) {
                // Ignore errors when removing reactions
            }
            // Log the action
            yield logger_1.logger.logEvent({
                eventType: 'reaction_role_remove',
                userId: interaction.user.id,
                guildId: interaction.guild.id,
                channelId: channel.id,
                data: {
                    messageId,
                    emoji: emojiString
                }
            });
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xef4444) // Red
                .setTitle('🗑️ Reaction Role Removed')
                .setDescription('Successfully removed the reaction role!')
                .addFields({
                name: '📨 Message ID',
                value: messageId,
                inline: true
            }, {
                name: '😀 Emoji',
                value: emojiString,
                inline: true
            })
                .setFooter({
                text: `Removed by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
                .setTimestamp();
            yield interaction.reply({ embeds: [embed] });
        });
    },
    handleList(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            yield interaction.deferReply();
            const reactionRoles = yield reaction_roles_1.reactionRoleSystem.getAllReactionRoles(interaction.guild.id);
            if (reactionRoles.length === 0) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x6b7280) // Gray
                    .setTitle('📋 Reaction Roles')
                    .setDescription('No reaction roles have been set up in this server.')
                    .setFooter({
                    text: `Requested by ${interaction.user.displayName}`,
                    iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                })
                    .setTimestamp();
                return interaction.editReply({ embeds: [embed] });
            }
            // Validate reaction roles
            const { valid, invalid } = yield reaction_roles_1.reactionRoleSystem.validateReactionRoles(interaction.guild);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x6366f1) // Indigo
                .setTitle('📋 Reaction Roles')
                .setDescription(`**Total:** ${reactionRoles.length} reaction role${reactionRoles.length !== 1 ? 's' : ''}\n` +
                `**Valid:** ${valid.length} • **Invalid:** ${invalid.length}`)
                .setFooter({
                text: `${interaction.guild.name} • Requested by ${interaction.user.displayName}`,
                iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
            })
                .setTimestamp();
            // Add valid reaction roles
            if (valid.length > 0) {
                const validText = valid.slice(0, 10).map(rr => {
                    const role = interaction.guild.roles.cache.get(rr.roleId);
                    const emoji = reaction_roles_1.reactionRoleSystem.formatEmojiForDisplay(rr.emoji, interaction.guild);
                    return `${emoji} → ${role || '`Deleted Role`'} ([Message](https://discord.com/channels/${rr.guildId}/${rr.channelId}/${rr.messageId}))`;
                }).join('\n');
                embed.addFields({
                    name: '✅ Valid Reaction Roles',
                    value: validText + (valid.length > 10 ? `\n*...and ${valid.length - 10} more*` : ''),
                    inline: false
                });
            }
            // Add invalid reaction roles
            if (invalid.length > 0) {
                const invalidText = invalid.slice(0, 5).map(rr => {
                    const emoji = reaction_roles_1.reactionRoleSystem.formatEmojiForDisplay(rr.emoji, interaction.guild);
                    return `${emoji} → \`${rr.roleId}\` (Message: \`${rr.messageId}\`)`;
                }).join('\n');
                embed.addFields({
                    name: '❌ Invalid Reaction Roles',
                    value: invalidText + (invalid.length > 5 ? `\n*...and ${invalid.length - 5} more*` : ''),
                    inline: false
                });
            }
            // Add cleanup button if there are invalid reaction roles
            const components = [];
            if (invalid.length > 0) {
                const row = new discord_js_1.ActionRowBuilder()
                    .addComponents(new discord_js_1.ButtonBuilder()
                    .setCustomId('cleanup_reaction_roles')
                    .setLabel(`🧹 Cleanup ${invalid.length} Invalid`)
                    .setStyle(discord_js_1.ButtonStyle.Danger));
                components.push(row);
            }
            const response = yield interaction.editReply({
                embeds: [embed],
                components
            });
            // Handle cleanup button
            if (components.length > 0) {
                const collector = response.createMessageComponentCollector({
                    componentType: discord_js_1.ComponentType.Button,
                    time: 60000
                });
                collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                    if (buttonInteraction.user.id !== interaction.user.id) {
                        return buttonInteraction.reply({
                            content: '❌ Only the command user can use this button!',
                            ephemeral: true
                        });
                    }
                    const cleaned = yield reaction_roles_1.reactionRoleSystem.cleanupInvalidReactionRoles(interaction.guild);
                    const cleanupEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x10b981) // Green
                        .setTitle('🧹 Cleanup Complete')
                        .setDescription(`Successfully removed **${cleaned}** invalid reaction roles.`)
                        .setTimestamp();
                    yield buttonInteraction.update({
                        embeds: [cleanupEmbed],
                        components: []
                    });
                }));
                collector.on('end', () => {
                    // Disable button after timeout
                    const disabledRow = new discord_js_1.ActionRowBuilder()
                        .addComponents(discord_js_1.ButtonBuilder.from(components[0].components[0]).setDisabled(true));
                    response.edit({ components: [disabledRow] }).catch(() => { });
                });
            }
        });
    },
    handleClear(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const messageId = interaction.options.getString('message_id', true);
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const reactionRoles = yield reaction_roles_1.reactionRoleSystem.getReactionRoles(messageId);
            if (reactionRoles.length === 0) {
                return interaction.reply({
                    content: '❌ No reaction roles found for that message!',
                    ephemeral: true
                });
            }
            // Confirmation
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xf59e0b) // Amber
                .setTitle('⚠️ Confirm Clear')
                .setDescription(`Are you sure you want to remove **${reactionRoles.length}** reaction role${reactionRoles.length !== 1 ? 's' : ''} from this message?`)
                .addFields({
                name: '📨 Message',
                value: `[Jump to message](https://discord.com/channels/${interaction.guild.id}/${channel.id}/${messageId})`,
                inline: false
            });
            const row = new discord_js_1.ActionRowBuilder()
                .addComponents(new discord_js_1.ButtonBuilder()
                .setCustomId('confirm_clear')
                .setLabel('✅ Confirm')
                .setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder()
                .setCustomId('cancel_clear')
                .setLabel('❌ Cancel')
                .setStyle(discord_js_1.ButtonStyle.Secondary));
            const response = yield interaction.reply({
                embeds: [embed],
                components: [row],
                ephemeral: true,
                fetchReply: true
            });
            const collector = response.createMessageComponentCollector({
                componentType: discord_js_1.ComponentType.Button,
                time: 30000
            });
            collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                if (buttonInteraction.user.id !== interaction.user.id) {
                    return buttonInteraction.reply({
                        content: '❌ Only the command user can confirm this action!',
                        ephemeral: true
                    });
                }
                if (buttonInteraction.customId === 'confirm_clear') {
                    const cleared = yield reaction_roles_1.reactionRoleSystem.clearReactionRolesForMessage(messageId);
                    // Try to remove reactions from message
                    try {
                        const message = yield channel.messages.fetch(messageId);
                        for (const rr of reactionRoles) {
                            const reaction = message.reactions.cache.find(r => (r.emoji.id === rr.emoji) || (r.emoji.name === rr.emoji));
                            if (reaction) {
                                yield reaction.users.remove(interaction.client.user.id);
                            }
                        }
                    }
                    catch (error) {
                        // Ignore errors when removing reactions
                    }
                    // Log the action
                    yield logger_1.logger.logEvent({
                        eventType: 'reaction_role_clear',
                        userId: interaction.user.id,
                        guildId: interaction.guild.id,
                        channelId: channel.id,
                        data: {
                            messageId,
                            clearedCount: cleared
                        }
                    });
                    const successEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x10b981) // Green
                        .setTitle('🧹 Reaction Roles Cleared')
                        .setDescription(`Successfully removed **${cleared}** reaction role${cleared !== 1 ? 's' : ''} from the message.`)
                        .setTimestamp();
                    yield buttonInteraction.update({
                        embeds: [successEmbed],
                        components: []
                    });
                }
                else {
                    const cancelEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x6b7280) // Gray
                        .setTitle('❌ Cancelled')
                        .setDescription('Reaction role clear operation was cancelled.');
                    yield buttonInteraction.update({
                        embeds: [cancelEmbed],
                        components: []
                    });
                }
            }));
            collector.on('end', () => {
                const disabledRow = new discord_js_1.ActionRowBuilder()
                    .addComponents(...row.components.map(button => discord_js_1.ButtonBuilder.from(button).setDisabled(true)));
                response.edit({ components: [disabledRow] }).catch(() => { });
            });
        });
    },
    handleCleanup(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            yield interaction.deferReply();
            const cleaned = yield reaction_roles_1.reactionRoleSystem.cleanupInvalidReactionRoles(interaction.guild);
            // Log the action
            yield logger_1.logger.logEvent({
                eventType: 'reaction_role_cleanup',
                userId: interaction.user.id,
                guildId: interaction.guild.id,
                data: {
                    cleanedCount: cleaned
                }
            });
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x10b981) // Green
                .setTitle('🧹 Cleanup Complete')
                .setDescription(cleaned > 0
                ? `Successfully removed **${cleaned}** invalid reaction role${cleaned !== 1 ? 's' : ''}.`
                : 'No invalid reaction roles found to clean up.')
                .setFooter({
                text: `Cleanup by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
                .setTimestamp();
            yield interaction.editReply({ embeds: [embed] });
        });
    }
};
