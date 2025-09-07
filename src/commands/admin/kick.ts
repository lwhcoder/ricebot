import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to kick')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the kick')
                .setRequired(false)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason') || 'No reason provided';

        try {
            const member = await interaction.guild?.members.fetch(user.id);
            
            if (!member) {
                return await interaction.reply({
                    content: '❌ User not found in this server!',
                    ephemeral: true
                });
            }

            // Check if user is trying to kick themselves
            if (user.id === interaction.user.id) {
                return await interaction.reply({
                    content: '❌ You cannot kick yourself!',
                    ephemeral: true
                });
            }

            // Check role hierarchy
            const memberToKick = member as GuildMember;
            const executor = interaction.member as GuildMember;
            
            if (memberToKick.roles.highest.position >= executor.roles.highest.position) {
                return await interaction.reply({
                    content: '❌ You cannot kick someone with an equal or higher role!',
                    ephemeral: true
                });
            }

            await member.kick(`Kicked by ${interaction.user.tag}: ${reason}`);
            
            await interaction.reply({
                content: `✅ **${user.tag}** has been kicked!\n**Reason:** ${reason}`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Kick command error:', error);
            await interaction.reply({
                content: '❌ Failed to kick user. Make sure the bot has permission to kick members.',
                ephemeral: true
            });
        }
    },
};