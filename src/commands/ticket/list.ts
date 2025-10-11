import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from '../../database/index.js';
import { tickets } from '../../database/schema.js';
import { eq, and, desc } from 'drizzle-orm';

export default {
    data: new SlashCommandBuilder()
        .setName('ticket-list')
        .setDescription('List all tickets')
        .addStringOption(option =>
            option.setName('status')
                .setDescription('Filter by status')
                .setRequired(false)
                .addChoices(
                    { name: 'Open', value: 'open' },
                    { name: 'Claimed', value: 'claimed' },
                    { name: 'Resolved', value: 'resolved' },
                    { name: 'Closed', value: 'closed' }
                )
        )
        .addStringOption(option =>
            option.setName('priority')
                .setDescription('Filter by priority')
                .setRequired(false)
                .addChoices(
                    { name: 'Low', value: 'low' },
                    { name: 'Normal', value: 'normal' },
                    { name: 'High', value: 'high' },
                    { name: 'Urgent', value: 'urgent' }
                )
        )
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Filter by ticket creator')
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

        const status = interaction.options.getString('status');
        const priority = interaction.options.getString('priority');
        const user = interaction.options.getUser('user');

        try {
            // Build filter conditions
            const conditions = [eq(tickets.guildId, interaction.guildId!)];
            
            if (status) {
                conditions.push(eq(tickets.status, status));
            }
            if (priority) {
                conditions.push(eq(tickets.priority, priority));
            }
            if (user) {
                conditions.push(eq(tickets.userId, user.id));
            }

            const allTickets = await db.select().from(tickets)
                .where(and(...conditions))
                .orderBy(desc(tickets.createdAt))
                .limit(10);

            if (allTickets.length === 0) {
                return interaction.reply({
                    content: '📋 No tickets found with the specified filters.',
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle('🎫 Support Tickets')
                .setColor(0x6366f1)
                .setDescription(`Found **${allTickets.length}** ticket${allTickets.length !== 1 ? 's' : ''}`)
                .setThumbnail(interaction.guild.iconURL({ extension: 'png' }))
                .setTimestamp();

            for (const ticket of allTickets) {
                const statusEmoji = {
                    'open': '🔴',
                    'claimed': '🟡',
                    'resolved': '🟢',
                    'closed': '⚫'
                };

                const priorityEmoji = {
                    'low': '🟢',
                    'normal': '🔵',
                    'high': '🟠',
                    'urgent': '🔴'
                };

                let value = `**Status:** ${statusEmoji[ticket.status as keyof typeof statusEmoji]} ${ticket.status}\n` +
                           `**Priority:** ${priorityEmoji[ticket.priority as keyof typeof priorityEmoji]} ${ticket.priority}\n` +
                           `**Creator:** <@${ticket.userId}>\n` +
                           `**Created:** <t:${Math.floor(ticket.createdAt.getTime() / 1000)}:R>\n`;

                if (ticket.claimedBy) {
                    value += `**Claimed By:** <@${ticket.claimedBy}>\n`;
                }

                if (ticket.status === 'closed' && ticket.closedBy) {
                    value += `**Closed By:** <@${ticket.closedBy}>\n`;
                    if (ticket.closedAt) {
                        value += `**Closed:** <t:${Math.floor(ticket.closedAt.getTime() / 1000)}:R>\n`;
                    }
                }

                // Try to get channel link
                try {
                    const channel = interaction.guild.channels.cache.get(ticket.channelId);
                    if (channel) {
                        value += `**Channel:** <#${ticket.channelId}>\n`;
                    }
                } catch (error) {
                    // Channel might be deleted
                }

                if (ticket.description) {
                    value += `**Description:** ${ticket.description.substring(0, 100)}${ticket.description.length > 100 ? '...' : ''}`;
                }

                embed.addFields({
                    name: `#${ticket.id} - ${ticket.subject}`,
                    value: value,
                    inline: false
                });
            }

            if (allTickets.length === 10) {
                embed.setFooter({ text: 'Showing first 10 results. Use filters to narrow down.' });
            }

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('Error listing tickets:', error);
            await interaction.reply({
                content: '❌ An error occurred while fetching tickets.',
                ephemeral: true
            });
        }
    }
};