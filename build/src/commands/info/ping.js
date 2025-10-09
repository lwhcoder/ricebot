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
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency and responsiveness'),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const sent = yield interaction.reply({
                content: '🏃‍♂️ Calculating ping...',
                fetchReply: true
            });
            const roundtripLatency = sent.createdTimestamp - interaction.createdTimestamp;
            const websocketLatency = interaction.client.ws.ping;
            // Determine connection quality
            let qualityColor = 0x10b981; // Green (excellent)
            let qualityText = 'Excellent';
            let qualityEmoji = '🟢';
            if (roundtripLatency > 200 || websocketLatency > 200) {
                qualityColor = 0xf59e0b; // Amber (good)
                qualityText = 'Good';
                qualityEmoji = '🟡';
            }
            if (roundtripLatency > 500 || websocketLatency > 500) {
                qualityColor = 0xef4444; // Red (poor)
                qualityText = 'Poor';
                qualityEmoji = '🔴';
            }
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(qualityColor)
                .setTitle('🏓 Pong!')
                .setDescription('Bot latency information')
                .addFields({
                name: '📡 Roundtrip Latency',
                value: `\`${roundtripLatency}ms\``,
                inline: true
            }, {
                name: '💓 WebSocket Ping',
                value: `\`${websocketLatency}ms\``,
                inline: true
            }, {
                name: '📊 Connection Quality',
                value: `${qualityEmoji} ${qualityText}`,
                inline: true
            })
                .setFooter({
                text: `Requested by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
                .setTimestamp();
            yield interaction.editReply({ content: '', embeds: [embed] });
        });
    },
};
