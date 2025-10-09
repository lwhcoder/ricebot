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
const choices = ['rock', 'paper', 'scissors'];
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('rps')
        .setDescription('Play rock-paper-scissors with the bot.')
        .addStringOption(option => option.setName('choice')
        .setDescription('Your choice: rock, paper, or scissors')
        .setRequired(true)),
    execute(interaction) {
        return __awaiter(this, void 0, void 0, function* () {
            const userChoice = interaction.options.getString('choice', true).toLowerCase();
            const botChoice = choices[Math.floor(Math.random() * choices.length)];
            if (!choices.includes(userChoice)) {
                yield interaction.reply({ content: 'Invalid choice. Please choose rock, paper, or scissors.', ephemeral: true });
                return;
            }
            let result = '';
            if (userChoice === botChoice) {
                result = 'It\'s a tie!';
            }
            else if ((userChoice === 'rock' && botChoice === 'scissors') ||
                (userChoice === 'paper' && botChoice === 'rock') ||
                (userChoice === 'scissors' && botChoice === 'paper')) {
                result = 'You win!';
            }
            else {
                result = 'You lose!';
            }
            yield interaction.reply({ content: `You chose **${userChoice}**. I chose **${botChoice}**. ${result}` });
        });
    },
};
