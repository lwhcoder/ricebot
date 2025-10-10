import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import fs from 'fs';
import path from 'path';
const config = {
    clientId: process.env.CLIENT_ID as string,
    guildId: process.env.GUILD_ID as string,
    token: process.env.BOT_TOKEN as string
}

const commands: any[] = [];
const foldersPath = path.join(__dirname, '../../commands');
const commandFolders = fs.readdirSync(foldersPath);

console.log('Starting to load commands...');

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));
    
    console.log(`Loading commands from folder: ${folder}`);
    
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        try {
            const imported = require(filePath);
            const command = imported.default || imported;
            
            if ('data' in command && 'execute' in command) {
                if (command.data instanceof SlashCommandBuilder) {
                    // Remove any default_member_permissions just in case
                    if ('default_member_permissions' in command.data) {
                        // @ts-ignore
                        delete command.data.default_member_permissions;
                    }
                    commands.push(command.data.toJSON());
                    console.log(`✓ Loaded command: ${command.data.name}`);
                } else {
                    console.log(`✗ Command at ${filePath} does not have a valid SlashCommandBuilder`);
                }
            } else {
                console.log(`✗ Command at ${filePath} is missing required "data" or "execute" property`);
            }
        } catch (error) {
            console.error(`Error loading command at ${filePath}:`, error);
        }
    }
}

console.log(`Total commands loaded: ${commands.length}`);

const rest = new REST({ version: '10', timeout: 30000 }).setToken(config.token);

(async () => {
    try {
        console.log('Wiping all existing guild commands...');
        const wipeResult = await rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: [] }
        );
        console.log(`✓ Wiped ${Array.isArray(wipeResult) ? wipeResult.length : 0} commands`);

        console.log('Registering fresh commands...');
        const result = await rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: commands }
        );

        console.log(`✅ Successfully registered ${Array.isArray(result) ? result.length : 0} application (/) commands.`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Error deploying commands:', error);
        process.exit(1);
    }
})();