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
exports.checkAdminOrModPermission = checkAdminOrModPermission;
exports.sendPermissionDenied = sendPermissionDenied;
const discord_js_1 = require("discord.js");
/**
 * Checks if a user has Administrator permission or a role named "Moderator"
 * @param interaction The command interaction
 * @returns true if user has permissions, false otherwise
 */
function checkAdminOrModPermission(interaction) {
    if (!interaction.guild || !interaction.member)
        return false;
    const member = interaction.member;
    // Check for Administrator permission
    if (member.permissions.has(discord_js_1.PermissionsBitField.Flags.Administrator)) {
        return true;
    }
    // Check for Moderator role (case-insensitive)
    const hasModeratorRole = member.roles.cache.some(role => role.name.toLowerCase() === 'moderator');
    return hasModeratorRole;
}
/**
 * Sends a permission denied message
 * @param interaction The command interaction
 */
function sendPermissionDenied(interaction) {
    return __awaiter(this, void 0, void 0, function* () {
        yield interaction.reply({
            content: '❌ You need Administrator permission or the Moderator role to use this command!',
            ephemeral: true
        });
    });
}
