import { ChatInputCommandInteraction, GuildMember, PermissionsBitField } from 'discord.js';

/**
 * Checks if a user has Administrator permission or a role named "Moderator"
 * @param interaction The command interaction
 * @returns true if user has permissions, false otherwise
 */
export function checkAdminOrModPermission(interaction: ChatInputCommandInteraction): boolean {
    if (!interaction.guild || !interaction.member) return false;
    
    const member = interaction.member as GuildMember;
    
    // Check for Administrator permission
    if (member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return true;
    }
    
    // Check for Moderator role (case-insensitive)
    const hasModeratorRole = member.roles.cache.some(role => 
        role.name.toLowerCase() === 'moderator'
    );
    
    return hasModeratorRole;
}

/**
 * Sends a permission denied message
 * @param interaction The command interaction
 */
export async function sendPermissionDenied(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.reply({
        content: '❌ You need Administrator permission or the Moderator role to use this command!',
        ephemeral: true
    });
}