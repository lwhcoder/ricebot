import fs from 'node:fs';
import path from 'node:path';
import { Client, Collection, GatewayIntentBits } from 'discord.js';
import { logger } from './utils/logger';

const token = process.env.BOT_TOKEN 

interface CustomClient extends Client<boolean> {
	commands: Collection<any, any>;
}


const asciiPanel = (title: string, lines: string[], bold = false) => {
	// Purple: \x1b[38;2;187;51;255m (bright purple), Bold: \x1b[1m, Reset: \x1b[0m
	const purple = '\x1b[38;2;187;51;255m';
	const reset = '\x1b[0m';
	const boldStart = '\x1b[1m';
	const boldEnd = '\x1b[0m';
	const width = Math.max(title.length, ...lines.map(l => l.length)) + 4;
	const border = '═'.repeat(width - 2);
	console.log(`ex\n${purple}╔${border}╗${reset}`);
	console.log(`║ ${purple}${bold ? boldStart : ''}${title.padEnd(width - 3)}${bold ? boldEnd : ''}${reset}║`);
	console.log(`${purple}╠${border}╣${reset}`);
	for (const line of lines) {
		console.log(`║ ${purple}${bold ? boldStart : ''}${line.padEnd(width - 3)}${bold ? boldEnd : ''}${reset}║`);
	}
	console.log(`${purple}╚${border}╝${reset}\n`);
}
export const logEventToFile = async (eventType: string, data: any) => {
	// Deprecated - now using SQLite logging
	await logger.logEvent({
		eventType,
		userId: data.user?.id,
		guildId: data.guildId,
		channelId: data.channelId,
		data
	});
}

const client: CustomClient = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessageReactions
    ] 
}) as CustomClient;

client.commands = new Collection<any, any>();
const foldersPath: string = path.join(__dirname, 'commands');
const commandFolders: string[] = fs.readdirSync(foldersPath);

let loadedCommands: string[] = [];
for (const folder of commandFolders) {
	const commandsPath: string = path.join(foldersPath, folder);
	const commandFiles: string[] = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts'));
	for (const file of commandFiles) {
		const filePath: string = path.join(commandsPath, file);
		// Support both CommonJS and ESModule default exports
		let imported = require(filePath);
		const command = imported.default || imported;
		if ('data' in command && 'execute' in command) {
			client.commands.set(command.data.name, command);
			loadedCommands.push(command.data.name);
		} else {
			// Purple + yellow for warning
			const purple = '\x1b[38;2;187;51;255m';
			const yellow = '\x1b[33m';
			const reset = '\x1b[0m';
			console.log(`${purple}[${yellow}WARNING${purple}]${reset} The command at ${purple}${filePath}${reset} is missing a required "data" or "execute" property.`);
		}
	}
}
asciiPanel('Discord Bot Status', [
	'Loaded Commands:',
	...loadedCommands.map(cmd => `• /${cmd}`),
	'',
	'Bot is starting...'
]);


const eventsPath: string = path.join(__dirname, 'events');
const eventFiles: string[] = fs.readdirSync(eventsPath).filter(file => file.endsWith('.ts'));

for (const file of eventFiles) {
	const filePath: string = path.join(eventsPath, file);
	// Support both CommonJS and ESModule default exports
	let imported = require(filePath);
	const event = imported.default || imported;
	if (event.once) {
		client.once(event.name, (...args) => event.execute(...args));
	} else {
		client.on(event.name, (...args) => event.execute(...args));
	}
}
client.on('guildMemberRemove', async (member) => {
    // Define the channel ID where the leave message should be sent
    const leaveChannelId = '1397002280787644557'; // Replace with your channel ID
	console.log(member)
    // Fetch the channel
    const channel = member.guild.channels.cache.get(leaveChannelId);
    if (!channel || !channel.isTextBased()) return;

    // Create an embed message
    const embed = {
        color: 0xf87171, // Modern red color
        title: '👋 Goodbye',
        description: `**${member.displayName}** has left the server. We'll miss you! 😢`,
        thumbnail: {
			url: member.user.displayAvatarURL({ extension: 'png' }),
        },
        fields: [
            {
                name: '👤 Member',
                value: member.user.tag,
                inline: true,
            },
            {
                name: '📅 Left On',
                value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
                inline: true,
            },
            {
                name: '👥 Member Count',
                value: `${member.guild.memberCount}`,
                inline: true,
            }
        ],
        footer: {
            text: 'Thanks for being part of our community!',
            iconURL: member.guild.iconURL({ extension: 'png' }) || undefined
        },
        timestamp: new Date().toISOString()
    };

    // Send the embed message to the channel
    await channel.send({ embeds: [embed] });

    // Log the event
    asciiPanel('Member Left', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    
    await logger.logMemberLeave(member.id, member.guild.id, member.user.tag);
});

client.on('guildMemberAdd', async (member) => {
    // Define the channel ID where the welcome message should be sent
    const welcomeChannelId = '1397002239243194460'; // Replace with your channel ID
	console.log(member)
    // Fetch the channel
    const channel = member.guild.channels.cache.get(welcomeChannelId);
    if (!channel || !channel.isTextBased()) return;

    // Create an embed message
    const embed = {
        color: 0x6366f1, // Modern indigo
        title: '🎉 Welcome!',
        description: `Hey **${member.displayName}**! Welcome to **${member.guild.name}**! 🚀`,
        thumbnail: {
            url: member.user.displayAvatarURL({ extension: 'png' }),
        },
        fields: [
            {
                name: '👤 Member',
                value: `<@${member.id}>`,
                inline: true,
            },
            {
                name: '📅 Joined',
                value: `<t:${Math.floor(member.joinedTimestamp! / 1000)}:R>`,
                inline: true,
            },
            {
                name: '👥 Member Count',
                value: `${member.guild.memberCount}`,
                inline: true,
            }
        ],
        footer: {
            text: 'Hope you enjoy your stay!',
            iconURL: member.guild.iconURL({ extension: 'png' }) || undefined
        },
        timestamp: new Date().toISOString()
    };

    // Send the embed message to the channel
    await channel.send({ embeds: [embed] });

    // Log the event
    asciiPanel('Member Joined', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    
    await logger.logMemberJoin(member.id, member.guild.id, member.user.tag);
});
client.on('interactionCreate', async (interaction) => {
	if (!interaction.isChatInputCommand()) return;
	
	asciiPanel('Command Used', [
		`User: ${interaction.user.tag}`,
		`Command: /${interaction.commandName}`,
		`Guild: ${interaction.guild?.name || 'DM'}`
	], true);
	
	await logger.logCommand(
		interaction.user.id,
		interaction.commandName,
		interaction.guild?.id,
		interaction.channelId
	);
});

client.on('guildMemberAdd', member => {
	asciiPanel('Member Joined', [
		`User: ${member.user.tag}`,
		`Guild: ${member.guild.name}`
	], true);
	// Logging is handled in the main guildMemberAdd event above
});

client.on('guildMemberRemove', member => {
	asciiPanel('Member Left', [
		`User: ${member.user.tag}`,
		`Guild: ${member.guild.name}`
	], true);
	// Logging is handled in the main guildMemberRemove event above
});

client.on('guildMemberUpdate', async (oldMember, newMember) => {
	// Role changes
	const oldRoles = new Set(oldMember.roles.cache.map(r => r.id));
	const newRoles = new Set(newMember.roles.cache.map(r => r.id));
	const added = [...newRoles].filter(x => !oldRoles.has(x));
	const removed = [...oldRoles].filter(x => !newRoles.has(x));
	if (added.length || removed.length) {
		asciiPanel('Role Update', [
			`User: ${newMember.user.tag}`,
			`Added: ${added.join(', ') || 'None'}`,
			`Removed: ${removed.join(', ') || 'None'}`
		], true);
		
		await logger.logRoleUpdate(
			newMember.id,
			newMember.guild.id,
			newMember.user.tag,
			added,
			removed
		);
	}
});

client.login(token);
