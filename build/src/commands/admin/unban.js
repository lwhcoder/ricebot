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
        .setName('unban')
        .setDescription('Unban a user from the server')
        .addStringOption(option => option.setName('userid')
        .setDescription('The user ID to unban')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const userId = interaction.options.getString('userid', true);
            try {
                // Check if the user is actually banned
                const bans = yield ((_a = interaction.guild) === null || _a === void 0 ? void 0 : _a.bans.fetch());
                const bannedUser = bans === null || bans === void 0 ? void 0 : bans.get(userId);
                if (!bannedUser) {
                    return yield interaction.reply({
                        content: '❌ User is not banned or user ID is invalid!',
                        ephemeral: true
                    });
                }
                yield ((_b = interaction.guild) === null || _b === void 0 ? void 0 : _b.members.unban(userId, `Unbanned by ${interaction.user.tag}`));
                yield interaction.reply({
                    content: `✅ **${bannedUser.user.tag}** has been unbanned!`,
                    ephemeral: false
                });
            }
            catch (error) {
                console.error('Unban command error:', error);
                yield interaction.reply({
                    content: '❌ Failed to unban user. Make sure the bot has permission to manage bans and the user ID is valid.',
                    ephemeral: true
                });
            }
        });
    },
};
