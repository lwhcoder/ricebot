import fs from 'node:fs';
import path from 'node:path';
import { Client, Collection, GatewayIntentBits } from 'discord.js';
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

export const logEventToFile = async (eventType: string, data: any) =>{
	const logPath = path.join(__dirname, './data/logs/bot-events-log.json');
	let logs = [];
	try {
		if (fs.existsSync(logPath)) {
			logs = JSON.parse(fs.readFileSync(logPath, 'utf8'));
		}
	} catch (e) { logs = []; }
	logs.push({
		timestamp: new Date().toISOString(),
		event: eventType,
		...data
	});
	fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));
}

const client: CustomClient = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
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
        color: 0xff3333, // Aesthetic red color
        title: 'Goodbye!',
        description: `We're sad to see you go, **${member.user.tag}**. 😢`,
        thumbnail: {
			url: member.user.displayAvatarURL({ extension: 'gif' }),
        },
        fields: [
            {
                name: 'Username',
                value: member.user.tag,
                inline: true,
            },
            {
                name: 'Left On',
                value: `<t:${Math.floor(Date.now() / 1000)}:F>`, // Discord timestamp format
                inline: true,
            },
        ],
        footer: {
            text: 'We hope to see you again!',
        },
    };

    // Send the embed message to the channel
    await channel.send({ embeds: [embed] });

    // Log the event
    asciiPanel('Member Left', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    logEventToFile('member_leave', {
        user: {
            id: member.user.id,
            tag: member.user.tag
        },
        guild: member.guild.name,
        guildId: member.guild.id
    });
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
        color: 0xbb33ff, // Aesthetic purple color
        title: 'Welcome to the Server!',
        description: `Hello, **${member.user.tag}**! We're so glad to have you here! 🎉`,
        thumbnail: {
            url: member.user.displayAvatarURL({ extension: 'gif' }),
        },
        fields: [
            {
                name: 'Username',
                value: member.user.tag,
                inline: true,
            },
            {
                name: 'Join Date',
                value: `<t:${Math.floor(member.joinedTimestamp! / 1000)}:F>`, // Discord timestamp format
                inline: true,
            },
        ],
        footer: {
            text: 'Enjoy your stay!',
        },
    };

    // Send the embed message to the channel
    await channel.send({ embeds: [embed] });

    // Log the event
    asciiPanel('Member Joined', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    logEventToFile('member_join', {
        user: {
            id: member.user.id,
            tag: member.user.tag
        },
        guild: member.guild.name,
        guildId: member.guild.id
    });
});
client.on('interactionCreate', async (interaction) => {
	if (!interaction.isChatInputCommand()) return;
	asciiPanel('Command Used', [
		`User: ${interaction.user.tag}`,
		`Command: /${interaction.commandName}`,
		`Guild: ${interaction.guild?.name || 'DM'}`
	], true);
	logEventToFile('command', {
		user: {
			id: interaction.user.id,
			tag: interaction.user.tag
		},
		command: interaction.commandName,
		guild: interaction.guild?.name || null,
		guildId: interaction.guild?.id || null,
		channelId: interaction.channelId
	});
});

client.on('guildMemberAdd', member => {
	asciiPanel('Member Joined', [
		`User: ${member.user.tag}`,
		`Guild: ${member.guild.name}`
	], true);
	logEventToFile('member_join', {
		user: {
			id: member.user.id,
			tag: member.user.tag
		},
		guild: member.guild.name,
		guildId: member.guild.id
	});
});

client.on('guildMemberRemove', member => {
	asciiPanel('Member Left', [
		`User: ${member.user.tag}`,
		`Guild: ${member.guild.name}`
	], true);
	logEventToFile('member_leave', {
		user: {
			id: member.user.id,
			tag: member.user.tag
		},
		guild: member.guild.name,
		guildId: member.guild.id
	});
});

client.on('guildMemberUpdate', (oldMember, newMember) => {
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
		logEventToFile('role_update', {
			user: {
				id: newMember.user.id,
				tag: newMember.user.tag
			},
			guild: newMember.guild.name,
			guildId: newMember.guild.id,
			addedRoles: added,
			removedRoles: removed
		});
	}
});

client.login(token);
