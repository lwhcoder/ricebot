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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const node_fetch_1 = __importDefault(require("node-fetch"));
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('gif')
        .setDescription('Searches for a GIF.')
        .addStringOption(option => option.setName('query')
        .setDescription('Search term for the GIF')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b, _c;
            const query = interaction.options.getString('query', true);
            const response = yield (0, node_fetch_1.default)(`https://api.giphy.com/v1/gifs/search?api_key=EmgY4pSx0noqNchDNwJezqFfRb0G7AfF&q=${encodeURIComponent(query)}&limit=1`);
            const data = yield response.json();
            const gifUrl = (_c = (_b = (_a = data.data[0]) === null || _a === void 0 ? void 0 : _a.images) === null || _b === void 0 ? void 0 : _b.original) === null || _c === void 0 ? void 0 : _c.url;
            if (!gifUrl) {
                yield interaction.reply({ content: 'No GIFs found for your query.', ephemeral: true });
                return;
            }
            yield interaction.reply({ content: gifUrl });
        });
    },
};
