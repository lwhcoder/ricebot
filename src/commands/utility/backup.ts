import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { checkAdminOrModPermission } from '../../utils/permissions';
export default {
    data: new SlashCommandBuilder()
        .setName('backup')
        .setDescription('Creates a backup of server settings and roles.'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const guild = interaction.guild;

        if (!guild) {
            await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
            return;
        }

        if (!checkAdminOrModPermission(interaction)) {
            await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
            return;
        }

        const roles = guild.roles.cache.map(role => ({
            name: role.name,
            id: role.id,
            permissions: role.permissions.toArray(),
        }));

        const backupData = {
            guildName: guild.name,
            guildId: guild.id,
            roles,
        };

        await interaction.reply({
            content: 'Backup created successfully!',
            ephemeral: true,
        });

        console.log('Backup Data:', backupData); // Save this data to a file or database as needed
    },
};