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
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('mute')
        .setDescription('Timeout a user')
        .addUserOption(option => option.setName('user')
        .setDescription('The user to timeout')
        .setRequired(true))
        .addIntegerOption(option => option.setName('duration')
        .setDescription('Duration in minutes')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320)) // Max 28 days
        .addStringOption(option => option.setName('reason')
        .setDescription('Reason for the timeout')
        .setRequired(false)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const user = interaction.options.getUser('user', true);
            const duration = interaction.options.getInteger('duration', true);
            const reason = interaction.options.getString('reason') || 'No reason provided';
            try {
                const member = yield ((_a = interaction.guild) === null || _a === void 0 ? void 0 : _a.members.fetch(user.id));
                if (!member) {
                    return yield interaction.reply({
                        content: '❌ User not found in this server!',
                        ephemeral: true
                    });
                }
                // Check if user is trying to mute themselves
                if (user.id === interaction.user.id) {
                    return yield interaction.reply({
                        content: '❌ You cannot mute yourself!',
                        ephemeral: true
                    });
                }
                // Check role hierarchy
                const memberToMute = member;
                const executor = interaction.member;
                if (memberToMute.roles.highest.position >= executor.roles.highest.position) {
                    return yield interaction.reply({
                        content: '❌ You cannot mute someone with an equal or higher role!',
                        ephemeral: true
                    });
                }
                const timeoutDuration = duration * 60 * 1000; // Convert minutes to milliseconds
                yield member.timeout(timeoutDuration, `Muted by ${interaction.user.tag}: ${reason}`);
                yield interaction.reply({
                    content: `✅ **${user.tag}** has been muted for **${duration} minutes**!\n**Reason:** ${reason}`,
                    ephemeral: false
                });
            }
            catch (error) {
                console.error('Mute command error:', error);
                yield interaction.reply({
                    content: '❌ Failed to mute user. Make sure the bot has permission to timeout members.',
                    ephemeral: true
                });
            }
        });
    },
};
