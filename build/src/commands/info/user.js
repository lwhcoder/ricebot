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
        .setName('user')
        .setDescription('Provides information about a user.')
        .addStringOption(option => option.setName('user')
        .setDescription('User ID or tag')
        .setRequired(false)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const input = (_a = interaction.options.getString('user', false)) !== null && _a !== void 0 ? _a : undefined;
            let user = null;
            let member = null;
            const guild = interaction.guild;
            // Try to resolve user by ID or tag
            if (input && guild) {
                // Try by ID
                try {
                    member = yield guild.members.fetch(input);
                    user = member.user;
                }
                catch (_b) {
                    // Try by tag
                    const found = guild.members.cache.find(m => `${m.user.username}#${m.user.discriminator}` === input);
                    if (found) {
                        member = found;
                        user = found.user;
                    }
                }
            }
            // If not found in guild, try to fetch user globally
            if (!user && input) {
                try {
                    user = yield interaction.client.users.fetch(input);
                }
                catch (_c) {
                    // Try to find by tag in user cache
                    const found = interaction.client.users.cache.find(u => `${u.username}#${u.discriminator}` === input);
                    if (found)
                        user = found;
                }
            }
            // Default to the command user
            if (!user) {
                user = interaction.user;
                member = interaction.member;
            }
            else if (!member && guild) {
                // Try to fetch member if user is found but not member
                try {
                    member = yield guild.members.fetch(user.id);
                }
                catch (_d) {
                    member = null;
                }
            }
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('User Information')
                .setThumbnail(user.displayAvatarURL())
                .addFields({ name: 'Username', value: `${user.username}#${user.discriminator}`, inline: true }, { name: 'User ID', value: user.id, inline: true }, { name: 'Joined Server', value: (member === null || member === void 0 ? void 0 : member.joinedAt) ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:F>` : 'Not in server', inline: true })
                .setTimestamp();
            yield interaction.reply({ embeds: [embed] });
        });
    },
};
