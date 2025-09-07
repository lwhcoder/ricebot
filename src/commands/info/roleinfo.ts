import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('roleinfo')
        .setDescription('Displays information about a specific role.')
        .addRoleOption(option =>
            option.setName('role')
                .setDescription('The role to get information about')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const role = interaction.options.getRole('role', true);

        const permissions = typeof role.permissions === 'string'
            ? role.permissions
            : role.permissions.toArray().join(', ');

        await interaction.reply({
            content: `**Role Name:** ${role.name}\n**Role ID:** ${role.id}\n**Permissions:** ${permissions}`,
            ephemeral: true,
        });
    },
};