import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { giveaways } from '../../database/schema.js';

export default {
    data: new SlashCommandBuilder()
        .setName('giveaway-create')
        .setDescription('Create a new giveaway')
        .addStringOption(option =>
            option.setName('prize')
                .setDescription('What is being given away')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('duration')
                .setDescription('Duration in minutes')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(43200) // 30 days max
        )
        .addIntegerOption(option =>
            option.setName('winners')
                .setDescription('Number of winners')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(20)
        )
        .addStringOption(option =>
            option.setName('title')
                .setDescription('Custom title for the giveaway')
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName('description')
                .setDescription('Additional description')
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName('requirements')
                .setDescription('Requirements to enter (JSON format)')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const prize = interaction.options.getString('prize', true);
        const duration = interaction.options.getInteger('duration', true);
        const winners = interaction.options.getInteger('winners') ?? 1;
        const title = interaction.options.getString('title') ?? `🎉 ${prize} Giveaway!`;
        const description = interaction.options.getString('description');
        const requirements = interaction.options.getString('requirements');

        // Validate requirements JSON if provided
        let parsedRequirements = null;
        if (requirements) {
            try {
                parsedRequirements = JSON.parse(requirements);
            } catch (error) {
                return interaction.reply({
                    content: '❌ Invalid requirements format. Please provide valid JSON.',
                    ephemeral: true
                });
            }
        }

        const endsAt = new Date(Date.now() + duration * 60 * 1000);
        const endsTimestamp = Math.floor(endsAt.getTime() / 1000);

        // Create embed
        const embed = new EmbedBuilder()
            .setTitle(title)
            .setColor(0x00FF00)
            .addFields(
                { name: '🎁 Prize', value: prize, inline: true },
                { name: '👥 Winners', value: winners.toString(), inline: true },
                { name: '⏰ Ends', value: `<t:${endsTimestamp}:R>`, inline: true },
                { name: '📋 Entries', value: '0', inline: true }
            )
            .setFooter({ text: 'Click the button below to enter!' })
            .setTimestamp(endsAt);

        if (description) {
            embed.setDescription(description);
        }

        if (parsedRequirements) {
            let reqText = '';
            if (parsedRequirements.minLevel) reqText += `• Minimum level: ${parsedRequirements.minLevel}\n`;
            if (parsedRequirements.requiredRoles) reqText += `• Required roles: ${parsedRequirements.requiredRoles.map((r: string) => `<@&${r}>`).join(', ')}\n`;
            if (parsedRequirements.accountAge) reqText += `• Account age: ${parsedRequirements.accountAge} days\n`;
            if (parsedRequirements.serverJoinAge) reqText += `• Server member for: ${parsedRequirements.serverJoinAge} days\n`;
            
            if (reqText) {
                embed.addFields({ name: '📝 Requirements', value: reqText, inline: false });
            }
        }

        // Create button
        const button = new ButtonBuilder()
            .setCustomId('giveaway_enter')
            .setLabel('🎉 Enter Giveaway')
            .setStyle(ButtonStyle.Primary);

        const row = new ActionRowBuilder<ButtonBuilder>()
            .addComponents(button);

        // Send the giveaway message
        const giveawayMessage = await interaction.reply({
            embeds: [embed],
            components: [row],
            fetchReply: true
        });

        // Save to database
        try {
            await db.insert(giveaways).values({
                guildId: interaction.guildId!,
                channelId: interaction.channelId,
                messageId: giveawayMessage.id,
                hostId: interaction.user.id,
                title,
                description,
                prize,
                winnerCount: winners,
                requirements: requirements || null,
                endsAt: endsAt,
                isActive: true
            });

            console.log(`Giveaway created by ${interaction.user.tag} in ${interaction.guild?.name}`);
        } catch (error) {
            console.error('Error saving giveaway to database:', error);
            await interaction.followUp({
                content: '⚠️ Giveaway created but there was an error saving to database.',
                ephemeral: true
            });
        }
    }
};