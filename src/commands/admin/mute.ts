import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Timeout a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to timeout')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('duration')
                .setDescription('Duration in minutes')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(40320)) // Max 28 days
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the timeout')
                .setRequired(false)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const user = interaction.options.getUser('user', true);
        const duration = interaction.options.getInteger('duration', true);
        const reason = interaction.options.getString('reason') || 'No reason provided';

        try {
            const member = await interaction.guild?.members.fetch(user.id);
            
            if (!member) {
                return await interaction.reply({
                    content: '❌ User not found in this server!',
                    ephemeral: true
                });
            }

            // Check if user is trying to mute themselves
            if (user.id === interaction.user.id) {
                return await interaction.reply({
                    content: '❌ You cannot mute yourself!',
                    ephemeral: true
                });
            }

            // Check role hierarchy
            const memberToMute = member as GuildMember;
            const executor = interaction.member as GuildMember;
            
            if (memberToMute.roles.highest.position >= executor.roles.highest.position) {
                return await interaction.reply({
                    content: '❌ You cannot mute someone with an equal or higher role!',
                    ephemeral: true
                });
            }

            const timeoutDuration = duration * 60 * 1000; // Convert minutes to milliseconds
            await member.timeout(timeoutDuration, `Muted by ${interaction.user.tag}: ${reason}`);
            
            await interaction.reply({
                content: `✅ **${user.tag}** has been muted for **${duration} minutes**!\n**Reason:** ${reason}`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Mute command error:', error);
            await interaction.reply({
                content: '❌ Failed to mute user. Make sure the bot has permission to timeout members.',
                ephemeral: true
            });
        }
    },
};