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
const permissions_1 = require("../../utils/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('backup')
        .setDescription('Creates a backup of server settings and roles.'),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const guild = interaction.guild;
            if (!guild) {
                yield interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
                return;
            }
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                yield interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
                return;
            }
            const roles = guild.roles.cache.map(role => ({
                name: role.name,
                id: role.id,
                permissions: role.permissions.toArray(),
            }));
            const backupData = {
                guildName: guild.name,
                guildId: guild.id,
                roles,
            };
            yield interaction.reply({
                content: 'Backup created successfully!',
                ephemeral: true,
            });
            console.log('Backup Data:', backupData); // Save this data to a file or database as needed
        });
    },
};
