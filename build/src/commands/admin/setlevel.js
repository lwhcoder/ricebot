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
        .setName('setlevel')
        .setDescription('Set a user\'s level (Admin only)')
        .addUserOption(option => option.setName('user')
        .setDescription('The user to modify')
        .setRequired(true))
        .addIntegerOption(option => option.setName('level')
        .setDescription('The level to set')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(100))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({ content: 'This command can only be used in a server!', ephemeral: true });
            }
            const targetUser = interaction.options.getUser('user', true);
            const newLevel = interaction.options.getInteger('level', true);
            const member = interaction.guild.members.cache.get(targetUser.id);
            if (!member) {
                return interaction.reply({ content: 'User not found in this server!', ephemeral: true });
            }
            // Calculate XP for the new level
            const newXP = leveling_new_1.levelingSystem.calculateXPForLevel(newLevel);
            const updatedUser = yield leveling_new_1.levelingSystem.setUserXP(targetUser.id, interaction.guild.id, newXP);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x6366f1) // Modern indigo
                .setTitle('✅ Level Updated')
                .setDescription(`Successfully updated **${member.displayName}**'s level!`)
                .addFields({
                name: '🏆 New Level',
                value: `**${updatedUser.level}**`,
                inline: true
            }, {
                name: '✨ New XP',
                value: `**${updatedUser.xp.toLocaleString()}**`,
                inline: true
            }, {
                name: '👮 Updated by',
                value: `${interaction.user.displayName}`,
                inline: true
            })
                .setThumbnail(targetUser.displayAvatarURL({ extension: 'png', size: 256 }))
                .setFooter({
                text: `Level modification in ${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
            })
                .setTimestamp();
            yield interaction.reply({ embeds: [embed] });
        });
    }
};
