import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { levelingSystem } from '../../utils/leveling-new';

export default {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View the server\'s XP leaderboard')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number to view (default: 1)')
                .setRequired(false)
                .setMinValue(1)
        ),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        try {
            const requestedPage = interaction.options.getInteger('page') || 1;
            const itemsPerPage = 10;
            
            const totalCount = await levelingSystem.getLeaderboardCount(interaction.guild.id);
            const totalPages = Math.ceil(totalCount / itemsPerPage);
            
            if (totalCount === 0) {
                return interaction.reply({ 
                    content: '📊 No level data found for this server yet!', 
                    ephemeral: true 
                });
            }

            const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
            const offset = (currentPage - 1) * itemsPerPage;
            
            const leaderboardData = await levelingSystem.getLeaderboard(
                interaction.guild.id, 
                itemsPerPage, 
                offset
            );
            
            const embed = await createLeaderboardEmbed(
                interaction, 
                leaderboardData, 
                currentPage, 
                totalPages, 
                totalCount,
                offset
            );
            
            // Create navigation buttons
            const row = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_${currentPage - 1}`)
                        .setLabel('← Previous')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage <= 1),
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_1`)
                        .setLabel('🏠 First')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(currentPage === 1),
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_${currentPage + 1}`)
                        .setLabel('Next →')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage >= totalPages),
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_${totalPages}`)
                        .setLabel('🏁 Last')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(currentPage === totalPages)
                );

            const response = await interaction.reply({ 
                embeds: [embed], 
                components: totalPages > 1 ? [row] : [],
                fetchReply: true 
            });

            // Handle button interactions
            if (totalPages > 1) {
                const collector = response.createMessageComponentCollector({ 
                    componentType: ComponentType.Button, 
                    time: 300000 // 5 minutes
                });

                collector.on('collect', async (buttonInteraction) => {
                    if (buttonInteraction.user.id !== interaction.user.id) {
                        return buttonInteraction.reply({ 
                            content: '❌ Only the command user can navigate the leaderboard!', 
                            ephemeral: true 
                        });
                    }

                    const newPage = parseInt(buttonInteraction.customId.split('_')[1]);
                    const newOffset = (newPage - 1) * itemsPerPage;
                    
                    const newLeaderboardData = await levelingSystem.getLeaderboard(
                        interaction.guild!.id, 
                        itemsPerPage, 
                        newOffset
                    );
                    
                    const newEmbed = await createLeaderboardEmbed(
                        interaction, 
                        newLeaderboardData, 
                        newPage, 
                        totalPages, 
                        totalCount,
                        newOffset
                    );

                    // Update buttons
                    const newRow = new ActionRowBuilder<ButtonBuilder>()
                        .addComponents(
                            new ButtonBuilder()
                                .setCustomId(`leaderboard_${newPage - 1}`)
                                .setLabel('← Previous')
                                .setStyle(ButtonStyle.Secondary)
                                .setDisabled(newPage <= 1),
                            new ButtonBuilder()
                                .setCustomId(`leaderboard_1`)
                                .setLabel('🏠 First')
                                .setStyle(ButtonStyle.Primary)
                                .setDisabled(newPage === 1),
                            new ButtonBuilder()
                                .setCustomId(`leaderboard_${newPage + 1}`)
                                .setLabel('Next →')
                                .setStyle(ButtonStyle.Secondary)
                                .setDisabled(newPage >= totalPages),
                            new ButtonBuilder()
                                .setCustomId(`leaderboard_${totalPages}`)
                                .setLabel('🏁 Last')
                                .setStyle(ButtonStyle.Primary)
                                .setDisabled(newPage === totalPages)
                        );

                    await buttonInteraction.update({ 
                        embeds: [newEmbed], 
                        components: [newRow] 
                    });
                });

                collector.on('end', async () => {
                    try {
                        // Disable all buttons when collector expires
                        const disabledRow = new ActionRowBuilder<ButtonBuilder>()
                            .addComponents(
                                ...row.components.map(button => 
                                    ButtonBuilder.from(button).setDisabled(true)
                                )
                            );
                        await response.edit({ components: [disabledRow] });
                    } catch (error) {
                        // Ignore errors when editing expired interactions
                    }
                });
            }

        } catch (error) {
            console.error('Error creating leaderboard:', error);
            await interaction.reply({ 
                content: '❌ An error occurred while creating the leaderboard. Please try again later.', 
                ephemeral: true 
            });
        }
    }
};

async function createLeaderboardEmbed(
    interaction: ChatInputCommandInteraction,
    leaderboardData: any[],
    currentPage: number,
    totalPages: number,
    totalCount: number,
    offset: number
) {
    const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle(`🏆 ${interaction.guild!.name} Leaderboard`)
        .setDescription(`**Page ${currentPage} of ${totalPages}** • **${totalCount}** total members`)
        .setThumbnail(interaction.guild!.iconURL({ extension: 'png', size: 256 }))
        .setTimestamp()
        .setFooter({ 
            text: `Requested by ${interaction.user.displayName}`,
            iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
        });

    let leaderboardText = '';
    
    for (let i = 0; i < leaderboardData.length; i++) {
        const userData = leaderboardData[i];
        const rank = offset + i + 1;
        const user = interaction.guild!.members.cache.get(userData.userId);
        
        if (!user) continue;
        
        // Special medals and styling for top ranks
        let rankIcon = '';
        if (rank === 1) rankIcon = '🥇';
        else if (rank === 2) rankIcon = '🥈';
        else if (rank === 3) rankIcon = '🥉';
        else if (rank <= 10) rankIcon = '🏅';
        else rankIcon = '▫️';
        
        const levelDisplay = userData.level >= 100 ? '👑' : '⭐';
        const xpProgress = levelingSystem.getXPToNextLevel(userData.xp);
        
        leaderboardText += `${rankIcon} **#${rank}** ${user.displayName}\n`;
        leaderboardText += `    ${levelDisplay} **Level ${userData.level}** • ${userData.xp.toLocaleString()} XP\n`;
        
        if (userData.level < 100) {
            leaderboardText += `    📈 ${xpProgress.current}/${xpProgress.needed} to next level\n`;
        } else {
            leaderboardText += `    👑 **Max Level Achieved!**\n`;
        }
        
        leaderboardText += `    💬 ${userData.totalMessages.toLocaleString()} messages\n\n`;
    }

    embed.addFields({
        name: '📊 Rankings',
        value: leaderboardText || 'No data available',
        inline: false
    });

    // Add user's current rank if they're not on the current page
    const userRank = await levelingSystem.getUserRank(interaction.user.id, interaction.guild!.id);
    if (userRank > 0 && (userRank < offset + 1 || userRank > offset + leaderboardData.length)) {
        const userData = await levelingSystem.getUserLevel(interaction.user.id, interaction.guild!.id);
        embed.addFields({
            name: '📍 Your Position',
            value: `**#${userRank}** • Level ${userData.level} • ${userData.xp.toLocaleString()} XP`,
            inline: false
        });
    }

    return embed;
}