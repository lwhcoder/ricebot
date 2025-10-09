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
        .setName('fetch')
        .setDescription('Fetches information about a message or user.')
        .addStringOption(option => option.setName('messageid')
        .setDescription('The message ID to fetch')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const messageId = interaction.options.getString('messageid', true);
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                yield interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
                return;
            }
            try {
                const message = yield ((_a = interaction.channel) === null || _a === void 0 ? void 0 : _a.messages.fetch(messageId));
                if (!message) {
                    yield interaction.reply({ content: 'Message not found.', ephemeral: true });
                    return;
                }
                yield interaction.reply({
                    content: `**Message Author:** ${message.author.tag}\n**Content:** ${message.content || 'No content'}\n**Created:** <t:${Math.floor(message.createdTimestamp / 1000)}:F>`,
                    ephemeral: true
                });
            }
            catch (error) {
                yield interaction.reply({ content: 'Failed to fetch the message.', ephemeral: true });
            }
        });
    },
};
