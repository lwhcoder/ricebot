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
        .setName('roleinfo')
        .setDescription('Displays information about a specific role.')
        .addRoleOption(option => option.setName('role')
        .setDescription('The role to get information about')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const role = interaction.options.getRole('role', true);
            const permissions = typeof role.permissions === 'string'
                ? role.permissions
                : role.permissions.toArray().join(', ');
            yield interaction.reply({
                content: `**Role Name:** ${role.name}\n**Role ID:** ${role.id}\n**Permissions:** ${permissions}`,
                ephemeral: true,
            });
        });
    },
};
