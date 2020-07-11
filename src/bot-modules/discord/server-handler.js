/**
 * Server Handler: Discord
 * By: AlfaStorm
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const Template = Tools('html-template');

const mainTemplate = new Template(Path.resolve(__dirname, 'template.html'));

exports.setup = function (App) {
    /* Permissions */
    App.server.setPermission('discord', 'Permission for changing discord bot configuration');

    /* Menu Options */
    App.server.setMenuOption('discord', 'Discord&nbsp;Bot', '/discord/', 'discord', 2);

    /* Handlers */
    App.server.setHandler('discord', (context, parts) => {
        if (!context.user || !context.user.can('discord')) {
            context.endWith403();
            return;
        }

        const config = App.config.modules.discord;
        const mod = App.modules.discord.system;

        let ok = null, error = null;
        if (context.post.edit) {
            let room = context.post.room || '';
            let token = context.post.token || '';
            let status = context.post.status || '';
            let enabled = !!context.post.enabled;

            if (isNaN(room)) {
                error = "Invalid room";
            } else {
                config.room = room;
                config.token = token;
                config.status = status;
                config.enabled = enabled;

                App.saveConfig();
                App.logServerAction(context.user.id, "Edit discord configuration");

                if (enabled) {
                    mod.createApp();
                }

                ok = "Discord bot configuration saved";
            }
        }

        let htmlVars = {};

        htmlVars.room = config.room;
        htmlVars.token = config.token;
        htmlVars.status = config.status;
        htmlVars.enabled = (config.enabled ? ' checked="checked"' : '');

        htmlVars.request_result = (ok ? 'ok-msg' : (error ? 'error-msg' : ''));
        htmlVars.request_msg = (ok ? ok : (error || ""));

        context.endWithWebPage(mainTemplate.make(htmlVars), { title: "Discord Bot - Showdown ChatBot" });
    });
};
