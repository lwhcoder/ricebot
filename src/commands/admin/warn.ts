import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';
import fs from 'node:fs';
import path from 'node:path';

export default {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(true)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason', true);

        try {
            const member = await interaction.guild?.members.fetch(user.id);
            
            if (!member) {
                return await interaction.reply({
                    content: '❌ User not found in this server!',
                    ephemeral: true
                });
            }

            // Check if user is trying to warn themselves
            if (user.id === interaction.user.id) {
                return await interaction.reply({
                    content: '❌ You cannot warn yourself!',
                    ephemeral: true
                });
            }

            // Load existing warns
            const warnsPath = path.join(__dirname, '../../data/warns/users.json');
            let warnsData: any = {};
            
            if (fs.existsSync(warnsPath)) {
                warnsData = JSON.parse(fs.readFileSync(warnsPath, 'utf8'));
            }

            // Initialize user warns if not exists
            if (!warnsData[user.id]) {
                warnsData[user.id] = [];
            }

            // Add new warn
            const warnData = {
                id: Date.now().toString(),
                reason: reason,
                moderator: interaction.user.tag,
                timestamp: new Date().toISOString()
            };

            warnsData[user.id].push(warnData);

            // Ensure directory exists
            const warnsDir = path.dirname(warnsPath);
            if (!fs.existsSync(warnsDir)) {
                fs.mkdirSync(warnsDir, { recursive: true });
            }

            // Save warns
            fs.writeFileSync(warnsPath, JSON.stringify(warnsData, null, 2));

            const warnCount = warnsData[user.id].length;

            await interaction.reply({
                content: `✅ **${user.tag}** has been warned!\n**Reason:** ${reason}\n**Total Warnings:** ${warnCount}`,
                ephemeral: false
            });

        } catch (error) {
            console.error('Warn command error:', error);
            await interaction.reply({
                content: '❌ Failed to warn user.',
                ephemeral: true
            });
        }
    },
};