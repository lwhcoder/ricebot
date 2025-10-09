import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction } from 'discord.js';
import { levelingSystem } from '../../utils/leveling-new';

export default {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('View your or someone else\'s level progress')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to check (defaults to yourself)')
                .setRequired(false)
        ),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const targetUser = interaction.options.getUser('user') || interaction.user;
        const member = interaction.guild.members.cache.get(targetUser.id);
        
        if (!member) {
            return interaction.reply({ 
                content: '❌ User not found in this server!', 
                ephemeral: true 
            });
        }

        try {
            const userLevel = await levelingSystem.getUserLevel(targetUser.id, interaction.guild.id);
            const xpProgress = levelingSystem.getXPToNextLevel(userLevel.xp);
            const userRank = await levelingSystem.getUserRank(targetUser.id, interaction.guild.id);
            
            // Create modern progress bar
            const progressPercent = Math.floor((xpProgress.current / xpProgress.needed) * 100);
            const progressBarLength = 15;
            const filledBars = Math.floor((progressPercent / 100) * progressBarLength);
            const emptyBars = progressBarLength - filledBars;
            
            // Use modern Unicode blocks for a sleek progress bar
            const progressBar = '▰'.repeat(filledBars) + '▱'.repeat(emptyBars);
            
            const isViewingSelf = targetUser.id === interaction.user.id;
            
            const embed = new EmbedBuilder()
                .setColor(0x6366f1) // Modern indigo
                .setTitle(`${isViewingSelf ? '📊 Your Level' : `📊 ${member.displayName}'s Level`}`)
                .setThumbnail(targetUser.displayAvatarURL({ extension: 'png', size: 256 }))
                .addFields(
                    {
                        name: '🏆 Current Level',
                        value: `**${userLevel.level}**`,
                        inline: true
                    },
                    {
                        name: '✨ Total XP',
                        value: `**${userLevel.xp.toLocaleString()}**`,
                        inline: true
                    },
                    {
                        name: '🥇 Server Rank',
                        value: userRank > 0 ? `**#${userRank}**` : 'Unranked',
                        inline: true
                    },
                    {
                        name: '📈 Progress to Next Level',
                        value: userLevel.level >= 100 ? 
                            '🎉 **Max Level Reached!**' :
                            `\`${progressBar}\` **${progressPercent}%**\n**${xpProgress.current.toLocaleString()}** / **${xpProgress.needed.toLocaleString()}** XP\n*${xpProgress.remaining.toLocaleString()} XP remaining*`,
                        inline: false
                    },
                    {
                        name: '💬 Messages Sent',
                        value: `**${userLevel.totalMessages.toLocaleString()}**`,
                        inline: true
                    },
                    {
                        name: '⏰ Last Active',
                        value: userLevel.lastMessageTimestamp > 0 ? 
                            `<t:${Math.floor(userLevel.lastMessageTimestamp / 1000)}:R>` : 
                            'Never',
                        inline: true
                    },
                    {
                        name: '⚡ XP per Message',
                        value: userLevel.totalMessages > 0 ? 
                            `**${Math.floor(userLevel.xp / userLevel.totalMessages)}** avg` : 
                            'No data',
                        inline: true
                    }
                )
                .setFooter({ 
                    text: `${isViewingSelf ? 'Keep chatting to level up!' : `${member.displayName}'s stats`} • ${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                .setTimestamp();

            // Add special effects for high levels
            if (userLevel.level >= 50) {
                embed.setColor(0xfbbf24); // Gold for 50+
            }
            if (userLevel.level >= 75) {
                embed.setColor(0xec4899); // Pink for 75+
            }
            if (userLevel.level >= 100) {
                embed.setColor(0x8b5cf6); // Purple for 100+
                embed.setTitle(`${isViewingSelf ? '👑 Your Level' : `👑 ${member.displayName}'s Level`}`);
            }

            await interaction.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Error fetching level data:', error);
            await interaction.reply({ 
                content: '❌ An error occurred while fetching level data. Please try again later.', 
                ephemeral: true 
            });
        }
    }
};