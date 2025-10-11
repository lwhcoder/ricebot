import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { giveaways, giveawayEntries } from '../../database/schema.js';
import { eq, and } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('giveaway-end')
        .setDescription('End a giveaway early')
        .addStringOption(option =>
            option.setName('giveaway_id')
                .setDescription('The ID of the giveaway to end')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const giveawayId = interaction.options.getString('giveaway_id', true);

        try {
            // Find the giveaway
            const giveaway = await db.select().from(giveaways)
                .where(and(
                    eq(giveaways.id, parseInt(giveawayId)),
                    eq(giveaways.guildId, interaction.guildId!),
                    eq(giveaways.isActive, true)
                ))
                .limit(1);

            if (giveaway.length === 0) {
                return interaction.reply({
                    content: '❌ Giveaway not found or already ended!',
                    ephemeral: true
                });
            }

            const giveawayData = giveaway[0];

            // Check if user is the host or has manage permissions
            if (giveawayData.hostId !== interaction.user.id && 
                !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
                return interaction.reply({
                    content: '❌ You can only end giveaways you created!',
                    ephemeral: true
                });
            }

            // Get all entries
            const entries = await db.select().from(giveawayEntries)
                .where(eq(giveawayEntries.giveawayId, giveawayData.id));

            if (entries.length === 0) {
                // Mark as ended
                await db.update(giveaways)
                    .set({ isActive: false })
                    .where(eq(giveaways.id, giveawayData.id));

                return interaction.reply({
                    content: `❌ Giveaway "${giveawayData.title}" ended with no entries!`,
                    ephemeral: true
                });
            }

            // Select winners
            const shuffled = [...entries].sort(() => Math.random() - 0.5);
            const winners = shuffled.slice(0, Math.min(giveawayData.winnerCount, entries.length));

            // Mark giveaway as ended
            await db.update(giveaways)
                .set({ isActive: false })
                .where(eq(giveaways.id, giveawayData.id));

            // Create results embed
            const resultsEmbed = new EmbedBuilder()
                .setTitle('🎉 Giveaway Ended!')
                .setColor(0x00FF00)
                .addFields(
                    { name: '🎁 Prize', value: giveawayData.prize, inline: true },
                    { name: '👥 Total Entries', value: entries.length.toString(), inline: true },
                    { name: '🏆 Winners', value: winners.map(w => `<@${w.userId}>`).join('\n') || 'None', inline: false }
                )
                .setTimestamp();

            // Try to update the original message
            try {
                const channel = await interaction.guild.channels.fetch(giveawayData.channelId);
                if (channel?.isTextBased()) {
                    const message = await channel.messages.fetch(giveawayData.messageId);
                    await message.edit({
                        embeds: [resultsEmbed],
                        components: []
                    });
                }
            } catch (error) {
                console.error('Error updating giveaway message:', error);
            }

            await interaction.reply({
                content: `✅ Giveaway "${giveawayData.title}" has been ended manually!`,
                embeds: [resultsEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error ending giveaway:', error);
            await interaction.reply({
                content: '❌ An error occurred while ending the giveaway.',
                ephemeral: true
            });
        }
    }
};