/**
 * Server Handler: Discord
 * By: AlfaStorm
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const SubMenu = Tools('submenu');
const Template = Tools('html-template');

const mainTemplate = new Template(Path.resolve(__dirname, 'template.html'));
const mainRoom = new Template(Path.resolve(__dirname, 'mainroom.html'));
const Site = new Template(Path.resolve(__dirname, 'site.html'));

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

        let submenu = new SubMenu("Discord&nbsp;Bot", parts, context, [
            { id: 'discord', title: 'Discord Settings', url: '/discord/', handler: discord },
            { id: 'mainroom', title: 'Mainroom', url: '/discord/mainroom/', handler: mainroom },
            { id: 'site', title: 'Main Site', url: '/discord/site/', handler: site },
        ], 'discord');

        return submenu.run();
    });

    function discord(context, html) {
        const config = App.config.modules.discord;
        const mod = App.modules.discord.system;

        let ok = null, error = null;
        if (context.post.edit) {
            let room = context.post.room || '';
            let notif = context.post.notif || '';
            let staff = context.post.staff || '';
            let token = context.post.token || '';
            let status = context.post.status || '';
            let enabled = !!context.post.enabled;

            if (isNaN(room) || isNaN(notif) || isNaN(staff)) {
                error = "Invalid room";
            } else {
                config.room = room;
                config.notif = notif;
                config.staff = staff;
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
        htmlVars.notif = config.notif;
        htmlVars.staff = config.staff;
        htmlVars.token = config.token;
        htmlVars.status = config.status;
        htmlVars.enabled = (config.enabled ? ' checked="checked"' : '');

        htmlVars.request_result = (ok ? 'ok-msg' : (error ? 'error-msg' : ''));
        htmlVars.request_msg = (ok ? ok : (error || ""));

        html += mainTemplate.make(htmlVars);
        context.endWithWebPage(html, { title: "Discord Bot - Showdown ChatBot" });
    }

    function mainroom(context, html) {
        const config = App.config.modules.discord;
        let ok = null, error = null;
        if (context.post.edit) {
            let mainroom = context.post.mainroom || '';

            config.mainroom = Text.toId(mainroom);

            App.saveConfig();
            App.logServerAction(context.user.id, "Edit mainroom configuration");

            ok = "Mainroom configuration saved";
        }

        let htmlVars = {};

        htmlVars.mainroom = config.mainroom;

        htmlVars.request_result = (ok ? 'ok-msg' : (error ? 'error-msg' : ''));
        htmlVars.request_msg = (ok ? ok : (error || ""));

        html += mainRoom.make(htmlVars);
        context.endWithWebPage(html, { title: "Mainroom - Showdown ChatBot" });
    }

    function site(context, html) {
        const config = App.config.modules.discord;
        let ok = null, error = null;
        if (context.post.edit) {
            let site = context.post.site || '';

            config.site = Text.toId(site);

            App.saveConfig();
            App.logServerAction(context.user.id, "Edit sites configuration");

            ok = "Sites configuration saved";
        }

        let htmlVars = {};

        htmlVars.site = config.site;

        htmlVars.request_result = (ok ? 'ok-msg' : (error ? 'error-msg' : ''));
        htmlVars.request_msg = (ok ? ok : (error || ""));

        html += Site.make(htmlVars);
        context.endWithWebPage(html, { title: "Sites - Showdown ChatBot" });
    }
};
