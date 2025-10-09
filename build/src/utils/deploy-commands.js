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
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const config = {
    clientId: process.env.CLIENT_ID,
    guildId: process.env.GUILD_ID,
    token: process.env.BOT_TOKEN
};
const commands = [];
const foldersPath = path_1.default.join(__dirname, '../commands');
const commandFolders = fs_1.default.readdirSync(foldersPath);
console.log('Starting to load commands...');
for (const folder of commandFolders) {
    const commandsPath = path_1.default.join(foldersPath, folder);
    const commandFiles = fs_1.default.readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));
    console.log(`Loading commands from folder: ${folder}`);
    for (const file of commandFiles) {
        const filePath = path_1.default.join(commandsPath, file);
        try {
            const imported = require(filePath);
            const command = imported.default || imported;
            if ('data' in command && 'execute' in command) {
                if (command.data instanceof discord_js_1.SlashCommandBuilder) {
                    // Remove any default_member_permissions just in case
                    if ('default_member_permissions' in command.data) {
                        // @ts-ignore
                        delete command.data.default_member_permissions;
                    }
                    commands.push(command.data.toJSON());
                    console.log(`✓ Loaded command: ${command.data.name}`);
                }
                else {
                    console.log(`✗ Command at ${filePath} does not have a valid SlashCommandBuilder`);
                }
            }
            else {
                console.log(`✗ Command at ${filePath} is missing required "data" or "execute" property`);
            }
        }
        catch (error) {
            console.error(`Error loading command at ${filePath}:`, error);
        }
    }
}
console.log(`Total commands loaded: ${commands.length}`);
const rest = new discord_js_1.REST({ version: '10', timeout: 30000 }).setToken(config.token);
(() => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('Wiping all existing guild commands...');
        const wipeResult = yield rest.put(discord_js_1.Routes.applicationGuildCommands(config.clientId, config.guildId), { body: [] });
        console.log(`✓ Wiped ${Array.isArray(wipeResult) ? wipeResult.length : 0} commands`);
        console.log('Registering fresh commands...');
        const result = yield rest.put(discord_js_1.Routes.applicationGuildCommands(config.clientId, config.guildId), { body: commands });
        console.log(`✅ Successfully registered ${Array.isArray(result) ? result.length : 0} application (/) commands.`);
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Error deploying commands:', error);
        process.exit(1);
    }
}))();
