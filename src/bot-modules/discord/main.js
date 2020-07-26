/*
 * Bot Module: Discord
 * By: AlfaStorm
 */

'use strict';

const Text = Tools('text');
const Discord = require('discord.js');
let client = new Discord.Client();

exports.setup = function (App) {
    if (!App.config.modules.discord) {
        App.config.modules.discord = {
            room: '',
            token: '',
            status: '',
            enabled: false,
            mainroom: '',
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
            client.login(config.token);
            client.on("ready", () => {
                console.log('Connected to Discord as ' + client.user.tag + '.');
                client.user.setActivity(config.status);
            });
            this.running = true;
        }
    }

    exports.messageRoom = function (message) {
        let config = App.config.modules.discord;
        let channel = [];
        channel.push(config.room.toString());
        client.channels.cache.get(channel[0]).send(message);
    };

    const DiscordMod = new DiscordModule();

    const updates = DiscordMod.updates;

    if (App.config.modules.discord.enabled) {
        DiscordMod.createApp();
    }

    return DiscordMod;
};
