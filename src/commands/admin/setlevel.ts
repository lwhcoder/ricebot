import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { levelingSystem } from '../../utils/leveling';

export default {
    data: new SlashCommandBuilder()
        .setName('setlevel')
        .setDescription('Set a user\'s level (Admin only)')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to modify')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('level')
                .setDescription('The level to set')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(100)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ content: 'This command can only be used in a server!', ephemeral: true });
        }

        const targetUser = interaction.options.getUser('user', true);
        const newLevel = interaction.options.getInteger('level', true);
        
        const member = interaction.guild.members.cache.get(targetUser.id);
        if (!member) {
            return interaction.reply({ content: 'User not found in this server!', ephemeral: true });
        }

        // Calculate XP for the new level
        const newXP = levelingSystem.calculateXPForLevel(newLevel);
        const updatedUser = levelingSystem.setUserXP(targetUser.id, interaction.guild.id, newXP);

        const embed = new EmbedBuilder()
            .setColor(0x00ff00)
            .setTitle('✅ Level Updated')
            .setDescription(`Successfully updated **${targetUser.tag}**'s level!`)
            .addFields(
                {
                    name: 'New Level',
                    value: `${updatedUser.level}`,
                    inline: true
                },
                {
                    name: 'New XP',
                    value: `${updatedUser.xp.toLocaleString()}`,
                    inline: true
                },
                {
                    name: 'Updated by',
                    value: `${interaction.user.tag}`,
                    inline: true
                }
            )
            .setThumbnail(targetUser.displayAvatarURL({ extension: 'png' }))
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};