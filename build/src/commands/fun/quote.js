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
        .setName('quote')
        .setDescription('Fetches a random inspirational quote.'),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            const response = yield fetch('https://zenquotes.io/api/random');
            const data = yield response.json();
            const quote = (_a = data[0]) === null || _a === void 0 ? void 0 : _a.q;
            const author = (_b = data[0]) === null || _b === void 0 ? void 0 : _b.a;
            if (!quote || !author) {
                yield interaction.reply({ content: 'Could not fetch a quote.', ephemeral: true });
                return;
            }
            yield interaction.reply({ content: `**"${quote}"** - ${author}` });
        });
    },
};
