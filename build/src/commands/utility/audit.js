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
        .setName('audit')
        .setDescription('Displays recent server activity logs.'),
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
            const auditLogs = yield guild.fetchAuditLogs({ limit: 5 });
            const entries = auditLogs.entries.map(entry => {
                var _a, _b;
                return ({
                    action: entry.action,
                    user: ((_a = entry.executor) === null || _a === void 0 ? void 0 : _a.tag) || 'Unknown',
                    target: ((_b = entry.target) === null || _b === void 0 ? void 0 : _b.toString()) || 'Unknown',
                    reason: entry.reason || 'No reason provided',
                });
            });
            const logMessage = entries.map(entry => `**Action:** ${entry.action}\n**User:** ${entry.user}\n**Target:** ${entry.target}\n**Reason:** ${entry.reason}`).join('\n\n');
            yield interaction.reply({ content: logMessage || 'No recent audit logs found.', ephemeral: true });
        });
    },
};
