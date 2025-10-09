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
const leveling_new_1 = require("../../utils/leveling-new");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('levelconfig')
        .setDescription('Configure the leveling system (Admin only)')
        .addSubcommand(subcommand => subcommand
        .setName('toggle')
        .setDescription('Enable or disable the leveling system')
        .addBooleanOption(option => option.setName('enabled')
        .setDescription('Enable or disable leveling')
        .setRequired(true)))
        .addSubcommand(subcommand => subcommand
        .setName('xp')
        .setDescription('Configure XP gain per message')
        .addIntegerOption(option => option.setName('min')
        .setDescription('Minimum XP per message')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100))
        .addIntegerOption(option => option.setName('max')
        .setDescription('Maximum XP per message')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)))
        .addSubcommand(subcommand => subcommand
        .setName('cooldown')
        .setDescription('Set the cooldown between XP gains (in seconds)')
        .addIntegerOption(option => option.setName('seconds')
        .setDescription('Cooldown in seconds')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(300)))
        .addSubcommand(subcommand => subcommand
        .setName('role')
        .setDescription('Set a role for a specific level')
        .addIntegerOption(option => option.setName('level')
        .setDescription('The level')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100))
        .addRoleOption(option => option.setName('role')
        .setDescription('The role to assign (leave empty to remove)')
        .setRequired(false)))
        .addSubcommand(subcommand => subcommand
        .setName('channel')
        .setDescription('Set the channel for level announcements')
        .addChannelOption(option => option.setName('channel')
        .setDescription('The channel for announcements (leave empty to disable)')
        .setRequired(false)))
        .addSubcommand(subcommand => subcommand
        .setName('dm')
        .setDescription('Toggle DM notifications for level ups')
        .addBooleanOption(option => option.setName('enabled')
        .setDescription('Enable DM notifications')
        .setRequired(true)))
        .addSubcommand(subcommand => subcommand
        .setName('view')
        .setDescription('View current leveling configuration'))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({
                    content: '⚠️ This command can only be used in servers!',
                    ephemeral: true
                });
            }
            try {
                const subcommand = interaction.options.getSubcommand();
                switch (subcommand) {
                    case 'toggle': {
                        const enabled = interaction.options.getBoolean('enabled', true);
                        yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, { enabled });
                        const embed = new discord_js_1.EmbedBuilder()
                            .setColor(enabled ? 0x10b981 : 0xef4444) // Green or red
                            .setTitle('⚙️ Leveling System Updated')
                            .setDescription(`Leveling system has been **${enabled ? 'enabled' : 'disabled'}**.`)
                            .addFields({
                            name: '🔄 Status',
                            value: enabled ? '✅ Active' : '❌ Disabled',
                            inline: true
                        })
                            .setFooter({
                            text: `Updated by ${interaction.user.displayName}`,
                            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                        })
                            .setTimestamp();
                        yield interaction.reply({ embeds: [embed] });
                        break;
                    }
                    case 'xp': {
                        const min = interaction.options.getInteger('min', true);
                        const max = interaction.options.getInteger('max', true);
                        if (min > max) {
                            return interaction.reply({
                                content: '❌ Minimum XP cannot be greater than maximum XP!',
                                ephemeral: true
                            });
                        }
                        yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, {
                            xpMin: min,
                            xpMax: max
                        });
                        const embed = new discord_js_1.EmbedBuilder()
                            .setColor(0x6366f1) // Indigo
                            .setTitle('⚙️ XP Configuration Updated')
                            .setDescription('XP gain per message has been updated.')
                            .addFields({
                            name: '📊 XP Range',
                            value: `**${min}** - **${max}** XP per message`,
                            inline: true
                        }, {
                            name: '📈 Average',
                            value: `**${Math.floor((min + max) / 2)}** XP`,
                            inline: true
                        })
                            .setFooter({
                            text: `Updated by ${interaction.user.displayName}`,
                            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                        })
                            .setTimestamp();
                        yield interaction.reply({ embeds: [embed] });
                        break;
                    }
                    case 'cooldown': {
                        const seconds = interaction.options.getInteger('seconds', true);
                        yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, {
                            cooldown: seconds * 1000
                        });
                        const embed = new discord_js_1.EmbedBuilder()
                            .setColor(0x8b5cf6) // Purple
                            .setTitle('⚙️ Cooldown Updated')
                            .setDescription('XP gain cooldown has been updated.')
                            .addFields({
                            name: '⏱️ Cooldown Period',
                            value: `**${seconds}** second${seconds !== 1 ? 's' : ''}`,
                            inline: true
                        })
                            .setFooter({
                            text: `Updated by ${interaction.user.displayName}`,
                            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                        })
                            .setTimestamp();
                        yield interaction.reply({ embeds: [embed] });
                        break;
                    }
                    case 'role': {
                        const level = interaction.options.getInteger('level', true);
                        const role = interaction.options.getRole('role');
                        if (role) {
                            yield leveling_new_1.levelingSystem.setLevelRole(interaction.guild.id, level, role.id);
                            const embed = new discord_js_1.EmbedBuilder()
                                .setColor(0x10b981) // Green
                                .setTitle('⚙️ Level Role Updated')
                                .setDescription(`Level **${level}** role has been configured.`)
                                .addFields({
                                name: '🏆 Level',
                                value: `**${level}**`,
                                inline: true
                            }, {
                                name: '🎭 Role',
                                value: `${role}`,
                                inline: true
                            })
                                .setFooter({
                                text: `Updated by ${interaction.user.displayName}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                                .setTimestamp();
                            yield interaction.reply({ embeds: [embed] });
                        }
                        else {
                            yield leveling_new_1.levelingSystem.removeLevelRole(interaction.guild.id, level);
                            const embed = new discord_js_1.EmbedBuilder()
                                .setColor(0xef4444) // Red
                                .setTitle('⚙️ Level Role Removed')
                                .setDescription(`Level **${level}** role has been removed.`)
                                .setFooter({
                                text: `Updated by ${interaction.user.displayName}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                                .setTimestamp();
                            yield interaction.reply({ embeds: [embed] });
                        }
                        break;
                    }
                    case 'channel': {
                        const channel = interaction.options.getChannel('channel');
                        if (channel) {
                            yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, {
                                announcementChannelId: channel.id
                            });
                            const embed = new discord_js_1.EmbedBuilder()
                                .setColor(0x10b981) // Green
                                .setTitle('⚙️ Announcement Channel Updated')
                                .setDescription('Level announcements channel has been configured.')
                                .addFields({
                                name: '📢 Channel',
                                value: `<#${channel.id}>`,
                                inline: true
                            })
                                .setFooter({
                                text: `Updated by ${interaction.user.displayName}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                                .setTimestamp();
                            yield interaction.reply({ embeds: [embed] });
                        }
                        else {
                            yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, {
                                announcementChannelId: null
                            });
                            const embed = new discord_js_1.EmbedBuilder()
                                .setColor(0xef4444) // Red
                                .setTitle('⚙️ Announcement Channel Disabled')
                                .setDescription('Level announcements have been disabled.')
                                .setFooter({
                                text: `Updated by ${interaction.user.displayName}`,
                                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                            })
                                .setTimestamp();
                            yield interaction.reply({ embeds: [embed] });
                        }
                        break;
                    }
                    case 'dm': {
                        const enabled = interaction.options.getBoolean('enabled', true);
                        yield leveling_new_1.levelingSystem.updateConfig(interaction.guild.id, {
                            announceInDM: enabled
                        });
                        const embed = new discord_js_1.EmbedBuilder()
                            .setColor(enabled ? 0x10b981 : 0xef4444)
                            .setTitle('⚙️ DM Notifications Updated')
                            .setDescription(`DM notifications for level ups have been **${enabled ? 'enabled' : 'disabled'}**.`)
                            .addFields({
                            name: '📨 DM Status',
                            value: enabled ? '✅ Enabled' : '❌ Disabled',
                            inline: true
                        })
                            .setFooter({
                            text: `Updated by ${interaction.user.displayName}`,
                            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                        })
                            .setTimestamp();
                        yield interaction.reply({ embeds: [embed] });
                        break;
                    }
                    case 'view': {
                        const config = yield leveling_new_1.levelingSystem.getConfig(interaction.guild.id);
                        const levelRoles = yield leveling_new_1.levelingSystem.getLevelRoles(interaction.guild.id);
                        const levelRolesText = levelRoles
                            .sort((a, b) => a.level - b.level)
                            .map(lr => `Level ${lr.level}: <@&${lr.roleId}>`)
                            .join('\n') || 'None configured';
                        const embed = new discord_js_1.EmbedBuilder()
                            .setColor(0x6366f1)
                            .setTitle('⚙️ Current Leveling Configuration')
                            .setDescription(`Configuration for **${interaction.guild.name}**`)
                            .addFields({
                            name: '🔄 System Status',
                            value: config.enabled ? '✅ Enabled' : '❌ Disabled',
                            inline: true
                        }, {
                            name: '✨ XP per Message',
                            value: `${config.xpMin}-${config.xpMax} XP`,
                            inline: true
                        }, {
                            name: '⏱️ Cooldown',
                            value: `${config.cooldown / 1000}s`,
                            inline: true
                        }, {
                            name: '📢 Announcement Channel',
                            value: config.announcementChannelId ? `<#${config.announcementChannelId}>` : 'Not set',
                            inline: true
                        }, {
                            name: '📨 DM Notifications',
                            value: config.announceInDM ? '✅ Enabled' : '❌ Disabled',
                            inline: true
                        }, {
                            name: '📊 Statistics',
                            value: `**${levelRoles.length}** role${levelRoles.length !== 1 ? 's' : ''} configured`,
                            inline: true
                        }, {
                            name: '🎭 Level Roles',
                            value: levelRolesText,
                            inline: false
                        })
                            .setThumbnail(interaction.guild.iconURL({ extension: 'png' }))
                            .setFooter({
                            text: `Requested by ${interaction.user.displayName}`,
                            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                        })
                            .setTimestamp();
                        yield interaction.reply({ embeds: [embed] });
                        break;
                    }
                }
            }
            catch (error) {
                console.error('Levelconfig command error:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while updating the configuration. Please try again.',
                    ephemeral: true
                });
            }
        });
    }
};
