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

    // Create REST instance with better timeout settings
    const rest = new REST({ 
        version: '10',
        timeout: 60000, // 60 seconds timeout
        retries: 3
    }).setToken(config.token);

    try {
        console.log('\n🧹 Clearing existing commands...');
        
        // Add timeout wrapper for clearing commands
        const clearPromise = rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: [] }
        );
        
        const clearResult = await Promise.race([
            clearPromise,
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Clear operation timed out after 30 seconds')), 30000)
            )
        ]);
        
        console.log('✅ Existing commands cleared');

        console.log('📤 Deploying new commands...');
        
        // Add timeout wrapper for deploying commands
        const deployPromise = rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: commands }
        );
        
        const result = await Promise.race([
            deployPromise,
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Deploy operation timed out after 60 seconds')), 60000)
            )
        ]) as any[];

        console.log(`\n✅ Successfully deployed ${result.length} slash commands!`);
        
        // List deployed commands (limit output to prevent spam)
        console.log('\n📋 Deployed commands:');
        commands.forEach((cmd, index) => {
            if (index < 10) {
                console.log(`  • /${cmd.name} - ${cmd.description}`);
            } else if (index === 10) {
                console.log(`  ... and ${commands.length - 10} more commands`);
            }
        });

        console.log('\n🎉 Command deployment completed successfully!');

    } catch (error: any) {
        console.error('\n❌ Error deploying commands:');
        
        if (error.message.includes('timed out')) {
            console.error('The operation timed out. This might be due to:');
            console.error('  • Discord API being slow or unresponsive');
            console.error('  • Network connectivity issues');
            console.error('  • Too many commands being deployed at once');
            console.error('\nTry running the command again in a few minutes.');
        } else if (error.code === 50035) {
            console.error('Invalid command data detected:');
            console.error('  • Check for duplicate command names');
            console.error('  • Verify all commands have valid structure');
            console.error('  • Ensure descriptions are not too long');
        } else if (error.code === 50001) {
            console.error('Missing access - check bot token and permissions');
        } else if (error.code === 429) {
            console.error('Rate limited - wait a few minutes before trying again');
        } else {
            console.error('Details:', error.message);
            if (error.code) {
                console.error('Error code:', error.code);
            }
        }
        
        process.exit(1);
    }
}

// Add process handlers for graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n⚠️ Deployment interrupted by user');
    process.exit(1);
});

process.on('SIGTERM', () => {
    console.log('\n\n⚠️ Deployment terminated');
    process.exit(1);
});

deployCommands();