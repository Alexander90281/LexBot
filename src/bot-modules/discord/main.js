/*
 * Bot Module: Discord
 * By: AlfaStorm
 */

'use strict';

const Discord = require('discord.js');
const client = new Discord.Client({ intents: [Discord.GatewayIntentBits.Guilds] });

exports.setup = function (App) {
    if (!App.config.modules.discord) {
        App.config.modules.discord = {
            room: '',
            notif: '',
            staff: '',
            token: '',
            status: '',
            enabled: false,
            mainroom: '',
            site: '',
        };
    }

    class DiscordModule {
        constructor() {
            this.updates = {};
            this.running = false;
        }

        createApp() {
            if (this.running) return;
            let config = App.config.modules.discord;
            client.once(Discord.Events.ClientReady, () => {
                console.log('Connected to Discord as ' + client.user.tag + '.');
                client.user.setActivity(config.status, { type: Discord.ActivityType.Playing });
            });
            this.running = true;
            client.login(config.token).catch(error => {
                console.error('Failed to connect to Discord:', error);
                this.running = false;
            });
        }
    }

    exports.messageRoom = async function (message, location) {
        let config = App.config.modules.discord;
        let channelId;
        if (location === 'room') channelId = config.room.toString();
        if (location === 'notif') channelId = config.notif.toString();
        if (location === 'staff') channelId = config.staff.toString();

        try {
            const channel = client.channels.cache.get(channelId);
            if (!channel || !channel.isTextBased()) {
                throw new Error(`Discord channel for "${location}" is unavailable or not text-based.`);
            }
            await channel.send({ content: message, allowedMentions: { parse: ['roles'] } });
            return true;
        } catch (error) {
            console.error(`Failed to send message to Discord ${location} channel:`, error);
            return false;
        }
    };

    const DiscordMod = new DiscordModule();

    if (App.config.modules.discord.enabled) {
        DiscordMod.createApp();
    }

    return DiscordMod;
};
