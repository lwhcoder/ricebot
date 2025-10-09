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
const leveling_new_1 = require("../utils/leveling-new");
exports.default = {
    name: discord_js_1.Events.MessageCreate,
    execute(message) {
        return __awaiter(this, void 0, void 0, function* () {
            // Ignore bots and system messages
            if (message.author.bot || !message.guild || message.system)
                return;
            // Ignore commands (messages starting with common prefixes)
            if (message.content.startsWith('/') || message.content.startsWith('!') || message.content.startsWith('.'))
                return;
            // Ignore empty messages or messages with only whitespace
            if (!message.content.trim())
                return;
            const member = message.member;
            if (!member)
                return;
            try {
                const result = yield leveling_new_1.levelingSystem.addXP(member, message.client);
                if (result.leveledUp) {
                    console.log(`🎉 ${member.user.tag} leveled up to level ${result.newLevel} in ${message.guild.name}`);
                }
            }
            catch (error) {
                console.error('Error processing XP gain:', error);
            }
        });
    },
};
