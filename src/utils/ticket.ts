import { db } from '../database/index.js';
import { tickets } from '../database/schema.js';
import { eq } from 'drizzle-orm';
import { ModalSubmitInteraction, EmbedBuilder, ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export class TicketManager {
    static async handleTicketModal(interaction: ModalSubmitInteraction) {
        if (!interaction.guild) return;

        const subject = interaction.fields.getTextInputValue('ticket_subject');
        const description = interaction.fields.getTextInputValue('ticket_description');
        const priority = interaction.fields.getTextInputValue('ticket_priority').toLowerCase() || 'normal';
        const contact = interaction.fields.getTextInputValue('ticket_contact') || null;

        // Validate priority
        const validPriorities = ['low', 'normal', 'high', 'urgent'];
        const finalPriority = validPriorities.includes(priority) ? priority : 'normal';

        try {
            // Create ticket channel
            const ticketCategory = interaction.guild.channels.cache.find(ch => 
                ch.type === ChannelType.GuildCategory && 
                (ch.name.toLowerCase().includes('ticket') || ch.name.toLowerCase().includes('support'))
            );

            const ticketChannel = await interaction.guild.channels.create({
                name: `ticket-${interaction.user.username}-${Date.now().toString().slice(-4)}`,
                type: ChannelType.GuildText,
                parent: ticketCategory?.id,
                permissionOverwrites: [
                    {
                        id: interaction.guild.id,
                        deny: [PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: interaction.user.id,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.ReadMessageHistory
                        ]
                    }
                ]
            });

            // Full description with contact info
            let fullDescription = description;
            if (contact) {
                fullDescription += `\n\n**Contact Information:** ${contact}`;
            }

            // Save to database
            const ticket = await db.insert(tickets).values({
                guildId: interaction.guildId!,
                userId: interaction.user.id,
                channelId: ticketChannel.id,
                categoryId: ticketCategory?.id || null,
                subject,
                description: fullDescription,
                priority: finalPriority,
                status: 'open'
            }).returning();

            const ticketId = ticket[0].id;

            // Create ticket embed
            const embed = new EmbedBuilder()
                .setTitle(`🎫 Support Ticket #${ticketId}`)
                .setColor(this.getPriorityColor(finalPriority))
                .addFields(
                    { name: '📝 Subject', value: subject, inline: false },
                    { name: '📄 Description', value: description.substring(0, 1000) + (description.length > 1000 ? '...' : ''), inline: false },
                    { name: '⚡ Priority', value: finalPriority.toUpperCase(), inline: true },
                    { name: '👤 Created By', value: `<@${interaction.user.id}>`, inline: true },
                    { name: '📊 Status', value: 'Open', inline: true },
                    { name: '⏰ Created', value: `<t:${Math.floor(Date.now() / 1000)}:f>`, inline: true }
                )
                .setThumbnail(interaction.user.displayAvatarURL({ extension: 'png' }))
                .setFooter({ 
                    text: `Ticket ID: ${ticketId}`,
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                .setTimestamp();

            if (contact) {
                embed.addFields({ name: '📞 Contact Info', value: contact, inline: false });
            }

            // Create action buttons
            const actionRow = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`ticket_claim_${ticketId}`)
                        .setLabel('🙋 Claim Ticket')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId(`ticket_close_${ticketId}`)
                        .setLabel('🔒 Close Ticket')
                        .setStyle(ButtonStyle.Danger)
                );

            // Send initial message in ticket channel
            await ticketChannel.send({
                content: `<@${interaction.user.id}> Welcome to your support ticket! A staff member will be with you shortly.`,
                embeds: [embed],
                components: [actionRow]
            });

            // Send instructions
            const instructionsEmbed = new EmbedBuilder()
                .setTitle('📋 Ticket Instructions')
                .setColor(0x6366f1)
                .setDescription(
                    '• Please provide as much detail as possible about your issue\n' +
                    '• Be patient while waiting for a response\n' +
                    '• Use `/ticket-close` to close this ticket when resolved\n' +
                    '• Staff can claim this ticket using the button above'
                );

            await ticketChannel.send({ embeds: [instructionsEmbed] });

            await interaction.reply({
                content: `✅ Support ticket #${ticketId} has been created! Please check ${ticketChannel}.`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Error creating ticket:', error);
            await interaction.reply({
                content: '❌ An error occurred while creating your ticket. Please try again.',
                ephemeral: true
            });
        }
    }

    static async handleTicketClaim(interaction: any, ticketId: number) {
        if (!interaction.guild) return;

        try {
            // Update ticket in database
            await db.update(tickets)
                .set({
                    status: 'claimed',
                    claimedBy: interaction.user.id,
                    claimedAt: new Date(),
                    updatedAt: new Date()
                })
                .where(eq(tickets.id, ticketId));

            const embed = new EmbedBuilder()
                .setTitle('✅ Ticket Claimed')
                .setColor(0x10b981)
                .setDescription(`This ticket has been claimed by <@${interaction.user.id}>.`)
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error claiming ticket:', error);
            await interaction.reply({
                content: '❌ An error occurred while claiming the ticket.',
                ephemeral: true
            });
        }
    }

    private static getPriorityColor(priority: string): number {
        switch (priority) {
            case 'low': return 0x10b981; // Green
            case 'normal': return 0x6366f1; // Blue
            case 'high': return 0xf59e0b; // Amber
            case 'urgent': return 0xef4444; // Red
            default: return 0x6366f1;
        }
    }
}