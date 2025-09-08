import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction } from 'discord.js';
import { levelingSystem } from '../../utils/leveling';

export default {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('Check your or someone else\'s level and XP')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check (leave empty for yourself)')
                .setRequired(false)
        ),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ content: 'This command can only be used in a server!', ephemeral: true });
        }

        const targetUser = interaction.options.get('user')?.user || interaction.user;
        const member = interaction.guild.members.cache.get(targetUser.id);
        
        if (!member) {
            return interaction.reply({ content: 'User not found in this server!', ephemeral: true });
        }

        const userLevel = levelingSystem.getUserLevel(targetUser.id, interaction.guild.id);
        const xpProgress = levelingSystem.getXPToNextLevel(userLevel.xp);
        const nextLevelXP = levelingSystem.calculateXPForLevel(userLevel.level + 1);
        
        // Calculate progress bar
        const progressPercent = Math.floor((xpProgress.current / xpProgress.needed) * 100);
        const progressBarLength = 20;
        const filledBars = Math.floor((progressPercent / 100) * progressBarLength);
        const emptyBars = progressBarLength - filledBars;
        const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);

        const embed = new EmbedBuilder()
            .setColor(0xbb33ff)
            .setTitle(`📊 Level Stats for ${targetUser.tag}`)
            .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
            .addFields(
                {
                    name: '🏆 Level',
                    value: `**${userLevel.level}**`,
                    inline: true
                },
                {
                    name: '✨ Total XP',
                    value: `**${userLevel.xp.toLocaleString()}**`,
                    inline: true
                },
                {
                    name: '💬 Messages',
                    value: `**${userLevel.totalMessages.toLocaleString()}**`,
                    inline: true
                },
                {
                    name: '📈 Progress to Next Level',
                    value: `\`${progressBar}\` ${progressPercent}%\n**${xpProgress.current}** / **${xpProgress.needed}** XP\n(*${xpProgress.remaining} XP remaining*)`,
                    inline: false
                }
            )
            .setTimestamp()
            .setFooter({ 
                text: `${targetUser.tag === interaction.user.tag ? 'Your' : targetUser.tag + '\'s'} leveling stats`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            });

        // Add rank information
        const leaderboard = levelingSystem.getLeaderboard(interaction.guild.id, 1000);
        const userRank = leaderboard.findIndex(u => u.userId === targetUser.id) + 1;
        
        if (userRank > 0) {
            embed.addFields({
                name: '🥇 Server Rank',
                value: `**#${userRank}** out of ${leaderboard.length}`,
                inline: true
            });
        }

        await interaction.reply({ embeds: [embed] });
    }
};