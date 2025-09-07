import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, PermissionsBitField } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to ban')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the ban')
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

            // Check if user is trying to ban themselves
            if (user.id === interaction.user.id) {
                return await interaction.reply({
                    content: '❌ You cannot ban yourself!',
                    ephemeral: true
                });
            }

            // Check role hierarchy
            const memberToBan = member as GuildMember;
            const executor = interaction.member as GuildMember;
            
            if (memberToBan.roles.highest.position >= executor.roles.highest.position) {
                return await interaction.reply({
                    content: '❌ You cannot ban someone with an equal or higher role!',
                    ephemeral: true
                });
            }

            await member.ban({ reason: `Banned by ${interaction.user.tag}: ${reason}` });
            
            await interaction.reply({
                content: `✅ **${user.tag}** has been banned!\n**Reason:** ${reason}`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Ban command error:', error);
            await interaction.reply({
                content: '❌ Failed to ban user. Make sure the bot has permission to ban members and the user is in the server.',
                ephemeral: true
            });
        }
    },
};