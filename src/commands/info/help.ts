import { SlashCommandBuilder, CommandInteraction, EmbedBuilder } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';

export default {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Lists all commands by category.'),
    async execute(interaction: CommandInteraction) {
        const foldersPath = path.join(__dirname, '../');
        const categories = fs.readdirSync(foldersPath).filter(f => fs.statSync(path.join(foldersPath, f)).isDirectory());
        let fields = [];
        for (const category of categories) {
            const commandsPath = path.join(foldersPath, category);
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts'));
            let commandList = [];
            for (const file of commandFiles) {
                const filePath = path.join(commandsPath, file);
                let imported = require(filePath);
                const command = imported.default || imported;
                if ('data' in command) {
                    commandList.push(`**/${command.data.name}**: ${command.data.description}`);
                }
            }
            if (commandList.length > 0) {
                fields.push({ name: category.charAt(0).toUpperCase() + category.slice(1), value: commandList.join('\n') });
            }
        }
        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('Help - Command List')
            .setDescription('Here are all available commands grouped by category:')
            .addFields(fields)
            .setTimestamp();
        // Use flags instead of deprecated 'ephemeral' option
        const { MessageFlags } = require('discord.js');
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    },
};
