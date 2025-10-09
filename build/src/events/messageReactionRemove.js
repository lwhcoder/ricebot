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
const reaction_roles_1 = require("../utils/reaction-roles");
exports.default = {
    name: discord_js_1.Events.MessageReactionRemove,
    execute(reaction, user) {
        return __awaiter(this, void 0, void 0, function* () {
            // If the reaction is partial, fetch it
            if (reaction.partial) {
                try {
                    yield reaction.fetch();
                }
                catch (error) {
                    console.error('Error fetching reaction:', error);
                    return;
                }
            }
            // Handle reaction role removal
            yield reaction_roles_1.reactionRoleSystem.handleReactionRemove(reaction, user);
        });
    },
};
