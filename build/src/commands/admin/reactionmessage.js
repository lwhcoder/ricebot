"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../utils/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('reactionmessage')
        .setDescription('Create a message for reaction roles (Admin only)')
        .addStringOption(option => option.setName('title')
        .setDescription('Title of the reaction role message')
        .setRequired(true)
        .setMaxLength(256))
        .addStringOption(option => option.setName('description')
        .setDescription('Description text for the reaction role message')
        .setRequired(true)
        .setMaxLength(2000))
        .addChannelOption(option => option.setName('channel')
        .setDescription('Channel to send the message (current channel if not specified)')
        .setRequired(false))
        .addStringOption(option => option.setName('color')
        .setDescription('Embed color (hex code like #ff0000)')
        .setRequired(false)
        .setMaxLength(7))
        .addStringOption(option => option.setName('footer')
        .setDescription('Footer text')
        .setRequired(false)
        .setMaxLength(2048))
        .addStringOption(option => option.setName('image')
        .setDescription('Image URL')
        .setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageRoles),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!interaction.guild) {
                return interaction.reply({
                    content: '⚠️ This command can only be used in servers!',
                    ephemeral: true
                });
            }
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                return yield (0, permissions_1.sendPermissionDenied)(interaction);
            }
            const title = interaction.options.getString('title', true);
            const description = interaction.options.getString('description', true);
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const colorString = interaction.options.getString('color');
            const footer = interaction.options.getString('footer');
            const imageUrl = interaction.options.getString('image');
            if (!channel || !channel.isTextBased()) {
                return interaction.reply({
                    content: '❌ Please specify a valid text channel!',
                    ephemeral: true
                });
            }
            try {
                // Parse color
                let color = 0x6366f1; // Default indigo
                if (colorString) {
                    const hexMatch = colorString.match(/^#?([0-9a-fA-F]{6})$/);
                    if (hexMatch) {
                        color = parseInt(hexMatch[1], 16);
                    }
                    else {
                        return interaction.reply({
                            content: '❌ Invalid color format! Please use hex format like #ff0000',
                            ephemeral: true
                        });
                    }
                }
                // Validate image URL
                if (imageUrl) {
                    try {
                        new URL(imageUrl);
                    }
                    catch (_a) {
                        return interaction.reply({
                            content: '❌ Invalid image URL provided!',
                            ephemeral: true
                        });
                    }
                }
                // Create embed
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(color)
                    .setTitle(title)
                    .setDescription(description)
                    .setTimestamp();
                if (footer) {
                    embed.setFooter({
                        text: footer,
                        iconURL: interaction.guild.iconURL({ extension: 'png' }) || undefined
                    });
                }
                if (imageUrl) {
                    embed.setImage(imageUrl);
                }
                // Send the message
                const sentMessage = yield channel.send({ embeds: [embed] });
                // Reply with success and instructions
                const successEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0x10b981) // Green
                    .setTitle('✅ Reaction Role Message Created')
                    .setDescription('Your reaction role message has been sent successfully!')
                    .addFields({
                    name: '📨 Message',
                    value: `[Jump to message](${sentMessage.url})`,
                    inline: true
                }, {
                    name: '📍 Channel',
                    value: `${channel}`,
                    inline: true
                }, {
                    name: '🆔 Message ID',
                    value: `\`${sentMessage.id}\``,
                    inline: true
                }, {
                    name: '📋 Next Steps',
                    value: '1. Use `/reactionroles add` to add reaction roles\n' +
                        '2. Provide the message ID: `' + sentMessage.id + '`\n' +
                        '3. Choose emojis and roles for each reaction',
                    inline: false
                })
                    .setFooter({
                    text: `Created by ${interaction.user.displayName}`,
                    iconURL: interaction.user.displayAvatarURL({ extension: 'png' })
                })
                    .setTimestamp();
                yield interaction.reply({ embeds: [successEmbed], ephemeral: true });
            }
            catch (error) {
                console.error('Error creating reaction message:', error);
                yield interaction.reply({
                    content: '❌ An error occurred while creating the reaction role message.',
                    ephemeral: true
                });
            }
        });
    }
};
