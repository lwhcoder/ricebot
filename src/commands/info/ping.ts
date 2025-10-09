import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency and responsiveness'),
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const sent = await interaction.reply({ 
            content: '🏃‍♂️ Calculating ping...', 
            fetchReply: true 
        });
        
        const roundtripLatency = sent.createdTimestamp - interaction.createdTimestamp;
        const websocketLatency = interaction.client.ws.ping;
        
        // Determine connection quality
        let qualityColor = 0x10b981; // Green (excellent)
        let qualityText = 'Excellent';
        let qualityEmoji = '🟢';
        
        if (roundtripLatency > 200 || websocketLatency > 200) {
            qualityColor = 0xf59e0b; // Amber (good)
            qualityText = 'Good';
            qualityEmoji = '🟡';
        }
        
        if (roundtripLatency > 500 || websocketLatency > 500) {
            qualityColor = 0xef4444; // Red (poor)
            qualityText = 'Poor';
            qualityEmoji = '🔴';
        }
        
        const embed = new EmbedBuilder()
            .setColor(qualityColor)
            .setTitle('🏓 Pong!')
            .setDescription('Bot latency information')
            .addFields(
                {
                    name: '📡 Roundtrip Latency',
                    value: `\`${roundtripLatency}ms\``,
                    inline: true
                },
                {
                    name: '💓 WebSocket Ping',
                    value: `\`${websocketLatency}ms\``,
                    inline: true
                },
                {
                    name: '📊 Connection Quality',
                    value: `${qualityEmoji} ${qualityText}`,
                    inline: true
                }
            )
            .setFooter({ 
                text: `Requested by ${interaction.user.displayName}`,
                iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
            })
            .setTimestamp();
        
        await interaction.editReply({ content: '', embeds: [embed] });
    },
};