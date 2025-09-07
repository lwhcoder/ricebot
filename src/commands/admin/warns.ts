import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { checkAdminOrModPermission, sendPermissionDenied } from '../../utils/permissions';
import fs from 'node:fs';
import path from 'node:path';

export default {
    data: new SlashCommandBuilder()
        .setName('warns')
        .setDescription('View warnings for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check warnings for')
                .setRequired(true)),
    
    async execute(interaction: ChatInputCommandInteraction) {
        // Check permissions
        if (!checkAdminOrModPermission(interaction)) {
            return await sendPermissionDenied(interaction);
        }

        const user = interaction.options.getUser('user', true);

        try {
            const warnsPath = path.join(__dirname, '../../data/warns/users.json');
            
            if (!fs.existsSync(warnsPath)) {
                return await interaction.reply({
                    content: `✅ **${user.tag}** has no warnings.`,
                    ephemeral: true
                });
            }

            const warnsData = JSON.parse(fs.readFileSync(warnsPath, 'utf8'));
            const userWarns = warnsData[user.id];

            if (!userWarns || userWarns.length === 0) {
                return await interaction.reply({
                    content: `✅ **${user.tag}** has no warnings.`,
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle(`⚠️ Warnings for ${user.tag}`)
                .setColor(0xffa500)
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp();

            userWarns.forEach((warn: any, index: number) => {
                const date = new Date(warn.timestamp).toLocaleDateString();
                embed.addFields({
                    name: `Warning #${index + 1}`,
                    value: `**Reason:** ${warn.reason}\n**Moderator:** ${warn.moderator}\n**Date:** ${date}`,
                    inline: false
                });
            });

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('Warns command error:', error);
            await interaction.reply({
                content: '❌ Failed to retrieve warnings.',
                ephemeral: true
            });
        }
    },
};