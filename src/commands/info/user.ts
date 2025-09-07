import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, EmbedBuilder, User, Guild } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('user')
        .setDescription('Provides information about a user.')
        .addStringOption(option =>
            option.setName('user')
                .setDescription('User ID or tag')
                .setRequired(false)
        ),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const input = interaction.options.getString('user', false) ?? undefined;
        let user: User | null = null;
        let member: GuildMember | null = null;

        const guild = interaction.guild as Guild | null;

        // Try to resolve user by ID or tag
        if (input && guild) {
            // Try by ID
            try {
                member = await guild.members.fetch(input);
                user = member.user;
            } catch {
                // Try by tag
                const found = guild.members.cache.find(m => `${m.user.username}#${m.user.discriminator}` === input);
                if (found) {
                    member = found;
                    user = found.user;
                }
            }
        }

        // If not found in guild, try to fetch user globally
        if (!user && input) {
            try {
                user = await interaction.client.users.fetch(input);
            } catch {
                // Try to find by tag in user cache
                const found = interaction.client.users.cache.find(u => `${u.username}#${u.discriminator}` === input);
                if (found) user = found;
            }
        }

        // Default to the command user
        if (!user) {
            user = interaction.user;
            member = interaction.member as GuildMember;
        } else if (!member && guild) {
            // Try to fetch member if user is found but not member
            try {
                member = await guild.members.fetch(user.id);
            } catch {
                member = null;
            }
        }

        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('User Information')
            .setThumbnail(user.displayAvatarURL())
            .addFields(
                { name: 'Username', value: `${user.username}#${user.discriminator}`, inline: true },
                { name: 'User ID', value: user.id, inline: true },
                { name: 'Joined Server', value: member?.joinedAt ? `<t:${Math.floor(member.joinedAt.getTime()/1000)}:F>` : 'Not in server', inline: true }
            )
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};