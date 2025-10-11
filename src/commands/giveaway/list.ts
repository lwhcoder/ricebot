import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { giveaways, giveawayEntries } from '../../database/schema.js';
import { eq, and, desc } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('giveaway-list')
        .setDescription('List all active giveaways')
        .addBooleanOption(option =>
            option.setName('all')
                .setDescription('Show all giveaways (including ended ones)')
                .setRequired(false)
        ),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const showAll = interaction.options.getBoolean('all') ?? false;

        try {
            let allGiveaways;
            
            if (showAll) {
                allGiveaways = await db.select().from(giveaways)
                    .where(eq(giveaways.guildId, interaction.guildId!))
                    .orderBy(desc(giveaways.createdAt));
            } else {
                allGiveaways = await db.select().from(giveaways)
                    .where(and(
                        eq(giveaways.guildId, interaction.guildId!),
                        eq(giveaways.isActive, true)
                    ))
                    .orderBy(desc(giveaways.createdAt));
            }

            if (allGiveaways.length === 0) {
                return interaction.reply({
                    content: showAll ? '📋 No giveaways found in this server!' : '📋 No active giveaways found!',
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle(showAll ? '📋 All Giveaways' : '🎉 Active Giveaways')
                .setColor(0x6366f1)
                .setDescription(`Found **${allGiveaways.length}** giveaway${allGiveaways.length !== 1 ? 's' : ''}`)
                .setThumbnail(interaction.guild.iconURL({ extension: 'png' }))
                .setTimestamp();

            for (const giveaway of allGiveaways.slice(0, 10)) { // Limit to 10 for embed size
                // Get entry count
                const entryCount = await db.select().from(giveawayEntries)
                    .where(eq(giveawayEntries.giveawayId, giveaway.id));

                const status = giveaway.isActive ? '🟢 Active' : '🔴 Ended';
                const endTime = giveaway.isActive ? 
                    `<t:${Math.floor(giveaway.endsAt.getTime() / 1000)}:R>` : 
                    `<t:${Math.floor(giveaway.endsAt.getTime() / 1000)}:f>`;

                embed.addFields({
                    name: `${giveaway.title} (ID: ${giveaway.id})`,
                    value: `**Prize:** ${giveaway.prize}\n` +
                           `**Status:** ${status}\n` +
                           `**Entries:** ${entryCount.length}\n` +
                           `**Winners:** ${giveaway.winnerCount}\n` +
                           `**Ends:** ${endTime}\n` +
                           `**Host:** <@${giveaway.hostId}>`,
                    inline: true
                });
            }

            if (allGiveaways.length > 10) {
                embed.setFooter({ text: `Showing first 10 of ${allGiveaways.length} giveaways` });
            }

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('Error listing giveaways:', error);
            await interaction.reply({
                content: '❌ An error occurred while fetching giveaways.',
                ephemeral: true
            });
        }
    }
};