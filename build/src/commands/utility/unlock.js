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
        .setName('unlock')
        .setDescription('Unlock a channel to allow everyone to send messages')
        .addChannelOption(option => option.setName('channel')
        .setDescription('The channel to unlock (defaults to current channel)')
        .setRequired(false)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const channel = (interaction.options.getChannel('channel') || interaction.channel);
            try {
                yield channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                    SendMessages: null // Reset to default
                });
                yield interaction.reply({
                    content: `🔓 **${channel.name}** has been unlocked!`,
                    ephemeral: false
                });
            }
            catch (error) {
                console.error('Unlock command error:', error);
                yield interaction.reply({
                    content: '❌ Failed to unlock channel. Make sure the bot has permission to manage channels.',
                    ephemeral: true
                });
            }
        });
    },
};
