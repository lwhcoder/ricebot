import { Client, Events } from 'discord.js';

interface ReadyEvent {
    name: Events;
    once: boolean;
    execute(client: Client): void;
}

const readyEvent: ReadyEvent = {
    name: Events.ClientReady,
    once: true,
    execute(client: Client): void {
        console.log(`Ready! Logged in as ${client.user?.tag}`);
    },
};


export default readyEvent;