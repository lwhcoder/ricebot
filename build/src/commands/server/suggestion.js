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
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
const SUGGESTIONS_CHANNEL_ID = '1395484286634823702';
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName('suggestion')
    .setDescription('Submit a suggestion to the server.')
    .addStringOption(option => option.setName('text')
    .setDescription('Your suggestion')
    .setRequired(true));
function execute(interaction) {
    return __awaiter(this, void 0, void 0, function* () {
        const suggestion = interaction.options.getString('text', true);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('New Suggestion')
            .setDescription(suggestion)
            .setColor(0x00AE86)
            .setFooter({ text: `Suggested by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
            .setTimestamp();
        const channel = interaction.client.channels.cache.get(SUGGESTIONS_CHANNEL_ID);
        const { MessageFlags } = require('discord.js');
        if (!channel || !channel.isTextBased() || !(channel instanceof discord_js_1.TextChannel)) {
            yield interaction.reply({ content: 'Suggestions channel not found.', flags: MessageFlags.Ephemeral });
            return;
        }
        yield channel.send({ embeds: [embed] });
        yield interaction.reply({ content: 'Your suggestion has been submitted!', flags: MessageFlags.Ephemeral });
    });
}
