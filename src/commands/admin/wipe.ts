import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';

export default {
    data: new SlashCommandBuilder()
        .setName('wipe')
        .setDescription('Remove all roles and reset nickname of a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to wipe')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for wiping the user')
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

            // Check if user is trying to wipe themselves
            if (user.id === interaction.user.id) {
                return await interaction.reply({
                    content: '❌ You cannot wipe yourself!',
                    ephemeral: true
                });
            }

            // Check role hierarchy
            const memberToWipe = member as GuildMember;
            const executor = interaction.member as GuildMember;
            
            if (memberToWipe.roles.highest.position >= executor.roles.highest.position) {
                return await interaction.reply({
                    content: '❌ You cannot wipe someone with an equal or higher role!',
                    ephemeral: true
                });
            }

            // Remove all roles except @everyone
            const rolesToRemove = memberToWipe.roles.cache.filter(role => role.name !== '@everyone');
            await memberToWipe.roles.remove(rolesToRemove, `Wiped by ${interaction.user.tag}: ${reason}`);

            // Reset nickname
            if (memberToWipe.nickname) {
                await memberToWipe.setNickname(null, `Wiped by ${interaction.user.tag}: ${reason}`);
            }

            await interaction.reply({
                content: `✅ **${user.tag}** has been wiped!\n**Reason:** ${reason}\n**Removed ${rolesToRemove.size} roles and reset nickname.**`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Wipe command error:', error);
            await interaction.reply({
                content: '❌ Failed to wipe user. Make sure the bot has permission to manage roles and nicknames.',
                ephemeral: true
            });
        }
    },
};