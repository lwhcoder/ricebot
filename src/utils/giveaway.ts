import { db } from '../database/index.js';
import { giveaways, giveawayEntries } from '../database/schema.js';
import { eq, and } from 'drizzle-orm';
import { ButtonInteraction, EmbedBuilder } from 'discord.js';

export class GiveawayManager {
    static async handleGiveawayEntry(interaction: ButtonInteraction) {
        if (!interaction.guild) return;

        const messageId = interaction.message.id;

        try {
            // Find the giveaway
            const giveaway = await db.select().from(giveaways)
                .where(and(
                    eq(giveaways.messageId, messageId),
                    eq(giveaways.isActive, true)
                ))
                .limit(1);

            if (giveaway.length === 0) {
                return interaction.reply({
                    content: '❌ This giveaway is no longer active!',
                    ephemeral: true
                });
            }

            const giveawayData = giveaway[0];

            // Check if giveaway has ended
            if (new Date() > giveawayData.endsAt) {
                return interaction.reply({
                    content: '❌ This giveaway has already ended!',
                    ephemeral: true
                });
            }

            // Check if user already entered
            const existingEntry = await db.select().from(giveawayEntries)
                .where(and(
                    eq(giveawayEntries.giveawayId, giveawayData.id),
                    eq(giveawayEntries.userId, interaction.user.id)
                ))
                .limit(1);

            if (existingEntry.length > 0) {
                return interaction.reply({
                    content: '⚠️ You have already entered this giveaway!',
                    ephemeral: true
                });
            }

            // Check requirements if any
            if (giveawayData.requirements) {
                try {
                    const requirements = JSON.parse(giveawayData.requirements);
                    const member = await interaction.guild.members.fetch(interaction.user.id);

                    // Check account age
                    if (requirements.accountAge) {
                        const accountAge = (Date.now() - interaction.user.createdTimestamp) / (1000 * 60 * 60 * 24);
                        if (accountAge < requirements.accountAge) {
                            return interaction.reply({
                                content: `❌ Your account must be at least ${requirements.accountAge} days old to enter!`,
                                ephemeral: true
                            });
                        }
                    }

                    // Check server join age
                    if (requirements.serverJoinAge && member.joinedTimestamp) {
                        const joinAge = (Date.now() - member.joinedTimestamp) / (1000 * 60 * 60 * 24);
                        if (joinAge < requirements.serverJoinAge) {
                            return interaction.reply({
                                content: `❌ You must be a member for at least ${requirements.serverJoinAge} days to enter!`,
                                ephemeral: true
                            });
                        }
                    }

                    // Check required roles
                    if (requirements.requiredRoles && requirements.requiredRoles.length > 0) {
                        const hasRequiredRole = requirements.requiredRoles.some((roleId: string) => 
                            member.roles.cache.has(roleId)
                        );
                        if (!hasRequiredRole) {
                            return interaction.reply({
                                content: '❌ You do not have the required roles to enter this giveaway!',
                                ephemeral: true
                            });
                        }
                    }

                } catch (error) {
                    console.error('Error checking giveaway requirements:', error);
                }
            }

            // Add entry
            await db.insert(giveawayEntries).values({
                giveawayId: giveawayData.id,
                userId: interaction.user.id
            });

            // Get updated entry count
            const totalEntries = await db.select().from(giveawayEntries)
                .where(eq(giveawayEntries.giveawayId, giveawayData.id));

            // Update the giveaway message
            const embed = EmbedBuilder.from(interaction.message.embeds[0]);
            const fields = embed.data.fields;
            if (fields) {
                const entriesField = fields.find(field => field.name === '📋 Entries');
                if (entriesField) {
                    entriesField.value = totalEntries.length.toString();
                }
            }

            await interaction.message.edit({ embeds: [embed] });

            await interaction.reply({
                content: '🎉 You have successfully entered the giveaway! Good luck!',
                ephemeral: true
            });

        } catch (error) {
            console.error('Error handling giveaway entry:', error);
            await interaction.reply({
                content: '❌ An error occurred while entering the giveaway.',
                ephemeral: true
            });
        }
    }

    static async endGiveaway(giveawayId: number) {
        try {
            const giveaway = await db.select().from(giveaways)
                .where(eq(giveaways.id, giveawayId))
                .limit(1);

            if (giveaway.length === 0) return;

            const giveawayData = giveaway[0];

            // Get all entries
            const entries = await db.select().from(giveawayEntries)
                .where(eq(giveawayEntries.giveawayId, giveawayData.id));

            // Mark as ended
            await db.update(giveaways)
                .set({ isActive: false })
                .where(eq(giveaways.id, giveawayData.id));

            if (entries.length === 0) {
                return; // No entries
            }

            // Select winners
            const shuffled = [...entries].sort(() => Math.random() - 0.5);
            const winners = shuffled.slice(0, Math.min(giveawayData.winnerCount, entries.length));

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

            return { giveawayData, winners, resultsEmbed };

        } catch (error) {
            console.error('Error ending giveaway:', error);
            return null;
        }
    }
}