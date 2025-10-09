import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, TextChannel, Message } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';
import { reactionRoleSystem } from '../../utils/reaction-roles';
import { logger } from '../../utils/logger';

export default {
    data: new SlashCommandBuilder()
        .setName('reactionroles')
        .setDescription('Manage reaction roles (Admin only)')
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Add a reaction role to a message')
                .addStringOption(option =>
                    option.setName('message_id')
                        .setDescription('The message ID to add reaction role to')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('emoji')
                        .setDescription('The emoji to react with (unicode or custom)')
                        .setRequired(true)
                )
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('The role to assign when reacted')
                        .setRequired(true)
                )
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel containing the message (current channel if not specified)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a reaction role from a message')
                .addStringOption(option =>
                    option.setName('message_id')
                        .setDescription('The message ID to remove reaction role from')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('emoji')
                        .setDescription('The emoji to remove')
                        .setRequired(true)
                )
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel containing the message (current channel if not specified)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all reaction roles in the server')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('clear')
                .setDescription('Clear all reaction roles from a message')
                .addStringOption(option =>
                    option.setName('message_id')
                        .setDescription('The message ID to clear reaction roles from')
                        .setRequired(true)
                )
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel containing the message (current channel if not specified)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cleanup')
                .setDescription('Remove invalid reaction roles (deleted messages/roles)')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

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

        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'add':
                    await this.handleAdd(interaction);
                    break;
                case 'remove':
                    await this.handleRemove(interaction);
                    break;
                case 'list':
                    await this.handleList(interaction);
                    break;
                case 'clear':
                    await this.handleClear(interaction);
                    break;
                case 'cleanup':
                    await this.handleCleanup(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error in reactionroles command:', error);
            const reply = {
                content: '❌ An error occurred while processing the reaction role command.',
                ephemeral: true
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply(reply);
            } else {
                await interaction.reply(reply);
            }
        }
    },

    async handleAdd(interaction: ChatInputCommandInteraction) {
        const messageId = interaction.options.getString('message_id', true);
        const emojiString = interaction.options.getString('emoji', true);
        const role = interaction.options.getRole('role', true);
        const channel = interaction.options.getChannel('channel') as TextChannel || interaction.channel as TextChannel;

        if (!channel || !channel.isTextBased()) {
            return interaction.reply({
                content: '❌ Please specify a valid text channel!',
                ephemeral: true
            });
        }

        try {
            // Fetch the message
            const message = await channel.messages.fetch(messageId);
            
            // Parse emoji
            const emojiData = reactionRoleSystem.parseEmojiIdentifier(emojiString);
            const emojiIdentifier = emojiData.id || emojiData.name;

            // Check if reaction role already exists
            const existingRR = await reactionRoleSystem.getReactionRole(messageId, emojiIdentifier);
            if (existingRR) {
                return interaction.reply({
                    content: `❌ A reaction role already exists for that emoji on this message!`,
                    ephemeral: true
                });
            }

            // Add reaction to message
            await message.react(emojiString);

            // Add to database
            await reactionRoleSystem.addReactionRole(
                interaction.guild!.id,
                channel.id,
                messageId,
                emojiIdentifier,
                role.id
            );

            // Log the action
            await logger.logEvent({
                eventType: 'reaction_role_add',
                userId: interaction.user.id,
                guildId: interaction.guild!.id,
                channelId: channel.id,
                data: {
                    messageId,
                    emoji: emojiString,
                    roleId: role.id,
                    roleName: role.name
                }
            });

            const embed = new EmbedBuilder()
                .setColor(0x10b981) // Green
                .setTitle('✅ Reaction Role Added')
                .setDescription('Successfully created a new reaction role!')
                .addFields(
                    {
                        name: '📨 Message',
                        value: `[Jump to message](${message.url})`,
                        inline: true
                    },
                    {
                        name: '😀 Emoji',
                        value: emojiString,
                        inline: true
                    },
                    {
                        name: '🎭 Role',
                        value: `${role}`,
                        inline: true
                    },
                    {
                        name: '📍 Channel',
                        value: `${channel}`,
                        inline: true
                    }
                )
                .setFooter({
                    text: `Created by ${interaction.user.displayName}`,
                    iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

        } catch (error: any) {
            if (error.code === 10008) { // Unknown Message
                return interaction.reply({
                    content: '❌ Message not found! Please check the message ID and channel.',
                    ephemeral: true
                });
            } else if (error.code === 50013) { // Missing Permissions
                return interaction.reply({
                    content: '❌ I don\'t have permission to add reactions to that message!',
                    ephemeral: true
                });
            } else {
                throw error;
            }
        }
    },

    async handleRemove(interaction: ChatInputCommandInteraction) {
        const messageId = interaction.options.getString('message_id', true);
        const emojiString = interaction.options.getString('emoji', true);
        const channel = interaction.options.getChannel('channel') as TextChannel || interaction.channel as TextChannel;

        const emojiData = reactionRoleSystem.parseEmojiIdentifier(emojiString);
        const emojiIdentifier = emojiData.id || emojiData.name;

        const removed = await reactionRoleSystem.removeReactionRole(messageId, emojiIdentifier);

        if (!removed) {
            return interaction.reply({
                content: '❌ No reaction role found for that emoji on the specified message!',
                ephemeral: true
            });
        }

        // Try to remove the reaction from the message
        try {
            const message = await channel.messages.fetch(messageId);
            const reaction = message.reactions.cache.find(r => 
                (r.emoji.id === emojiData.id) || (r.emoji.name === emojiData.name)
            );
            
            if (reaction) {
                await reaction.users.remove(interaction.client.user!.id);
            }
        } catch (error) {
            // Ignore errors when removing reactions
        }

        // Log the action
        await logger.logEvent({
            eventType: 'reaction_role_remove',
            userId: interaction.user.id,
            guildId: interaction.guild!.id,
            channelId: channel.id,
            data: {
                messageId,
                emoji: emojiString
            }
        });

        const embed = new EmbedBuilder()
            .setColor(0xef4444) // Red
            .setTitle('🗑️ Reaction Role Removed')
            .setDescription('Successfully removed the reaction role!')
            .addFields(
                {
                    name: '📨 Message ID',
                    value: messageId,
                    inline: true
                },
                {
                    name: '😀 Emoji',
                    value: emojiString,
                    inline: true
                }
            )
            .setFooter({
                text: `Removed by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async handleList(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        const reactionRoles = await reactionRoleSystem.getAllReactionRoles(interaction.guild!.id);

        if (reactionRoles.length === 0) {
            const embed = new EmbedBuilder()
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
        const { valid, invalid } = await reactionRoleSystem.validateReactionRoles(interaction.guild!);

        const embed = new EmbedBuilder()
            .setColor(0x6366f1) // Indigo
            .setTitle('📋 Reaction Roles')
            .setDescription(
                `**Total:** ${reactionRoles.length} reaction role${reactionRoles.length !== 1 ? 's' : ''}\n` +
                `**Valid:** ${valid.length} • **Invalid:** ${invalid.length}`
            )
            .setFooter({
                text: `${interaction.guild!.name} • Requested by ${interaction.user.displayName}`,
                iconURL: interaction.guild!.iconURL({ extension: 'png' }) || undefined
            })
            .setTimestamp();

        // Add valid reaction roles
        if (valid.length > 0) {
            const validText = valid.slice(0, 10).map(rr => {
                const role = interaction.guild!.roles.cache.get(rr.roleId);
                const emoji = reactionRoleSystem.formatEmojiForDisplay(rr.emoji, interaction.guild!);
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
                const emoji = reactionRoleSystem.formatEmojiForDisplay(rr.emoji, interaction.guild!);
                return `${emoji} → \`${rr.roleId}\` (Message: \`${rr.messageId}\`)`;
            }).join('\n');

            embed.addFields({
                name: '❌ Invalid Reaction Roles',
                value: invalidText + (invalid.length > 5 ? `\n*...and ${invalid.length - 5} more*` : ''),
                inline: false
            });
        }

        // Add cleanup button if there are invalid reaction roles
        const components: ActionRowBuilder<ButtonBuilder>[] = [];
        if (invalid.length > 0) {
            const row = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('cleanup_reaction_roles')
                        .setLabel(`🧹 Cleanup ${invalid.length} Invalid`)
                        .setStyle(ButtonStyle.Danger)
                );
            components.push(row);
        }

        const response = await interaction.editReply({ 
            embeds: [embed], 
            components 
        });

        // Handle cleanup button
        if (components.length > 0) {
            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 60000
            });

            collector.on('collect', async (buttonInteraction) => {
                if (buttonInteraction.user.id !== interaction.user.id) {
                    return buttonInteraction.reply({
                        content: '❌ Only the command user can use this button!',
                        ephemeral: true
                    });
                }

                const cleaned = await reactionRoleSystem.cleanupInvalidReactionRoles(interaction.guild!);
                
                const cleanupEmbed = new EmbedBuilder()
                    .setColor(0x10b981) // Green
                    .setTitle('🧹 Cleanup Complete')
                    .setDescription(`Successfully removed **${cleaned}** invalid reaction roles.`)
                    .setTimestamp();

                await buttonInteraction.update({
                    embeds: [cleanupEmbed],
                    components: []
                });
            });

            collector.on('end', () => {
                // Disable button after timeout
                const disabledRow = new ActionRowBuilder<ButtonBuilder>()
                    .addComponents(
                        ButtonBuilder.from(components[0].components[0] as ButtonBuilder).setDisabled(true)
                    );
                response.edit({ components: [disabledRow] }).catch(() => {});
            });
        }
    },

    async handleClear(interaction: ChatInputCommandInteraction) {
        const messageId = interaction.options.getString('message_id', true);
        const channel = interaction.options.getChannel('channel') as TextChannel || interaction.channel as TextChannel;

        const reactionRoles = await reactionRoleSystem.getReactionRoles(messageId);

        if (reactionRoles.length === 0) {
            return interaction.reply({
                content: '❌ No reaction roles found for that message!',
                ephemeral: true
            });
        }

        // Confirmation
        const embed = new EmbedBuilder()
            .setColor(0xf59e0b) // Amber
            .setTitle('⚠️ Confirm Clear')
            .setDescription(
                `Are you sure you want to remove **${reactionRoles.length}** reaction role${reactionRoles.length !== 1 ? 's' : ''} from this message?`
            )
            .addFields({
                name: '📨 Message',
                value: `[Jump to message](https://discord.com/channels/${interaction.guild!.id}/${channel.id}/${messageId})`,
                inline: false
            });

        const row = new ActionRowBuilder<ButtonBuilder>()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('confirm_clear')
                    .setLabel('✅ Confirm')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId('cancel_clear')
                    .setLabel('❌ Cancel')
                    .setStyle(ButtonStyle.Secondary)
            );

        const response = await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true,
            fetchReply: true
        });

        const collector = response.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 30000
        });

        collector.on('collect', async (buttonInteraction) => {
            if (buttonInteraction.user.id !== interaction.user.id) {
                return buttonInteraction.reply({
                    content: '❌ Only the command user can confirm this action!',
                    ephemeral: true
                });
            }

            if (buttonInteraction.customId === 'confirm_clear') {
                const cleared = await reactionRoleSystem.clearReactionRolesForMessage(messageId);

                // Try to remove reactions from message
                try {
                    const message = await channel.messages.fetch(messageId);
                    for (const rr of reactionRoles) {
                        const reaction = message.reactions.cache.find(r => 
                            (r.emoji.id === rr.emoji) || (r.emoji.name === rr.emoji)
                        );
                        if (reaction) {
                            await reaction.users.remove(interaction.client.user!.id);
                        }
                    }
                } catch (error) {
                    // Ignore errors when removing reactions
                }

                // Log the action
                await logger.logEvent({
                    eventType: 'reaction_role_clear',
                    userId: interaction.user.id,
                    guildId: interaction.guild!.id,
                    channelId: channel.id,
                    data: {
                        messageId,
                        clearedCount: cleared
                    }
                });

                const successEmbed = new EmbedBuilder()
                    .setColor(0x10b981) // Green
                    .setTitle('🧹 Reaction Roles Cleared')
                    .setDescription(`Successfully removed **${cleared}** reaction role${cleared !== 1 ? 's' : ''} from the message.`)
                    .setTimestamp();

                await buttonInteraction.update({
                    embeds: [successEmbed],
                    components: []
                });
            } else {
                const cancelEmbed = new EmbedBuilder()
                    .setColor(0x6b7280) // Gray
                    .setTitle('❌ Cancelled')
                    .setDescription('Reaction role clear operation was cancelled.');

                await buttonInteraction.update({
                    embeds: [cancelEmbed],
                    components: []
                });
            }
        });

        collector.on('end', () => {
            const disabledRow = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    ...row.components.map(button => 
                        ButtonBuilder.from(button).setDisabled(true)
                    )
                );
            response.edit({ components: [disabledRow] }).catch(() => {});
        });
    },

    async handleCleanup(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        const cleaned = await reactionRoleSystem.cleanupInvalidReactionRoles(interaction.guild!);

        // Log the action
        await logger.logEvent({
            eventType: 'reaction_role_cleanup',
            userId: interaction.user.id,
            guildId: interaction.guild!.id,
            data: {
                cleanedCount: cleaned
            }
        });

        const embed = new EmbedBuilder()
            .setColor(0x10b981) // Green
            .setTitle('🧹 Cleanup Complete')
            .setDescription(
                cleaned > 0 
                    ? `Successfully removed **${cleaned}** invalid reaction role${cleaned !== 1 ? 's' : ''}.`
                    : 'No invalid reaction roles found to clean up.'
            )
            .setFooter({
                text: `Cleanup by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    }
};