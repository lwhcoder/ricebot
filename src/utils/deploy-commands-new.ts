import { REST, Routes } from 'discord.js';
import fs from 'fs';
import path from 'path';

const config = {
    clientId: process.env.CLIENT_ID as string,
    guildId: process.env.GUILD_ID as string,
    token: process.env.BOT_TOKEN as string
};

async function deployCommands() {
    const commands: any[] = [];
    const foldersPath = path.join(__dirname, '../commands');
    const commandFolders = fs.readdirSync(foldersPath);

    console.log('🚀 Starting command deployment...\n');

    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        const commandFiles = fs.readdirSync(commandsPath).filter(file => 
            file.endsWith('.ts') && !file.includes('-old') && !file.includes('.test.')
        );
        
        console.log(`📁 Loading commands from ${folder}/`);
        
        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            try {
                // Use require for CommonJS compatibility
                delete require.cache[require.resolve(filePath)];
                const imported = require(filePath);
                const command = imported.default || imported;
                
                if ('data' in command && 'execute' in command) {
                    const commandData = command.data.toJSON();
                    commands.push(commandData);
                    console.log(`  ✅ ${command.data.name}`);
                } else {
                    console.log(`  ❌ ${file} - Invalid command structure`);
                }
            } catch (error: any) {
                console.log(`  ❌ ${file} - Error: ${error?.message || 'Unknown error'}`);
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

    const rest = new REST({ version: '10' }).setToken(config.token);

    try {
        console.log('\n🧹 Clearing existing commands...');
        await rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: [] }
        );

        console.log('📤 Deploying new commands...');
        const result = await rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: commands }
        ) as any[];

        console.log(`\n✅ Successfully deployed ${result.length} slash commands!`);
        
        // List deployed commands
        console.log('\n📋 Deployed commands:');
        commands.forEach(cmd => {
            console.log(`  • /${cmd.name} - ${cmd.description}`);
        });

    } catch (error) {
        console.error('\n❌ Error deploying commands:', error);
        process.exit(1);
    }
}

deployCommands();