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
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('help')
        .setDescription('Browse all commands by category with interactive navigation'),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // Load commands from all categories
                const foldersPath = node_path_1.default.join(__dirname, '../');
                const categoryFolders = node_fs_1.default.readdirSync(foldersPath).filter(f => node_fs_1.default.statSync(node_path_1.default.join(foldersPath, f)).isDirectory());
                const categories = [];
                // Category configurations with emojis and descriptions
                const categoryConfig = {
                    info: { emoji: '📊', description: 'Get information about users, server, and bot stats' },
                    fun: { emoji: '🎮', description: 'Entertainment and game commands' },
                    utility: { emoji: '🛠️', description: 'Helpful tools and server management utilities' },
                    admin: { emoji: '👮', description: 'Moderation and administration commands' },
                    server: { emoji: '📝', description: 'Server-specific features and settings' }
                };
                for (const category of categoryFolders) {
                    const commandsPath = node_path_1.default.join(foldersPath, category);
                    const commandFiles = node_fs_1.default.readdirSync(commandsPath).filter(file => file.endsWith('.ts') && !file.includes('-old') && !file.includes('.test.'));
                    const commands = [];
                    for (const file of commandFiles) {
                        const filePath = node_path_1.default.join(commandsPath, file);
                        try {
                            delete require.cache[require.resolve(filePath)];
                            const imported = require(filePath);
                            const command = imported.default || imported;
                            if ('data' in command && command.data.name) {
                                commands.push({
                                    name: command.data.name,
                                    description: command.data.description || 'No description available'
                                });
                            }
                        }
                        catch (error) {
                            console.error(`Error loading command ${file}:`, error);
                        }
                    }
                    if (commands.length > 0) {
                        const config = categoryConfig[category] || { emoji: '📁', description: 'Various commands' };
                        categories.push({
                            name: category,
                            displayName: category.charAt(0).toUpperCase() + category.slice(1),
                            description: config.description,
                            emoji: config.emoji,
                            commands: commands.sort((a, b) => a.name.localeCompare(b.name))
                        });
                    }
                }
                let currentPage = 0; // 0 = overview, 1+ = category pages
                const createOverviewEmbed = () => {
                    var _a;
                    const totalCommands = categories.reduce((sum, cat) => sum + cat.commands.length, 0);
                    const embed = new discord_js_1.EmbedBuilder()
                        .setColor(0x6366f1) // Modern indigo
                        .setTitle('🤖 Bot Commands Help')
                        .setDescription(`Welcome! I have **${totalCommands}** commands across **${categories.length}** categories.\n` +
                        'Use the buttons below to browse each category.')
                        .setThumbnail((_a = interaction.client.user) === null || _a === void 0 ? void 0 : _a.displayAvatarURL({ extension: 'png', size: 256 }))
                        .setFooter({
                        text: `Requested by ${interaction.user.displayName}`,
                        iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                    })
                        .setTimestamp();
                    // Add category overview
                    categories.forEach(category => {
                        embed.addFields({
                            name: `${category.emoji} ${category.displayName}`,
                            value: `${category.description}\n*${category.commands.length} command${category.commands.length !== 1 ? 's' : ''}*`,
                            inline: true
                        });
                    });
                    return embed;
                };
                const createCategoryEmbed = (categoryIndex) => {
                    var _a;
                    const category = categories[categoryIndex];
                    if (!category)
                        return createOverviewEmbed();
                    const embed = new discord_js_1.EmbedBuilder()
                        .setColor(0x6366f1)
                        .setTitle(`${category.emoji} ${category.displayName} Commands`)
                        .setDescription(category.description)
                        .setFooter({
                        text: `Page ${categoryIndex + 1} of ${categories.length} • ${category.commands.length} commands`,
                        iconURL: (_a = interaction.client.user) === null || _a === void 0 ? void 0 : _a.displayAvatarURL({ extension: 'png' })
                    })
                        .setTimestamp();
                    // Group commands for better readability
                    const commandText = category.commands
                        .map(cmd => `**/${cmd.name}**\n*${cmd.description}*`)
                        .join('\n\n');
                    embed.addFields({
                        name: '📋 Available Commands',
                        value: commandText || 'No commands available',
                        inline: false
                    });
                    return embed;
                };
                const createButtons = (currentPage) => {
                    const components = [];
                    // Home button (always visible)
                    components.push(new discord_js_1.ButtonBuilder()
                        .setCustomId('help_home')
                        .setLabel('🏠 Overview')
                        .setStyle(discord_js_1.ButtonStyle.Primary)
                        .setDisabled(currentPage === 0));
                    // Category buttons
                    categories.forEach((category, index) => {
                        components.push(new discord_js_1.ButtonBuilder()
                            .setCustomId(`help_category_${index}`)
                            .setLabel(`${category.emoji} ${category.displayName}`)
                            .setStyle(discord_js_1.ButtonStyle.Secondary)
                            .setDisabled(currentPage === index + 1));
                    });
                    // Split into multiple rows if needed (max 5 buttons per row)
                    const rows = [];
                    for (let i = 0; i < components.length; i += 5) {
                        const row = new discord_js_1.ActionRowBuilder()
                            .addComponents(components.slice(i, i + 5));
                        rows.push(row);
                    }
                    return rows;
                };
                const embed = createOverviewEmbed();
                const buttons = createButtons(currentPage);
                const response = yield interaction.reply({
                    embeds: [embed],
                    components: buttons,
                    ephemeral: true,
                    fetchReply: true
                });
                // Button interaction handler
                const collector = response.createMessageComponentCollector({
                    componentType: discord_js_1.ComponentType.Button,
                    time: 300000 // 5 minutes
                });
                collector.on('collect', (buttonInteraction) => __awaiter(this, void 0, void 0, function* () {
                    if (buttonInteraction.user.id !== interaction.user.id) {
                        return buttonInteraction.reply({
                            content: '❌ Only the command user can navigate the help menu!',
                            ephemeral: true
                        });
                    }
                    try {
                        if (buttonInteraction.customId === 'help_home') {
                            currentPage = 0;
                        }
                        else if (buttonInteraction.customId.startsWith('help_category_')) {
                            const categoryIndex = parseInt(buttonInteraction.customId.split('_')[2]);
                            currentPage = categoryIndex + 1;
                        }
                        const newEmbed = currentPage === 0
                            ? createOverviewEmbed()
                            : createCategoryEmbed(currentPage - 1);
                        const newButtons = createButtons(currentPage);
                        yield buttonInteraction.update({
                            embeds: [newEmbed],
                            components: newButtons
                        });
                    }
                    catch (error) {
                        console.error('Error handling help button interaction:', error);
                        yield buttonInteraction.reply({
                            content: '❌ An error occurred while updating the help menu.',
                            ephemeral: true
                        });
                    }
                }));
                collector.on('end', () => __awaiter(this, void 0, void 0, function* () {
                    try {
                        // Disable all buttons when collector expires
                        const disabledButtons = createButtons(currentPage).map(row => new discord_js_1.ActionRowBuilder()
                            .addComponents(...row.components.map(button => discord_js_1.ButtonBuilder.from(button).setDisabled(true))));
                        yield response.edit({ components: disabledButtons });
                    }
                    catch (error) {
                        // Ignore errors when editing expired interactions
                    }
                }));
            }
            catch (error) {
                console.error('Error in help command:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while loading the help menu. Please try again later.',
                    ephemeral: true
                });
            }
        });
    },
};
