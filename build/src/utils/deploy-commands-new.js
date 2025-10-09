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
function deployCommands() {
    return __awaiter(this, void 0, void 0, function* () {
        const commands = [];
        const foldersPath = path_1.default.join(__dirname, '../commands');
        const commandFolders = fs_1.default.readdirSync(foldersPath);
        console.log('🚀 Starting command deployment...\n');
        for (const folder of commandFolders) {
            const commandsPath = path_1.default.join(foldersPath, folder);
            const commandFiles = fs_1.default.readdirSync(commandsPath).filter(file => file.endsWith('.ts') && !file.includes('-old') && !file.includes('.test.'));
            console.log(`📁 Loading commands from ${folder}/`);
            for (const file of commandFiles) {
                const filePath = path_1.default.join(commandsPath, file);
                try {
                    // Use require for CommonJS compatibility
                    delete require.cache[require.resolve(filePath)];
                    const imported = require(filePath);
                    const command = imported.default || imported;
                    if ('data' in command && 'execute' in command) {
                        const commandData = command.data.toJSON();
                        commands.push(commandData);
                        console.log(`  ✅ ${command.data.name}`);
                    }
                    else {
                        console.log(`  ❌ ${file} - Invalid command structure`);
                    }
                }
                catch (error) {
                    console.log(`  ❌ ${file} - Error: ${(error === null || error === void 0 ? void 0 : error.message) || 'Unknown error'}`);
                }
            }
        }
        console.log(`\n📊 Total commands loaded: ${commands.length}`);
        // Check for duplicates
        const commandNames = commands.map(cmd => cmd.name);
        const duplicates = commandNames.filter((name, index) => commandNames.indexOf(name) !== index);
        if (duplicates.length > 0) {
            console.error(`❌ Duplicate command names found: ${[...new Set(duplicates)].join(', ')}`);
            process.exit(1);
        }
        const rest = new discord_js_1.REST({ version: '10' }).setToken(config.token);
        try {
            console.log('\n🧹 Clearing existing commands...');
            yield rest.put(discord_js_1.Routes.applicationGuildCommands(config.clientId, config.guildId), { body: [] });
            console.log('📤 Deploying new commands...');
            const result = yield rest.put(discord_js_1.Routes.applicationGuildCommands(config.clientId, config.guildId), { body: commands });
            console.log(`\n✅ Successfully deployed ${result.length} slash commands!`);
            // List deployed commands
            console.log('\n📋 Deployed commands:');
            commands.forEach(cmd => {
                console.log(`  • /${cmd.name} - ${cmd.description}`);
            });
        }
        catch (error) {
            console.error('\n❌ Error deploying commands:', error);
            process.exit(1);
        }
    });
}
deployCommands();
