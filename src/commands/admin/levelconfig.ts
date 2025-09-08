import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { levelingSystem } from '../../utils/leveling';

export default {
    data: new SlashCommandBuilder()
        .setName('levelconfig')
        .setDescription('Configure the leveling system (Admin only)')
        .addSubcommand(subcommand =>
            subcommand
                .setName('toggle')
                .setDescription('Enable or disable the leveling system')
                .addBooleanOption(option =>
                    option.setName('enabled')
                        .setDescription('Enable or disable leveling')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('xp')
                .setDescription('Configure XP gain per message')
                .addIntegerOption(option =>
                    option.setName('min')
                        .setDescription('Minimum XP per message')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(100)
                )
                .addIntegerOption(option =>
                    option.setName('max')
                        .setDescription('Maximum XP per message')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(100)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cooldown')
                .setDescription('Set the cooldown between XP gains (in seconds)')
                .addIntegerOption(option =>
                    option.setName('seconds')
                        .setDescription('Cooldown in seconds')
                        .setRequired(true)
                        .setMinValue(0)
                        .setMaxValue(300)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('role')
                .setDescription('Set a role for a specific level')
                .addIntegerOption(option =>
                    option.setName('level')
                        .setDescription('The level')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(100)
                )
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('The role to assign (leave empty to remove)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('channel')
                .setDescription('Set the channel for level announcements')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('The channel for announcements (leave empty to disable)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View current leveling configuration')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ content: 'This command can only be used in a server!', ephemeral: true });
        }

        const subcommand = interaction.options.getSubcommand();
        const config = levelingSystem.getConfig();

        switch (subcommand) {
            case 'toggle': {
                const enabled = interaction.options.getBoolean('enabled', true);
                config.enabled = enabled;
                levelingSystem.saveConfig(config);
                
                const embed = new EmbedBuilder()
                    .setColor(enabled ? 0x00ff00 : 0xff0000)
                    .setTitle('⚙️ Leveling System Updated')
                    .setDescription(`Leveling system has been **${enabled ? 'enabled' : 'disabled'}**.`)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'xp': {
                const min = interaction.options.getInteger('min', true);
                const max = interaction.options.getInteger('max', true);
                
                if (min > max) {
                    return interaction.reply({ content: 'Minimum XP cannot be greater than maximum XP!', ephemeral: true });
                }

                config.xpPerMessage.min = min;
                config.xpPerMessage.max = max;
                levelingSystem.saveConfig(config);

                const embed = new EmbedBuilder()
                    .setColor(0x00ff00)
                    .setTitle('⚙️ XP Configuration Updated')
                    .setDescription(`XP per message set to **${min}-${max}** XP.`)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'cooldown': {
                const seconds = interaction.options.getInteger('seconds', true);
                config.cooldown = seconds * 1000; // Convert to milliseconds
                levelingSystem.saveConfig(config);

                const embed = new EmbedBuilder()
                    .setColor(0x00ff00)
                    .setTitle('⚙️ Cooldown Updated')
                    .setDescription(`XP gain cooldown set to **${seconds} seconds**.`)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'role': {
                const level = interaction.options.getInteger('level', true);
                const role = interaction.options.getRole('role');

                if (role) {
                    config.levelRoles[level.toString()] = role.id;
                    const embed = new EmbedBuilder()
                        .setColor(0x00ff00)
                        .setTitle('⚙️ Level Role Updated')
                        .setDescription(`Level **${level}** role set to ${role}.`)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                } else {
                    delete config.levelRoles[level.toString()];
                    const embed = new EmbedBuilder()
                        .setColor(0xff0000)
                        .setTitle('⚙️ Level Role Removed')
                        .setDescription(`Level **${level}** role has been removed.`)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                }

                levelingSystem.saveConfig(config);
                break;
            }

            case 'channel': {
                const channel = interaction.options.getChannel('channel');

                if (channel) {
                    config.announcementChannel = channel.id;
                    const embed = new EmbedBuilder()
                        .setColor(0x00ff00)
                        .setTitle('⚙️ Announcement Channel Updated')
                        .setDescription(`Level announcements will be sent to ${channel}.`)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                } else {
                    delete config.announcementChannel;
                    const embed = new EmbedBuilder()
                        .setColor(0xff0000)
                        .setTitle('⚙️ Announcement Channel Disabled')
                        .setDescription('Level announcements have been disabled.')
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                }

                levelingSystem.saveConfig(config);
                break;
            }

            case 'view': {
                const levelRolesText = Object.entries(config.levelRoles)
                    .map(([level, roleId]) => `Level ${level}: <@&${roleId}>`)
                    .join('\n') || 'None configured';

                const embed = new EmbedBuilder()
                    .setColor(0xbb33ff)
                    .setTitle('⚙️ Current Leveling Configuration')
                    .addFields(
                        {
                            name: '🔄 Status',
                            value: config.enabled ? '✅ Enabled' : '❌ Disabled',
                            inline: true
                        },
                        {
                            name: '✨ XP per Message',
                            value: `${config.xpPerMessage.min}-${config.xpPerMessage.max}`,
                            inline: true
                        },
                        {
                            name: '⏱️ Cooldown',
                            value: `${config.cooldown / 1000} seconds`,
                            inline: true
                        },
                        {
                            name: '📢 Announcement Channel',
                            value: config.announcementChannel ? `<#${config.announcementChannel}>` : 'Not set',
                            inline: true
                        },
                        {
                            name: '💌 DM Announcements',
                            value: config.announceInDM ? '✅ Enabled' : '❌ Disabled',
                            inline: true
                        },
                        {
                            name: '🎭 Level Roles',
                            value: levelRolesText,
                            inline: false
                        }
                    )
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }
        }
    }
};