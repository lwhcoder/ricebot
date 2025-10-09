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
        .setName('server')
        .setDescription('Provides information about the server.'),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b, _c, _d;
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('Server Information')
                .addFields({ name: 'Server Name', value: `${(_b = (_a = interaction.guild) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : 'Unknown'}` }, { name: 'Member Count', value: `${(_d = (_c = interaction.guild) === null || _c === void 0 ? void 0 : _c.memberCount) !== null && _d !== void 0 ? _d : 'Unknown'}` })
                .setTimestamp();
            // Use flags for ephemeral if needed in the future
            yield interaction.reply({ embeds: [embed] });
        });
    },
};
