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
exports.logEventToFile = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const discord_js_1 = require("discord.js");
const logger_1 = require("./utils/logger");
const token = process.env.BOT_TOKEN;
const asciiPanel = (title, lines, bold = false) => {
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
};
const logEventToFile = (eventType, data) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    // Deprecated - now using SQLite logging
    yield logger_1.logger.logEvent({
        eventType,
        userId: (_a = data.user) === null || _a === void 0 ? void 0 : _a.id,
        guildId: data.guildId,
        channelId: data.channelId,
        data
    });
});
exports.logEventToFile = logEventToFile;
const client = new discord_js_1.Client({
    intents: [
        discord_js_1.GatewayIntentBits.Guilds,
        discord_js_1.GatewayIntentBits.GuildMembers,
        discord_js_1.GatewayIntentBits.GuildMessages,
        discord_js_1.GatewayIntentBits.MessageContent,
        discord_js_1.GatewayIntentBits.GuildMessageReactions
    ]
});
client.commands = new discord_js_1.Collection();
const foldersPath = node_path_1.default.join(__dirname, 'commands');
const commandFolders = node_fs_1.default.readdirSync(foldersPath);
let loadedCommands = [];
for (const folder of commandFolders) {
    const commandsPath = node_path_1.default.join(foldersPath, folder);
    const commandFiles = node_fs_1.default.readdirSync(commandsPath).filter(file => file.endsWith('.ts'));
    for (const file of commandFiles) {
        const filePath = node_path_1.default.join(commandsPath, file);
        // Support both CommonJS and ESModule default exports
        let imported = require(filePath);
        const command = imported.default || imported;
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            loadedCommands.push(command.data.name);
        }
        else {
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
const eventsPath = node_path_1.default.join(__dirname, 'events');
const eventFiles = node_fs_1.default.readdirSync(eventsPath).filter(file => file.endsWith('.ts'));
for (const file of eventFiles) {
    const filePath = node_path_1.default.join(eventsPath, file);
    // Support both CommonJS and ESModule default exports
    let imported = require(filePath);
    const event = imported.default || imported;
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    }
    else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}
client.on('guildMemberRemove', (member) => __awaiter(void 0, void 0, void 0, function* () {
    // Define the channel ID where the leave message should be sent
    const leaveChannelId = '1397002280787644557'; // Replace with your channel ID
    console.log(member);
    // Fetch the channel
    const channel = member.guild.channels.cache.get(leaveChannelId);
    if (!channel || !channel.isTextBased())
        return;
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
    yield channel.send({ embeds: [embed] });
    // Log the event
    asciiPanel('Member Left', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    yield logger_1.logger.logMemberLeave(member.id, member.guild.id, member.user.tag);
}));
client.on('guildMemberAdd', (member) => __awaiter(void 0, void 0, void 0, function* () {
    // Define the channel ID where the welcome message should be sent
    const welcomeChannelId = '1397002239243194460'; // Replace with your channel ID
    console.log(member);
    // Fetch the channel
    const channel = member.guild.channels.cache.get(welcomeChannelId);
    if (!channel || !channel.isTextBased())
        return;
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
                value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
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
    yield channel.send({ embeds: [embed] });
    // Log the event
    asciiPanel('Member Joined', [
        `User: ${member.user.tag}`,
        `Guild: ${member.guild.name}`
    ], true);
    yield logger_1.logger.logMemberJoin(member.id, member.guild.id, member.user.tag);
}));
client.on('interactionCreate', (interaction) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    if (!interaction.isChatInputCommand())
        return;
    asciiPanel('Command Used', [
        `User: ${interaction.user.tag}`,
        `Command: /${interaction.commandName}`,
        `Guild: ${((_a = interaction.guild) === null || _a === void 0 ? void 0 : _a.name) || 'DM'}`
    ], true);
    yield logger_1.logger.logCommand(interaction.user.id, interaction.commandName, (_b = interaction.guild) === null || _b === void 0 ? void 0 : _b.id, interaction.channelId);
}));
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
client.on('guildMemberUpdate', (oldMember, newMember) => __awaiter(void 0, void 0, void 0, function* () {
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
        yield logger_1.logger.logRoleUpdate(newMember.id, newMember.guild.id, newMember.user.tag, added, removed);
    }
}));
client.login(token);
