import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChatInputCommandInteraction, ChannelType } from 'discord.js';
import { db } from '../../database/index.js';
import { tickets } from '../../database/schema.js';
import { eq, and } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('ticket-close')
        .setDescription('Close a support ticket')
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for closing the ticket')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    
    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return interaction.reply({ 
                content: '⚠️ This command can only be used in servers!', 
                ephemeral: true 
            });
        }

        const reason = interaction.options.getString('reason') ?? 'No reason provided';

        try {
            // Check if this channel is a ticket
            const ticket = await db.select().from(tickets)
                .where(and(
                    eq(tickets.channelId, interaction.channelId),
                    eq(tickets.guildId, interaction.guildId!)
                ))
                .limit(1);

            if (ticket.length === 0) {
                return interaction.reply({
                    content: '❌ This channel is not a support ticket!',
                    ephemeral: true
                });
            }

            const ticketData = ticket[0];

            // Check if user is the ticket owner or has manage permissions
            if (ticketData.userId !== interaction.user.id && 
                !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
                return interaction.reply({
                    content: '❌ You can only close your own tickets or need Manage Channels permission!',
                    ephemeral: true
                });
            }

            // Update ticket status
            await db.update(tickets)
                .set({
                    status: 'closed',
                    closedBy: interaction.user.id,
                    closedAt: new Date(),
                    updatedAt: new Date()
                })
                .where(eq(tickets.id, ticketData.id));

            // Create closure embed
            const embed = new EmbedBuilder()
                .setTitle('🔒 Ticket Closed')
                .setColor(0x6b7280)
                .addFields(
                    { name: 'Ticket ID', value: `#${ticketData.id}`, inline: true },
                    { name: 'Subject', value: ticketData.subject, inline: true },
                    { name: 'Closed By', value: `<@${interaction.user.id}>`, inline: true },
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Original Creator', value: `<@${ticketData.userId}>`, inline: true },
                    { name: 'Created', value: `<t:${Math.floor(ticketData.createdAt.getTime() / 1000)}:R>`, inline: true }
                )
                .setFooter({ 
                    text: 'This channel will be deleted in 30 seconds',
                    iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

            // Try to notify the ticket creator if they're not the one closing it
            if (ticketData.userId !== interaction.user.id) {
                try {
                    const ticketCreator = await interaction.client.users.fetch(ticketData.userId);
                    const dmEmbed = new EmbedBuilder()
                        .setTitle('🎫 Ticket Closed')
                        .setColor(0x6b7280)
                        .setDescription(`Your ticket has been closed in **${interaction.guild.name}**.`)
                        .addFields(
                            { name: 'Subject', value: ticketData.subject, inline: false },
                            { name: 'Closed By', value: interaction.user.tag, inline: true },
                            { name: 'Reason', value: reason, inline: false }
                        )
                        .setTimestamp();

                    await ticketCreator.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.error('Error sending closure DM:', dmError);
                }
            }

            // Delete the channel after 30 seconds
            setTimeout(async () => {
                try {
                    const channel = interaction.guild?.channels.cache.get(interaction.channelId);
                    if (channel && channel.type === ChannelType.GuildText) {
                        await channel.delete('Ticket closed');
                    }
                } catch (deleteError) {
                    console.error('Error deleting ticket channel:', deleteError);
                }
            }, 30000);

        } catch (error) {
            console.error('Error closing ticket:', error);
            await interaction.reply({
                content: '❌ An error occurred while closing the ticket.',
                ephemeral: true
            });
        }
    }
};