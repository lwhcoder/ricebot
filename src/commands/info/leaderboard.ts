import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction } from 'discord.js';
import { levelingSystem } from '../../utils/leveling';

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
            return interaction.reply({ content: 'This command can only be used in a server!', ephemeral: true });
        }

        const page = interaction.options.getInteger('page') || 1;
        const itemsPerPage = 10;
        const startIndex = (page - 1) * itemsPerPage;
        
        const fullLeaderboard = levelingSystem.getLeaderboard(interaction.guild.id, 1000);
        const pageLeaderboard = fullLeaderboard.slice(startIndex, startIndex + itemsPerPage);
        
        if (pageLeaderboard.length === 0) {
            return interaction.reply({ content: 'No users found on this page!', ephemeral: true });
        }

        const totalPages = Math.ceil(fullLeaderboard.length / itemsPerPage);
        
        const embed = new EmbedBuilder()
            .setColor(0xbb33ff)
            .setTitle(`🏆 ${interaction.guild.name} Leaderboard`)
            .setDescription(`**Page ${page} of ${totalPages}**\n*Top ${fullLeaderboard.length} active members*`)
            .setThumbnail(interaction.guild.iconURL({ extension: 'png' }) || '')
            .setTimestamp()
            .setFooter({ 
                text: `Requested by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            });

        let leaderboardText = '';
        
        for (let i = 0; i < pageLeaderboard.length; i++) {
            const userData = pageLeaderboard[i];
            const rank = startIndex + i + 1;
            const user = interaction.guild.members.cache.get(userData.userId);
            
            if (!user) continue;
            
            const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🏅';
            const xpProgress = levelingSystem.getXPToNextLevel(userData.xp);
            
            leaderboardText += `${medal} **#${rank}** ${user.user.tag}\n`;
            leaderboardText += `   ⭐ Level **${userData.level}** • ${userData.xp.toLocaleString()} XP\n`;
            leaderboardText += `   💬 ${userData.totalMessages.toLocaleString()} messages\n\n`;
        }

        embed.addFields({
            name: '📊 Rankings',
            value: leaderboardText || 'No data available',
            inline: false
        });

        // Add user's rank if they're not on current page
        const userRank = fullLeaderboard.findIndex(u => u.userId === interaction.user.id) + 1;
        if (userRank > 0 && (userRank < startIndex + 1 || userRank > startIndex + itemsPerPage)) {
            const userData = levelingSystem.getUserLevel(interaction.user.id, interaction.guild.id);
            embed.addFields({
                name: '📍 Your Rank',
                value: `**#${userRank}** • Level ${userData.level} • ${userData.xp.toLocaleString()} XP`,
                inline: false
            });
        }

        await interaction.reply({ embeds: [embed] });
    }
};