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
const database_1 = require("../../database");
const drizzle_orm_1 = require("drizzle-orm");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('logs')
        .setDescription('View bot event logs (Admin only)')
        .addStringOption(option => option.setName('type')
        .setDescription('Filter by event type')
        .setRequired(false)
        .addChoices({ name: '🎮 Commands', value: 'command' }, { name: '📥 Member Joins', value: 'member_join' }, { name: '📤 Member Leaves', value: 'member_leave' }, { name: '🎭 Role Updates', value: 'role_update' }, { name: '⚠️ Warnings', value: 'warn' }, { name: '🔨 Bans', value: 'ban' }, { name: '👢 Kicks', value: 'kick' }, { name: '🔇 Mutes', value: 'mute' }, { name: '📋 All Events', value: 'all' }))
        .addUserOption(option => option.setName('user')
        .setDescription('Filter by specific user')
        .setRequired(false))
        .addIntegerOption(option => option.setName('limit')
        .setDescription('Number of logs to show (default: 10)')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(50)),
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
            try {
                const eventType = interaction.options.getString('type') || 'all';
                const targetUser = interaction.options.getUser('user');
                const limit = interaction.options.getInteger('limit') || 10;
                yield interaction.deferReply({ ephemeral: true });
                // Build query conditions
                const conditions = [(0, drizzle_orm_1.eq)(database_1.eventLogs.guildId, interaction.guild.id)];
                if (eventType !== 'all') {
                    conditions.push((0, drizzle_orm_1.eq)(database_1.eventLogs.eventType, eventType));
                }
                if (targetUser) {
                    conditions.push((0, drizzle_orm_1.eq)(database_1.eventLogs.userId, targetUser.id));
                }
                // Fetch logs
                const logs = yield database_1.db
                    .select()
                    .from(database_1.eventLogs)
                    .where((0, drizzle_orm_1.and)(...conditions))
                    .orderBy((0, drizzle_orm_1.desc)(database_1.eventLogs.createdAt))
                    .limit(Math.min(limit, 50));
                if (logs.length === 0) {
                    const noLogsEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x6b7280) // Gray
                        .setTitle('📋 No Logs Found')
                        .setDescription('No logs match your search criteria.')
                        .addFields({
                        name: '🔍 Search Criteria',
                        value: `**Event Type:** ${eventType === 'all' ? 'All events' : eventType}\n` +
                            `**User:** ${targetUser ? `${targetUser.tag}` : 'All users'}\n` +
                            `**Guild:** ${interaction.guild.name}`,
                        inline: false
                    })
                        .setFooter({
                        text: `Requested by ${interaction.user.displayName}`,
                        iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                    })
                        .setTimestamp();
                    return interaction.editReply({ embeds: [noLogsEmbed] });
                }
                // Pagination setup
                const itemsPerPage = 5;
                const totalPages = Math.ceil(logs.length / itemsPerPage);
                let currentPage = 1;
                const createLogsEmbed = (page) => {
                    const startIndex = (page - 1) * itemsPerPage;
                    const pageLogs = logs.slice(startIndex, startIndex + itemsPerPage);
                    const embed = new discord_js_1.EmbedBuilder()
                        .setColor(0x6366f1) // Indigo
                        .setTitle('📋 Event Logs')
                        .setDescription(`Showing **${logs.length}** log${logs.length !== 1 ? 's' : ''} ` +
                        `(Page ${page} of ${totalPages})`)
                        .setFooter({
                        text: `${interaction.guild.name} • Requested by ${interaction.user.displayName}`,
                        iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                    })
                        .setTimestamp();
                    // Add search criteria
                    embed.addFields({
                        name: '🔍 Filters Applied',
                        value: `**Type:** ${eventType === 'all' ? 'All events' : eventType}\n` +
                            `**User:** ${targetUser ? `${targetUser.tag}` : 'All users'}`,
                        inline: false
                    });
                    // Add log entries
                    pageLogs.forEach((log, index) => {
                        const logNumber = startIndex + index + 1;
                        const eventEmoji = getEventEmoji(log.eventType);
                        const user = targetUser || (log.userId ? interaction.guild.members.cache.get(log.userId) : null);
                        let logData = '';
                        try {
                            const data = log.data ? JSON.parse(log.data) : {};
                            logData = formatLogData(log.eventType, data);
                        }
                        catch (error) {
                            logData = 'Invalid log data';
                        }
                        embed.addFields({
                            name: `${eventEmoji} #${logNumber} ${log.eventType.toUpperCase()}`,
                            value: `**Time:** <t:${Math.floor(new Date(log.createdAt).getTime() / 1000)}:f>\n` +
                                `**User:** ${user ? `${user.displayName} (\`${log.userId}\`)` : log.userId || 'System'}\n` +
                                `${logData}`,
                            inline: false
                        });
                    });
                    return embed;
                };
                const createButtons = (page) => {
                    const row = new discord_js_1.ActionRowBuilder()
                        .addComponents(new discord_js_1.ButtonBuilder()
                        .setCustomId('logs_first')
                        .setLabel('⏮️ First')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(page <= 1), new discord_js_1.ButtonBuilder()
                        .setCustomId('logs_prev')
                        .setLabel('◀️ Previous')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(page <= 1), new discord_js_1.ButtonBuilder()
                        .setCustomId('logs_next')
                        .setLabel('Next ▶️')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(page >= totalPages), new discord_js_1.ButtonBuilder()
                        .setCustomId('logs_last')
                        .setLabel('Last ⏭️')
                        .setStyle(discord_js_1.ButtonStyle.Secondary)
                        .setDisabled(page >= totalPages), new discord_js_1.ButtonBuilder()
                        .setCustomId('logs_refresh')
                        .setLabel('🔄 Refresh')
                        .setStyle(discord_js_1.ButtonStyle.Primary));
                    return totalPages > 1 ? [row] : [];
                };
                const embed = createLogsEmbed(currentPage);
                const buttons = createButtons(currentPage);
                const response = yield interaction.editReply({
                    embeds: [embed],
                    components: buttons
                });
                // Handle button interactions
                if (buttons.length > 0) {
                    const collector = response.createMessageComponentCollector({
                        componentType: discord_js_1.ComponentType.Button,
                        time: 300000 // 5 minutes
                    });
                    collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                        if (buttonInteraction.user.id !== interaction.user.id) {
                            return buttonInteraction.reply({
                                content: '❌ Only the command user can navigate the logs!',
                                ephemeral: true
                            });
                        }
                        switch (buttonInteraction.customId) {
                            case 'logs_first':
                                currentPage = 1;
                                break;
                            case 'logs_prev':
                                currentPage = Math.max(1, currentPage - 1);
                                break;
                            case 'logs_next':
                                currentPage = Math.min(totalPages, currentPage + 1);
                                break;
                            case 'logs_last':
                                currentPage = totalPages;
                                break;
                            case 'logs_refresh':
                                // Keep current page
                                break;
                        }
                        const newEmbed = createLogsEmbed(currentPage);
                        const newButtons = createButtons(currentPage);
                        yield buttonInteraction.update({
                            embeds: [newEmbed],
                            components: newButtons
                        });
                    }));
                    collector.on('end', () => __awaiter(this, void 0, void 0, function* () {
                        try {
                            // Disable all buttons when collector expires
                            const disabledButtons = createButtons(currentPage).map(row => new discord_js_1.ActionRowBuilder()
                                .addComponents(...row.components.map(button => discord_js_1.ButtonBuilder.from(button).setDisabled(true))));
                            yield response.edit({ components: disabledButtons });
                        }
                        catch (error) {
                            // Ignore errors when editing expired interactions
                        }
                    }));
                }
            }
            catch (error) {
                console.error('Error in logs command:', error);
                yield interaction.editReply({
                    content: '❌ An error occurred while fetching logs. Please try again later.'
                });
            }
        });
    }
};
function getEventEmoji(eventType) {
    const emojiMap = {
        command: '🎮',
        member_join: '📥',
        member_leave: '📤',
        role_update: '🎭',
        warn: '⚠️',
        ban: '🔨',
        kick: '👢',
        mute: '🔇',
        unban: '🔓'
    };
    return emojiMap[eventType] || '📝';
}
function formatLogData(eventType, data) {
    var _a, _b, _c;
    switch (eventType) {
        case 'command':
            return `**Command:** /${data.command || 'unknown'}\n**Channel:** <#${data.channelId || 'unknown'}>`;
        case 'member_join':
        case 'member_leave':
            return `**User:** ${((_a = data.user) === null || _a === void 0 ? void 0 : _a.tag) || 'Unknown user'}`;
        case 'role_update':
            const added = ((_b = data.addedRoles) === null || _b === void 0 ? void 0 : _b.length) ? data.addedRoles.map((id) => `<@&${id}>`).join(', ') : 'None';
            const removed = ((_c = data.removedRoles) === null || _c === void 0 ? void 0 : _c.length) ? data.removedRoles.map((id) => `<@&${id}>`).join(', ') : 'None';
            return `**Added Roles:** ${added}\n**Removed Roles:** ${removed}`;
        case 'warn':
        case 'ban':
        case 'kick':
        case 'mute':
            return `**Reason:** ${data.reason || 'No reason provided'}\n**Moderator:** <@${data.moderatorId}>`;
        default:
            return data ? `**Data:** \`${JSON.stringify(data).substring(0, 100)}...\`` : 'No additional data';
    }
}
