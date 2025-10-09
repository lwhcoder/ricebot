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
        .setName('embed')
        .setDescription('Send a custom embed to a specified channel.')
        .addStringOption(option => option.setName('json')
        .setDescription('The JSON data for the embed')
        .setRequired(true))
        .addChannelOption(option => option.setName('channel')
        .setDescription('The channel to send the embed to')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const jsonInput = interaction.options.getString('json', true);
            const targetChannel = interaction.options.getChannel('channel', true);
            // Check if the target channel is a text channel
            if (!targetChannel.isTextBased()) {
                yield interaction.reply({ content: 'The specified channel is not a text channel.', ephemeral: true });
                return;
            }
            // Check permissions
            if (!(0, permissions_1.checkAdminOrModPermission)(interaction)) {
                yield interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
                return;
            }
            try {
                // Parse the JSON input
                const messageData = JSON.parse(jsonInput);
                // Validate the structure of the JSON
                if (!messageData || typeof messageData !== 'object') {
                    yield interaction.reply({ content: 'Invalid JSON data for the message.', ephemeral: true });
                    return;
                }
                // Extract content, embeds, and attachments
                const { content, embeds, attachments } = messageData;
                // Validate embeds
                if (embeds && !Array.isArray(embeds)) {
                    yield interaction.reply({ content: 'The "embeds" field must be an array.', ephemeral: true });
                    return;
                }
                // Ensure all embed properties are supported
                const validatedEmbeds = embeds === null || embeds === void 0 ? void 0 : embeds.map((embed) => ({
                    title: embed.title || undefined,
                    description: embed.description || undefined,
                    color: embed.color || undefined,
                    fields: embed.fields || undefined,
                    thumbnail: embed.thumbnail ? { url: embed.thumbnail.url } : undefined,
                    image: embed.image ? { url: embed.image.url } : undefined,
                    footer: embed.footer ? { text: embed.footer.text, icon_url: embed.footer.icon_url } : undefined,
                    author: embed.author ? { name: embed.author.name, url: embed.author.url, icon_url: embed.author.icon_url } : undefined,
                    url: embed.url || undefined,
                    timestamp: embed.timestamp || undefined,
                }));
                // Send the message to the specified channel
                yield targetChannel.send({
                    content: content || null,
                    embeds: validatedEmbeds || [],
                    files: attachments || [],
                });
                yield interaction.reply({ content: `Message sent to ${targetChannel.name}.`, ephemeral: true });
            }
            catch (error) {
                console.error(error);
                yield interaction.reply({ content: 'Failed to parse or send the message. Ensure the JSON is valid.', ephemeral: true });
            }
        });
    },
};
