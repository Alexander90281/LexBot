/*
 * Bot Module: Discord
 * By: AlfaStorm
 */

'use strict';

const Discord = require('discord.js');
let client = new Discord.Client();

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
            client.login(config.token);
            client.on("ready", () => {
                console.log('Connected to Discord as ' + client.user.tag + '.');
                client.user.setActivity(config.status);
            });
            this.running = true;
        }
    }

    exports.messageRoom = function (message, location) {
        let config = App.config.modules.discord;
        let channel = [];
        if (location === 'room') channel.push(config.room.toString());
        if (location === 'notif') channel.push(config.notif.toString());
        if (location === 'staff') channel.push(config.staff.toString());
        client.channels.cache.get(channel[0]).send(message);
    };

    const DiscordMod = new DiscordModule();

    if (App.config.modules.discord.enabled) {
        DiscordMod.createApp();
    }

    return DiscordMod;
};
