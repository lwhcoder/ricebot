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
        .setName('purge')
        .setDescription('Delete messages from a specific user')
        .addUserOption(option => option.setName('user')
        .setDescription('The user whose messages to delete')
        .setRequired(true))
        .addIntegerOption(option => option.setName('amount')
        .setDescription('Number of messages to check (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const user = interaction.options.getUser('user', true);
            const amount = interaction.options.getInteger('amount', true);
            const channel = interaction.channel;
            try {
                yield interaction.deferReply({ ephemeral: true });
                const messages = yield channel.messages.fetch({ limit: amount });
                const userMessages = messages.filter(msg => msg.author.id === user.id);
                if (userMessages.size === 0) {
                    return yield interaction.editReply({
                        content: `❌ No messages found from **${user.tag}** in the last ${amount} messages.`
                    });
                }
                yield channel.bulkDelete(userMessages, true);
                yield interaction.editReply({
                    content: `✅ Successfully deleted **${userMessages.size}** messages from **${user.tag}**!`
                });
            }
            catch (error) {
                console.error('Purge command error:', error);
                yield interaction.editReply({
                    content: '❌ Failed to delete messages. Messages older than 14 days cannot be bulk deleted.'
                });
            }
        });
    },
};
