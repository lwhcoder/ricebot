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
        .setName('ban')
        .setDescription('Ban a user from the server')
        .addUserOption(option => option.setName('user')
        .setDescription('The user to ban')
        .setRequired(true))
        .addStringOption(option => option.setName('reason')
        .setDescription('Reason for the ban')
        .setRequired(false)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const user = interaction.options.getUser('user', true);
            const reason = interaction.options.getString('reason') || 'No reason provided';
            try {
                const member = yield ((_a = interaction.guild) === null || _a === void 0 ? void 0 : _a.members.fetch(user.id));
                if (!member) {
                    return yield interaction.reply({
                        content: '❌ User not found in this server!',
                        ephemeral: true
                    });
                }
                // Check if user is trying to ban themselves
                if (user.id === interaction.user.id) {
                    return yield interaction.reply({
                        content: '❌ You cannot ban yourself!',
                        ephemeral: true
                    });
                }
                // Check role hierarchy
                const memberToBan = member;
                const executor = interaction.member;
                if (memberToBan.roles.highest.position >= executor.roles.highest.position) {
                    return yield interaction.reply({
                        content: '❌ You cannot ban someone with an equal or higher role!',
                        ephemeral: true
                    });
                }
                yield member.ban({ reason: `Banned by ${interaction.user.tag}: ${reason}` });
                yield interaction.reply({
                    content: `✅ **${user.tag}** has been banned!\n**Reason:** ${reason}`,
                    ephemeral: false
                });
            }
            catch (error) {
                console.error('Ban command error:', error);
                yield interaction.reply({
                    content: '❌ Failed to ban user. Make sure the bot has permission to ban members and the user is in the server.',
                    ephemeral: true
                });
            }
        });
    },
};
