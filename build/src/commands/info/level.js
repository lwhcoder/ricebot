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
        .setName('level')
        .setDescription('View your or someone else\'s level progress')
        .addUserOption(option => option.setName('user')
        .setDescription('User to check (defaults to yourself)')
        .setRequired(false)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({
                    content: '⚠️ This command can only be used in servers!',
                    ephemeral: true
                });
            }
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const member = interaction.guild.members.cache.get(targetUser.id);
            if (!member) {
                return interaction.reply({
                    content: '❌ User not found in this server!',
                    ephemeral: true
                });
            }
            try {
                const userLevel = yield leveling_new_1.levelingSystem.getUserLevel(targetUser.id, interaction.guild.id);
                const xpProgress = leveling_new_1.levelingSystem.getXPToNextLevel(userLevel.xp);
                const userRank = yield leveling_new_1.levelingSystem.getUserRank(targetUser.id, interaction.guild.id);
                // Create modern progress bar
                const progressPercent = Math.floor((xpProgress.current / xpProgress.needed) * 100);
                const progressBarLength = 15;
                const filledBars = Math.floor((progressPercent / 100) * progressBarLength);
                const emptyBars = progressBarLength - filledBars;
                // Use modern Unicode blocks for a sleek progress bar
                const progressBar = '▰'.repeat(filledBars) + '▱'.repeat(emptyBars);
                const isViewingSelf = targetUser.id === interaction.user.id;
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x6366f1) // Modern indigo
                    .setTitle(`${isViewingSelf ? '📊 Your Level' : `📊 ${member.displayName}'s Level`}`)
                    .setThumbnail(targetUser.displayAvatarURL({ extension: 'png', size: 256 }))
                    .addFields({
                    name: '🏆 Current Level',
                    value: `**${userLevel.level}**`,
                    inline: true
                }, {
                    name: '✨ Total XP',
                    value: `**${userLevel.xp.toLocaleString()}**`,
                    inline: true
                }, {
                    name: '🥇 Server Rank',
                    value: userRank > 0 ? `**#${userRank}**` : 'Unranked',
                    inline: true
                }, {
                    name: '📈 Progress to Next Level',
                    value: userLevel.level >= 100 ?
                        '🎉 **Max Level Reached!**' :
                        `\`${progressBar}\` **${progressPercent}%**\n**${xpProgress.current.toLocaleString()}** / **${xpProgress.needed.toLocaleString()}** XP\n*${xpProgress.remaining.toLocaleString()} XP remaining*`,
                    inline: false
                }, {
                    name: '💬 Messages Sent',
                    value: `**${userLevel.totalMessages.toLocaleString()}**`,
                    inline: true
                }, {
                    name: '⏰ Last Active',
                    value: userLevel.lastMessageTimestamp > 0 ?
                        `<t:${Math.floor(userLevel.lastMessageTimestamp / 1000)}:R>` :
                        'Never',
                    inline: true
                }, {
                    name: '⚡ XP per Message',
                    value: userLevel.totalMessages > 0 ?
                        `**${Math.floor(userLevel.xp / userLevel.totalMessages)}** avg` :
                        'No data',
                    inline: true
                })
                    .setFooter({
                    text: `${isViewingSelf ? 'Keep chatting to level up!' : `${member.displayName}'s stats`} • ${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                    .setTimestamp();
                // Add special effects for high levels
                if (userLevel.level >= 50) {
                    embed.setColor(0xfbbf24); // Gold for 50+
                }
                if (userLevel.level >= 75) {
                    embed.setColor(0xec4899); // Pink for 75+
                }
                if (userLevel.level >= 100) {
                    embed.setColor(0x8b5cf6); // Purple for 100+
                    embed.setTitle(`${isViewingSelf ? '👑 Your Level' : `👑 ${member.displayName}'s Level`}`);
                }
                yield interaction.reply({ embeds: [embed] });
            }
            catch (error) {
                console.error('Error fetching level data:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while fetching level data. Please try again later.',
                    ephemeral: true
                });
            }
        });
    }
};
