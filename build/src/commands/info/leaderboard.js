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
        .setName('leaderboard')
        .setDescription('View the server\'s XP leaderboard')
        .addIntegerOption(option => option.setName('page')
        .setDescription('Page number to view (default: 1)')
        .setRequired(false)
        .setMinValue(1)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({
                    content: '⚠️ This command can only be used in servers!',
                    ephemeral: true
                });
            }
            try {
                const requestedPage = interaction.options.getInteger('page') || 1;
                const itemsPerPage = 10;
                const totalCount = yield leveling_new_1.levelingSystem.getLeaderboardCount(interaction.guild.id);
                const totalPages = Math.ceil(totalCount / itemsPerPage);
                if (totalCount === 0) {
                    return interaction.reply({
                        content: '📊 No level data found for this server yet!',
                        ephemeral: true
                    });
                }
                const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
                const offset = (currentPage - 1) * itemsPerPage;
                const leaderboardData = yield leveling_new_1.levelingSystem.getLeaderboard(interaction.guild.id, itemsPerPage, offset);
                const embed = yield createLeaderboardEmbed(interaction, leaderboardData, currentPage, totalPages, totalCount, offset);
                // Create navigation buttons
                const row = new discord_js_1.ActionRowBuilder()
                    .addComponents(new discord_js_1.ButtonBuilder()
                    .setCustomId(`leaderboard_${currentPage - 1}`)
                    .setLabel('← Previous')
                    .setStyle(discord_js_1.ButtonStyle.Secondary)
                    .setDisabled(currentPage <= 1), new discord_js_1.ButtonBuilder()
                    .setCustomId(`leaderboard_1`)
                    .setLabel('🏠 First')
                    .setStyle(discord_js_1.ButtonStyle.Primary)
                    .setDisabled(currentPage === 1), new discord_js_1.ButtonBuilder()
                    .setCustomId(`leaderboard_${currentPage + 1}`)
                    .setLabel('Next →')
                    .setStyle(discord_js_1.ButtonStyle.Secondary)
                    .setDisabled(currentPage >= totalPages), new discord_js_1.ButtonBuilder()
                    .setCustomId(`leaderboard_${totalPages}`)
                    .setLabel('🏁 Last')
                    .setStyle(discord_js_1.ButtonStyle.Primary)
                    .setDisabled(currentPage === totalPages));
                const response = yield interaction.reply({
                    embeds: [embed],
                    components: totalPages > 1 ? [row] : [],
                    fetchReply: true
                });
                // Handle button interactions
                if (totalPages > 1) {
                    const collector = response.createMessageComponentCollector({
                        componentType: discord_js_1.ComponentType.Button,
                        time: 300000 // 5 minutes
                    });
                    collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                        if (buttonInteraction.user.id !== interaction.user.id) {
                            return buttonInteraction.reply({
                                content: '❌ Only the command user can navigate the leaderboard!',
                                ephemeral: true
                            });
                        }
                        const newPage = parseInt(buttonInteraction.customId.split('_')[1]);
                        const newOffset = (newPage - 1) * itemsPerPage;
                        const newLeaderboardData = yield leveling_new_1.levelingSystem.getLeaderboard(interaction.guild.id, itemsPerPage, newOffset);
                        const newEmbed = yield createLeaderboardEmbed(interaction, newLeaderboardData, newPage, totalPages, totalCount, newOffset);
                        // Update buttons
                        const newRow = new discord_js_1.ActionRowBuilder()
                            .addComponents(new discord_js_1.ButtonBuilder()
                            .setCustomId(`leaderboard_${newPage - 1}`)
                            .setLabel('← Previous')
                            .setStyle(discord_js_1.ButtonStyle.Secondary)
                            .setDisabled(newPage <= 1), new discord_js_1.ButtonBuilder()
                            .setCustomId(`leaderboard_1`)
                            .setLabel('🏠 First')
                            .setStyle(discord_js_1.ButtonStyle.Primary)
                            .setDisabled(newPage === 1), new discord_js_1.ButtonBuilder()
                            .setCustomId(`leaderboard_${newPage + 1}`)
                            .setLabel('Next →')
                            .setStyle(discord_js_1.ButtonStyle.Secondary)
                            .setDisabled(newPage >= totalPages), new discord_js_1.ButtonBuilder()
                            .setCustomId(`leaderboard_${totalPages}`)
                            .setLabel('🏁 Last')
                            .setStyle(discord_js_1.ButtonStyle.Primary)
                            .setDisabled(newPage === totalPages));
                        yield buttonInteraction.update({
                            embeds: [newEmbed],
                            components: [newRow]
                        });
                    }));
                    collector.on('end', () => __awaiter(this, void 0, void 0, function* () {
                        try {
                            // Disable all buttons when collector expires
                            const disabledRow = new discord_js_1.ActionRowBuilder()
                                .addComponents(...row.components.map(button => discord_js_1.ButtonBuilder.from(button).setDisabled(true)));
                            yield response.edit({ components: [disabledRow] });
                        }
                        catch (error) {
                            // Ignore errors when editing expired interactions
                        }
                    }));
                }
            }
            catch (error) {
                console.error('Error creating leaderboard:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while creating the leaderboard. Please try again later.',
                    ephemeral: true
                });
            }
        });
    }
};
function createLeaderboardEmbed(interaction, leaderboardData, currentPage, totalPages, totalCount, offset) {
    return __awaiter(this, void 0, void 0, function* () {
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x6366f1)
            .setTitle(`🏆 ${interaction.guild.name} Leaderboard`)
            .setDescription(`**Page ${currentPage} of ${totalPages}** • **${totalCount}** total members`)
            .setThumbnail(interaction.guild.iconURL({ extension: 'png', size: 256 }))
            .setTimestamp()
            .setFooter({
            text: `Requested by ${interaction.user.displayName}`,
            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
        });
        let leaderboardText = '';
        for (let i = 0; i < leaderboardData.length; i++) {
            const userData = leaderboardData[i];
            const rank = offset + i + 1;
            const user = interaction.guild.members.cache.get(userData.userId);
            if (!user)
                continue;
            // Special medals and styling for top ranks
            let rankIcon = '';
            if (rank === 1)
                rankIcon = '🥇';
            else if (rank === 2)
                rankIcon = '🥈';
            else if (rank === 3)
                rankIcon = '🥉';
            else if (rank <= 10)
                rankIcon = '🏅';
            else
                rankIcon = '▫️';
            const levelDisplay = userData.level >= 100 ? '👑' : '⭐';
            const xpProgress = leveling_new_1.levelingSystem.getXPToNextLevel(userData.xp);
            leaderboardText += `${rankIcon} **#${rank}** ${user.displayName}\n`;
            leaderboardText += `    ${levelDisplay} **Level ${userData.level}** • ${userData.xp.toLocaleString()} XP\n`;
            if (userData.level < 100) {
                leaderboardText += `    📈 ${xpProgress.current}/${xpProgress.needed} to next level\n`;
            }
            else {
                leaderboardText += `    👑 **Max Level Achieved!**\n`;
            }
            leaderboardText += `    💬 ${userData.totalMessages.toLocaleString()} messages\n\n`;
        }
        embed.addFields({
            name: '📊 Rankings',
            value: leaderboardText || 'No data available',
            inline: false
        });
        // Add user's current rank if they're not on the current page
        const userRank = yield leveling_new_1.levelingSystem.getUserRank(interaction.user.id, interaction.guild.id);
        if (userRank > 0 && (userRank < offset + 1 || userRank > offset + leaderboardData.length)) {
            const userData = yield leveling_new_1.levelingSystem.getUserLevel(interaction.user.id, interaction.guild.id);
            embed.addFields({
                name: '📍 Your Position',
                value: `**#${userRank}** • Level ${userData.level} • ${userData.xp.toLocaleString()} XP`,
                inline: false
            });
        }
        return embed;
    });
}
