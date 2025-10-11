import { SlashCommandBuilder, CommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';

interface CommandCategory {
    name: string;
    displayName: string;
    description: string;
    emoji: string;
    commands: Array<{ name: string; description: string }>;
}

export default {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Browse all commands by category with interactive navigation'),
    async execute(interaction: CommandInteraction) {
        try {
            // Load commands from all categories
            const foldersPath = path.join(__dirname, '../');
            const categoryFolders = fs.readdirSync(foldersPath).filter(f => 
                fs.statSync(path.join(foldersPath, f)).isDirectory()
            );

            const categories: CommandCategory[] = [];
            
            // Category configurations with emojis and descriptions
            const categoryConfig: Record<string, { emoji: string; description: string }> = {
                info: { emoji: '📊', description: 'Get information about users, server, and bot stats' },
                fun: { emoji: '🎮', description: 'Entertainment and game commands' },
                utility: { emoji: '🛠️', description: 'Helpful tools and server management utilities' },
                admin: { emoji: '👮', description: 'Moderation and administration commands' },
                server: { emoji: '📝', description: 'Server-specific features and settings' },
                giveaway: { emoji: '🎉', description: 'Create and manage giveaways' },
                bug: { emoji: '🐛', description: 'Report and manage bug reports' },
                ticket: { emoji: '🎫', description: 'Support ticket system' }
            };

            for (const category of categoryFolders) {
                const commandsPath = path.join(foldersPath, category);
                const commandFiles = fs.readdirSync(commandsPath).filter(file => 
                    file.endsWith('.ts') && !file.includes('-old') && !file.includes('.test.')
                );
                
                const commands: Array<{ name: string; description: string }> = [];
                
                for (const file of commandFiles) {
                    const filePath = path.join(commandsPath, file);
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
                    } catch (error) {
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
                const totalCommands = categories.reduce((sum, cat) => sum + cat.commands.length, 0);
                
                const embed = new EmbedBuilder()
                    .setColor(0x6366f1) // Modern indigo
                    .setTitle('🤖 Bot Commands Help')
                    .setDescription(
                        `Welcome! I have **${totalCommands}** commands across **${categories.length}** categories.\n` +
                        'Use the buttons below to browse each category.'
                    )
                    .setThumbnail(interaction.client.user?.displayAvatarURL({ extension: 'png', size: 256 }))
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

            const createCategoryEmbed = (categoryIndex: number) => {
                const category = categories[categoryIndex];
                if (!category) return createOverviewEmbed();

                const embed = new EmbedBuilder()
                    .setColor(0x6366f1)
                    .setTitle(`${category.emoji} ${category.displayName} Commands`)
                    .setDescription(category.description)
                    .setFooter({ 
                        text: `Page ${categoryIndex + 1} of ${categories.length} • ${category.commands.length} commands`,
                        iconURL: interaction.client.user?.displayAvatarURL({ extension: 'png' })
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

            const createButtons = (currentPage: number) => {
                const components: ButtonBuilder[] = [];

                // Home button (always visible)
                components.push(
                    new ButtonBuilder()
                        .setCustomId('help_home')
                        .setLabel('🏠 Overview')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(currentPage === 0)
                );

                // Category buttons
                categories.forEach((category, index) => {
                    components.push(
                        new ButtonBuilder()
                            .setCustomId(`help_category_${index}`)
                            .setLabel(`${category.emoji} ${category.displayName}`)
                            .setStyle(ButtonStyle.Secondary)
                            .setDisabled(currentPage === index + 1)
                    );
                });

                // Split into multiple rows if needed (max 5 buttons per row)
                const rows: ActionRowBuilder<ButtonBuilder>[] = [];
                for (let i = 0; i < components.length; i += 5) {
                    const row = new ActionRowBuilder<ButtonBuilder>()
                        .addComponents(components.slice(i, i + 5));
                    rows.push(row);
                }

                return rows;
            };

            const embed = createOverviewEmbed();
            const buttons = createButtons(currentPage);

            const response = await interaction.reply({
                embeds: [embed],
                components: buttons,
                ephemeral: true,
                fetchReply: true
            });

            // Button interaction handler
            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 300000 // 5 minutes
            });

            collector.on('collect', async (buttonInteraction) => {
                if (buttonInteraction.user.id !== interaction.user.id) {
                    return buttonInteraction.reply({
                        content: '❌ Only the command user can navigate the help menu!',
                        ephemeral: true
                    });
                }

                try {
                    if (buttonInteraction.customId === 'help_home') {
                        currentPage = 0;
                    } else if (buttonInteraction.customId.startsWith('help_category_')) {
                        const categoryIndex = parseInt(buttonInteraction.customId.split('_')[2]);
                        currentPage = categoryIndex + 1;
                    }

                    const newEmbed = currentPage === 0 
                        ? createOverviewEmbed() 
                        : createCategoryEmbed(currentPage - 1);
                    const newButtons = createButtons(currentPage);

                    await buttonInteraction.update({
                        embeds: [newEmbed],
                        components: newButtons
                    });
                } catch (error) {
                    console.error('Error handling help button interaction:', error);
                    await buttonInteraction.reply({
                        content: '❌ An error occurred while updating the help menu.',
                        ephemeral: true
                    });
                }
            });

            collector.on('end', async () => {
                try {
                    // Disable all buttons when collector expires
                    const disabledButtons = createButtons(currentPage).map(row =>
                        new ActionRowBuilder<ButtonBuilder>()
                            .addComponents(
                                ...row.components.map(button =>
                                    ButtonBuilder.from(button).setDisabled(true)
                                )
                            )
                    );

                    await response.edit({ components: disabledButtons });
                } catch (error) {
                    // Ignore errors when editing expired interactions
                }
            });

        } catch (error) {
            console.error('Error in help command:', error);
            await interaction.reply({
                content: '❌ An error occurred while loading the help menu. Please try again later.',
                ephemeral: true
            });
        }
    },
};
