/**
 * Commands File: User Profiles
 * Made by: AlfaStorm
 */

'use strict';

const Text = Tools('text');
const Types = Tools('typechart');
const Pkmn = Tools('inexact-pokemon');
const Db = require('origindb')('config/db');
const moment = require('moment');
const Profile = require('./profiles.js');
const Clans = require('../../clans/clan/clan.js');

function pColor(user) {
    let color = Db('profile').get(user, { data: { title: {}, music: {} } }).color;
    if (!color) return '<font>';
    return '<font color="' + color + '">';
}

function showBadges(user) {
    if (Db('userBadges').has(Text.toId(user))) {
        let badges = Db('userBadges').get(Text.toId(user));
        let css = 'border:none; background:none; padding:0;';
        if (typeof badges !== 'undefined' && badges !== null) {
            let output = '<td><div style="float: right; background: rgba(69, 76, 80, 0.4); text-align: center; border-radius: 12px; box-shadow: 0px 0px 5px rgba(0, 0, 0, 0.2) inset; margin: 0px 3px;">';
            output += ' <table style="' + css + '"> <tr>';
            for (let i in badges) {
                if (i !== 0 && i % 5 === 0) output += '</tr> <tr>';
                output += '<td><img src="' + Db('badgeData').get(badges[i]).img + '" height="16" width="16" alt="' + badges[i] + '" title="' + badges[i] + '"></td>';
            }
            output += '</tr> </table></div></td>';
            return output;
        }
    }
    return '';
}

function badgeImg(name, img) {
    return '<img src="' + img + '" title="' + name + '" height="32" width="32">';
}

function capitalizeFirst(str) {
    return str[0].toUpperCase() + str.substring(1);
}

module.exports = {
    badge: 'badges',
    badges: function (App) {
        let roomId = this.room;
        let params;
        let target = this.arg.trim();
        params = target.split(',');
        switch (Text.toId(params[0])) {
            case 'info':
                let [info, badge] = target.split(',').map(p => { return p.trim(); });
                if (!info || !badge) return this.errorReply('Uso: ' + this.token + 'badges info, [badge]');
                if (!Db('badgeData').has(Text.toId(badge))) return this.errorReply('That badge does not exist. ' + this.token + 'badge list to see the existing badges.');
                let data = Db('badgeData').get(Text.toId(badge));
                let disp = badgeImg(capitalizeFirst(Text.toId(badge)), data.img) + ': ' + data.desc;
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
                break;
            case 'list':
                if (!this.can('test', this.room)) return this.replyAccessDenied('test');
                if (!Db('badgeData').keys().length) return this.errorReply('There are currently no badges.');
                let html = '<table>';
                Db('badgeData').keys().forEach(badge => {
                    let data = Db('badgeData').get(badge);
                    html += '<tr><td>' + badgeImg(capitalizeFirst(badge), data.img) + '</td><td>' + capitalizeFirst(badge) + '</td><td>' + data.img + '<td></tr>';
                });
                html += '</table>';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, this.room);
                break;
            case 'add':
            case 'create':
                if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
                let [add, badge1, desc, img] = target.split(',').map(p => { return p.trim(); });
                if (!add || !badge1 || !desc || !img) return this.errorReply('Uso: ' + this.token + 'badges add, [nombre], [descripcion], [link]');
                if (Db('badgeData').has(Text.toId(badge1))) return this.errorReply(capitalizeFirst(Text.toId(badge1)) + ' is already a badge');
                Db('badgeData').set(Text.toId(badge1), { desc: desc, img: img });
                this.reply(this.byIdent.name + ' created the ' + capitalizeFirst(Text.toId(badge1)) + ' badge.');
                this.restrictReply('You created the ' + capitalizeFirst(Text.toId(badge1)) + ' badge');
                break;
            case 'remove':
            case 'delete':
                if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
                let [remove, badge2] = target.split(',').map(p => { return p.trim(); });
                if (!remove || !badge2) return this.errorReply('Uso: ' + this.token + 'badges delete, [nombre]');
                if (!Db('badgeData').has(Text.toId(badge2))) return this.errorReply('That badge does not exist. ' + this.token + 'badge list to see the existing badges.');
                Db('badgeData').delete(Text.toId(badge2));
                let badgedUsers = Db('userBadges').keys().map(curUser => ({ userid: curUser, badges: Db('userBadges').get(curUser) }));
                badgedUsers.forEach(curUser => {
                    let badges = curUser.badges.filter(b => b !== Text.toId(badge2));
                    if (!badges.length) return Db('userBadges').delete(curUser.userid);
                    Db.userBadges.set(curUser.userid, badges);
                });
                this.reply(this.byIdent.name + ' removed the ' + capitalizeFirst(Text.toId(badge2)) + ' badge.');
                this.restrictReply('The ' + capitalizeFirst(Text.toId(badge2)) + ' badge has been removed.');
                break;
            case 'set':
            case 'give':
                if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
                let [give, userid, badge3] = target.split(',').map(p => { return p.trim(); });
                if (!userid || !badge3) return this.errorReply('Uso: ' + this.token + 'badges give, [usuario], [badge]');
                if (!Db('badgeData').has(Text.toId(badge3))) return this.errorReply('That badge does not exist. ' + this.token + 'badge list to see the existing badges.');
                let badges = Db('userBadges').get(Text.toId(userid), []);
                if (badges.includes(Text.toId(badge3))) return this.errorReply(userid + ' already has that badge.');
                badges.push(Text.toId(badge3));
                Db('userBadges').set(Text.toId(userid), badges);
                this.reply(this.byIdent.name + ' given the ' + capitalizeFirst(Text.toId(badge3)) + ' badge to ' + userid + '.');
                this.restrictReply('You have given the ' + Text.toId(badge3) + ' badge to ' + userid);
                let disp1 = 'You have received the ' + Text.toId(badge3) + ' badge!';
                this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp1, this.room);
                break;
            case 'revoke':
            case 'take':
                if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
                let [take, userid1, badge4] = target.split(',').map(p => { return p.trim(); });
                if (!take || !userid1 || !badge4) return this.errorReply('Uso: ' + this.token + 'badges take, [usuario], [badge]');
                if (!Db('userBadges').get(Text.toId(userid1), []).includes(Text.toId(badge4))) return this.errorReply(userid1 + ' does not have that badge.');
                let badges1 = Db('userBadges').get(Text.toId(userid1), []).filter(b => b !== Text.toId(badge4));
                Db('userBadges').set(Text.toId(userid1), badges1);
                this.reply(this.byIdent.name + ' revoked the ' + capitalizeFirst(Text.toId(badge4)) + ' badge from ' + userid1 + '.');
                this.restrictReply('You have removed the ' + Text.toId(badge4) + ' badge from ' + userid1);
                let disp2 = 'You have lost the ' + Text.toId(badge4) + ' badge!';
                this.send('/pmuhtml ' + userid1 + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, this.room);
                break;
            case 'showcase':
            case 'case':
                if (!this.can('test', this.room)) return this.replyAccessDenied('test');
                let [showcase, userid2] = target.split(',').map(p => { return p.trim(); });
                if (!userid2) userid2 = this.byIdent.id;
                if (!Db('badgeData').keys().length) return this.errorReply('There are currently no badges.');
                if (Db('userBadges').get(userid2) === undefined) return this.errorReply('You don\'t have any badges.');
                if (Db('userBadges').get(userid2).length === 0) return this.errorReply('No badges were found.');
                let html1 = '<table>';
                Db('userBadges').get(Text.toId(userid2), []).forEach(badge => {
                    let data = Db('badgeData').get(badge);
                    html1 += '<td>' + badgeImg(capitalizeFirst(badge), data.img) + '</td>';
                });
                html1 += '</table>';
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html1, this.room);
                break;
            default:
                this.reply("No se reconoce el comando. Para ayuda usa " + this.token + "badgehelp.");
        }
    },

    devgive: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'devgive [usuario]');
        let devUsername = Text.toId(target);
        if (devUsername.length > 18) return this.errorReply('Usernames cannot exceed 18 characters.');
        if (Profile.isDev(devUsername)) return this.errorReply(target + ' is already a DEV user.');
        Db('devs').set(devUsername, 1);
        let user = App.userdata.getLastSeen(devUsername);
        if (user) { user = user.name; } else { user = devUsername; }
        let disp = Profile.nameColor(user, true) + ' has been given DEV status.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = 'You have been given DEV status by ' + Profile.nameColor(this.byIdent.name, true) + '.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    devtake: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'devtake [usuario]');
        let devUsername = Text.toId(target);
        if (devUsername.length > 18) return this.errorReply('Usernames cannot exceed 18 characters.');
        if (!Profile.isDev(devUsername)) return this.errorReply(target + 'isn\'t a DEV user.');
        Db('devs').delete(devUsername);
        let user = App.userdata.getLastSeen(devUsername);
        if (user) { user = user.name; } else { user = devUsername; }
        let disp = Profile.nameColor(user, true) + 'has been demoted from DEV status.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = 'You have been demoted from DEV status by ' + Profile.nameColor(this.byIdent.name, true) + '.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    devusers: 'devlist',
    devlist: function (App) {
        if (!Db('devs').keys().length) return this.errorReply('There seems to be no user(s) with DEV status.');
        let display = [];
        Db('devs').keys().forEach(devUser => {
            let user = App.userdata.getLastSeen(devUser);
            if (user) { user = user.name; } else { user = devUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<strong><u><font size="3"><center>DEV Users:</center></font></u></strong>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    vipgive: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'vipgive [usuario]');
        let vipUsername = Text.toId(target);
        if (vipUsername.length > 18) return this.errorReply('Usernames cannot exceed 18 characters.');
        if (Profile.isVIP(vipUsername)) return this.errorReply(target + ' is already a VIP user.');
        Db('vips').set(vipUsername, 1);
        let user = App.userdata.getLastSeen(vipUsername);
        if (user) { user = user.name; } else { user = vipUsername; }
        let disp = Profile.nameColor(vipUsername, true) + ' has been given VIP status.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = 'You have been given VIP status by ' + Profile.nameColor(this.byIdent.name, true) + '.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    viptake: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'viptake [usuario]');
        let vipUsername = Text.toId(target);
        if (vipUsername.length > 18) return this.errorReply('Usernames cannot exceed 18 characters.');
        if (!Profile.isVIP(vipUsername)) return this.errorReply(target + ' isn\'t a VIP user.');
        Db('vips').delete(vipUsername);
        let user = App.userdata.getLastSeen(vipUsername);
        if (user) { user = user.name; } else { user = vipUsername; }
        let disp = Profile.nameColor(user, true) + ' has been demoted from VIP status.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = 'You have been demoted from VIP status by ' + Profile.nameColor(this.byIdent.name, true) + '.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    vipusers: 'viplist',
    viplist: function (App) {
        if (!Db('vips').keys().length) return this.errorReply('There seems to be no user(s) with VIP status.');
        let display = [];
        Db('vips').keys().forEach(vipUser => {
            let user = App.userdata.getLastSeen(vipUser);
            if (user) { user = user.name; } else { user = vipUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<strong><u><font size="3"><center>VIP Users:</center></font></u></strong>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    titleset: 'titlegive',
    titlegive: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let [userid, titleName, color] = target.split(",").map(p => { return p.trim(); });
        if (!color) return this.errorReply('Uso: ' + this.token + 'titlegive [usuario], [titulo], [hex]');
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (color.charAt(0) !== "#") return this.errorReply('The color needs to be a hex starting with "#".');
        profile.data.title.title = titleName;
        profile.data.title.color = color;
        Db('profile').set(userid, profile);
        let user = App.userdata.getLastSeen(userid);
        if (user) { user = user.name; } else { user = userid; }
        let disp = 'You have received a custom title from ' + Profile.nameColor(this.byIdent.name, true) + '.<br />Title: <font color="' + color + '">(<strong>' + titleName + '</strong>)</font><br />Title Hex Color: ' + color;
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let note = this.byIdent.name + ' set a custom title to ' + userid + '\'s profile.';
        this.send('/modnote ' + note, this.room);
        this.restrictReply('Title "' + titleName + '" and color "' + color + '" for ' + userid + '\'s custom title have been set.');
    },

    titledelete: 'titleremove',
    titletake: 'titleremove',
    titleremove: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'titleremove [usuario]');
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!(profile.data.title.title || profile.data.title.color)) return this.errorReply(target + ' doesn\'t have a custom title yet.');
        delete profile.data.title.title;
        delete profile.data.title.color;
        Db('profile').set(userid, profile);
        let disp = Profile.nameColor(this.byIdent.name, true) + ' has removed your custom title.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let note = this.byIdent.name + ' removed ' + target + '\'s custom title.';
        this.send('/modnote ' + note, this.room);
        this.restrictReply(target + '\'s custom title and title color was removed from the bot memory.');
    },

    fcswitchadd: 'fcswitchset',
    fcswitchset: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'fcswitchset [friend code]');
        let fc = target;
        fc = fc.replace(/-/g, "");
        fc = fc.replace(/ /g, "");
        if (isNaN(fc)) {
            return this.errorReply('Your Switch friend code needs to contain only numerical characters (the SW- will be automatically added).');
        }
        if (fc.length < 12) return this.errorReply('Your Switch friend code needs to be 12 digits long.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('switchfc').set(this.byIdent.id, fc);
        return this.restrictReply('Your Switch friend code: ' + fc + ' has been saved to the bot.');
    },

    fcswitchremove: 'fcswitchdelete',
    fcswitchdelete: function (App) {
        let target = this.arg.trim();
        if (!target) {
            if (!Db('switchfc').has(this.byIdent.id)) return this.errorReply('Your friend code isn\'t set.');
            Db.switchfc.remove(this.byIdent.id);
            return this.restrictReply('Your Switch friend code has been deleted from the bot.');
        } else {
            if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
            let userid = Text.toId(target);
            if (!Db('switchfc').has(userid)) return this.errorReply(target + ' hasn\'t set a friend code.');
            Db('switchfc').delete(userid);
            return this.restrictReply(target + '\'s Switch friend code has been deleted from the bot.');
        }
    },

    fcdsadd: 'fcdsset',
    fcdsset: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'fcdsset [friend code]');
        let fc = target;
        fc = fc.replace(/-/g, "");
        fc = fc.replace(/ /g, "");
        if (isNaN(fc)) {
            return this.errorReply('Your friend code needs to contain only numerical characters.');
        }
        if (fc.length < 12) return this.errorReply('Your friend code needs to be 12 digits long.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('friendcode').set(this.byIdent.id, fc);
        return this.restrictReply('Your friend code: ' + fc + ' has been saved to the bot.');
    },

    fcdsremove: 'fcdsdelete',
    fcdsdelete: function (App) {
        let target = this.arg.trim();
        if (!target) {
            if (!Db('friendcode').has(this.byIdent.id)) return this.errorReply('Your friend code isn\'t set.');
            Db('friendcode').delete(this.byIdent.id);
            return this.restrictReply('Your friend code has been deleted from the bot.');
        } else {
            if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
            let userid = Text.toId(target);
            if (!Db('friendcode').has(userid)) return this.errorReply(target + ' hasn\'t set a friend code.');
            Db('friendcode').delete(userid);
            return this.restrictReply(target + '\'s friend code has been deleted from the bot.');
        }
    },

    typeadd: "typeset",
    typeset: function (App) {
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'typeset [type]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let types = Object.keys(Types);
        for (let u = 0; u < types.length; u++) types[u] = Text.toId(types[u]);
        if (types.includes(target)) {
            profile.type = target[0].toUpperCase() + target.substr(1);
            Db('profile').set(this.byIdent.id, profile);
            return this.restrictReply('Your favorite type has been set to "' + profile.type + '".');
        } else {
            return this.errorReply('Not a type. Check your spelling?');
        }
    },

    typeremove: 'typedelete',
    typedelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.type) return this.errorReply('Your profile type hasn\'t been set yet.');
        delete profile.type;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('Your favorite type has been deleted from your profile.');
    },

    pcolorset: 'pcoloradd',
    pcoloradd: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'pcolorset [hex code]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let color = target.trim();
        if (color.charAt(0) !== "#") return this.errorReply('The color needs to be a hex starting with "#".');
        profile.color = color;
        Db('profile').set(this.byIdent.id, profile);
        this.restrictReply('You have set your profile color to "' + color + '".');
    },

    pcolortake: 'pcolorremove',
    pcolordelete: 'pcolorremove',
    pcolorremove: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'pcolortake [usuario]');
        if (!profile.color) return this.errorReply(target + ' does not have a profile color set.');
        delete profile.color;
        Db('profile').set(userid, profile);
        let disp = Profile.nameColor(this.byIdent.name, true) + ' has removed your profile color.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        this.restrictReply('You have removed ' + target + '\'s profile color.');
    },

    bgset: 'setbg',
    setbackground: 'setbg',
    setbg: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let [userid, link] = target.split(",").map(p => { return p.trim(); });
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!link) return this.errorReply('Uso: ' + this.token + 'bgset [usuario], [link]');
        if (![".png", ".gif", ".jpg"].includes(link.slice(-4))) return this.errorReply('Backgrounds must end in an extension like .png, .gif, or .jpg.');
        profile.background = link;
        Db('profile').set(userid, profile);
        let disp = 'This user\'s background has been set as:<br /><img src="' + link + '" height="90" width="100">';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    deletebackground: 'deletebg',
    bgdelete: 'deletebg',
    deletebg: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let targ = Text.toId(target);
        if (!targ) return this.errorReply('Uso: ' + this.token + 'bgdelete [usuario]');
        let profile = Db('profile').get(targ, { data: { title: {}, music: {} } });
        if (!profile.background) return this.errorReply(target + ' doesn\'t have a custom background.');
        delete profile.background;
        Db('profile').set(targ, profile);
        return this.restrictReply(target + (target.endsWith("s") ? '' : 's') + ' custom background was removed.');
    },

    musicadd: 'musicset',
    musicgive: 'musicset',
    musicset: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let [userid, link, title] = target.split(",").map(p => { return p.trim(); });
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!title) return this.errorReply('Uso: ' + this.token + 'musicset [usuario], [link], [titulo de cancion]');
        if (![".mp3", ".mp4", ".m4a"].includes(link.slice(-4))) return this.errorReply('Music links must end in an extension like .mp3, .mp4, or .m4a.');
        profile.data.music.link = link;
        profile.data.music.title = title;
        Db('profile').set(userid, profile);
        let disp = userid + (userid.endsWith("s") ? '' : 's') + ' song has been set.<br /><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="width:100%;"></audio></acronym>';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    musictake: 'musicdelete',
    musicremove: 'musicdelete',
    musicdelete: function (App) {
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        target = Text.toId(target);
        let profile = Db('profile').get(target, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'musictake [usuario]');
        if (!(profile.data.music.link || profile.data.music.title)) return this.errorReply(target + ' does not have any profile music.');
        delete profile.data.music.link;
        delete profile.data.music.title;
        Db('profile').set(target, profile);
        return this.restrictReply('You have removed ' + target + (target.endsWith("s") ? '' : 's') + ' profile music.');
    },

    pokemonadd: 'pokemonset',
    pokemonset: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'pokemonset [Pokemon]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let pkmn = Pkmn.safeResolve(App, target, { pokemon: 1, others: 0 });
        if (pkmn === null) return this.errorReply('Not a Pokemon. Check your spelling?');
        profile.pokemon = pkmn;
        Db('profile').set(this.byIdent.id, profile);
        pkmn = Text.toId(pkmn);
        let disp = 'You have successfully set your favorite Pokemon as <psicon pokemon="' + pkmn + '">';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    pokemondel: 'pokemondelete',
    pokemonremove: 'pokemondelete',
    pokemondelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.pokemon) return this.errorReply('Your favorite Pokemon hasn\'t been set.');
        delete profile.pokemon;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('Your Favorite Pokemon has been deleted from your profile.');
    },

    natureadd: 'natureset',
    natureset: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'natureset [nature]');
        let natures = Object.keys(Pkmn.Natures);
        if (natures.includes(target)) {
            profile.nature = target[0].toUpperCase() + target.substr(1);
            Db('profile').set(this.byIdent.id, profile);
            return this.restrictReply('You have successfully set your nature onto your profile.');
        } else {
            this.errorReply('This is not a nature. Check your spelling?');
        }
    },

    naturetake: 'naturedelete',
    natureremove: 'naturedelete',
    naturedelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.nature) return this.errorReply('Your nature has not been set.');
        delete profile.nature;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('Your nature has been deleted from your profile.');
    },

    genderadd: 'genderset',
    genderset: function (App) {
        let target = this.arg.trim();
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'genderset [gender]');
        let possibleGenders = ["M", "F"];
        target = target.toUpperCase();
        if (target.length > 1) return this.errorReply('Your gender should be either "M" or "F".');
        if (!possibleGenders.includes(target)) return this.errorReply('Your gender should be either "M" or "F".');
        profile.gender = target;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('You have successfully set your gender as "' + target + '".');
    },

    genderremove: 'genderdelete',
    genderdelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.gender) return this.errorReply('Your gender has not been set.');
        delete profile.gender;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('Your gender has been deleted from your profile.');
    },

    discordtagadd: 'discordtagset',
    discordtagset: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'discordtagset [tag]');
        if (isNaN(target.slice(-4)) || target.slice(-5, -4) !== "#") return this.errorReply('Your Discord tag must end with # and four numbers.');
        profile.discord = target;
        Db('profile').set(this.byIdent.id, profile);
        this.restrictReply('Your Discord Tag has been stored as "' + target + '" in our system.');
    },

    discordtagremove: 'discordtagdelete',
    discordtagdelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.discord) return this.errorReply('You do not have your Discord tag set.');
        delete profile.discord;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('You have removed your Discord Tag from the bot.');
    },

    avataradd: 'avatarset',
    avatarset: function (App) {
        let target = this.arg.split(',');;
        if (!target || target.length !== 2) return this.errorReply('Uso: ' + this.token + 'avatarset [normal/custom], [avatar]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        target[0] = target[0].trim();
        target[1] = target[1].trim();
        if (target[0] === 'custom') {
            if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
            if (![".png", ".gif", ".jpg"].includes(target[1].slice(-4))) return this.errorReply('Backgrounds must end in an extension like .png, .gif, or .jpg.');
            profile.avatar = target[1];
            Db('profile').set(this.byIdent.id, profile);
            this.restrictReply('Profile Avatar has been stored in our system.');
        } else {
            profile.avatar = target[1];
            Db('profile').set(this.byIdent.id, profile);
            this.restrictReply('Your Profile Avatar has been stored in our system.');
        }
    },

    avatarremove: 'avatardelete',
    avatardelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.avatar) return this.errorReply('You do not have your Profile Avatar set.');
        delete profile.avatar;
        Db('profile').set(this.byIdent.id, profile);
        return this.restrictReply('You have removed your Profile Avatar from the bot.');
    },

    profile: function (App) {
        let target = this.arg.trim();
        target = Text.toId(target);
        if (!target) target = this.byIdent.id;
        if (target.length > 18) return this.errorReply('Usernames cannot exceed 18 characters.');
        if (!this.can('test', this.room)) return this.replyAccessDenied('test');
        let targetUser = App.userdata.getLastSeen(target);
        if (targetUser) { targetUser = targetUser.name; } else { targetUser = target; }
        let username = targetUser;
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        let avatar;
        if (profile.avatar === undefined) {
            avatar = 'https://play.pokemonshowdown.com/sprites/trainers/red.png';
        } else {
            if ([".png", ".gif", ".jpg"].includes((profile.avatar).slice(-4))) {
                avatar = profile.avatar;
            } else {
                avatar = 'https://play.pokemonshowdown.com/sprites/trainers/' + profile.avatar + '.png';
            }
        }
        let rank = Profile.userSymbol(userid);
        let userGroup;
        switch (rank) {
            case '#':
                userGroup = 'Room Owner';
                break;
            case '@':
                userGroup = 'Moderator';
                break;
            case '*':
                userGroup = 'Bot';
                break;
            case '%':
                userGroup = 'Driver';
                break;
            case '+':
                userGroup = 'Voice';
                break;
            default:
                userGroup = 'Regular User';
                break;
        }
        let usersymbol = Profile.userSymbol(userid) === '' ? '' : '<b>' + Profile.userSymbol(userid) + '</b>';
        let clan = Clans.findClanFromMember(userid);
        let clana = Clans.getProfile(clan);
        let authmem = Clans.authMember(clan, userid);
        let authority;
        switch (authmem) {
            case 3:
                authority = 'Lider';
                break;
            case 2:
                authority = 'Sub-Lider';
                break;
            case 1:
                authority = 'Oficial';
                break;
            default:
                authority = 'Miembro';
                break;
        }
        let regdate = '(Unregistered)';
        Profile.regdate(userid, date => {
            if (date) {
                moment.locale('es');
                regdate = moment(date).format("MMMM DD, YYYY");
            }
        });

        let profileData = '';
        if (profile.background) {
            profileData += '<div style="background:url(' + profile.background + '); background-size: 100% 100%; box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;">';
        } else {
            profileData += '<div class="profile-box" style="box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; background: radial-gradient(white, aliceblue); box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;">';
        }
        profileData += '<div style="display: inline-block; width: 6.5em; height: 100%; vertical-align: top"><img src="' + avatar + '" height="80" width="80" align="left"></div>';
        profileData += '<div style="display: inline-block">&nbsp;' + pColor(userid) + '<strong>Nombre:</strong></font> ' + usersymbol + '<b class="username">' + Profile.nameColor(username, true) + '</b>&nbsp;';
        if (profile.gender) profileData += profile.gender === "M" ? '&#9794;' : '&#9792;';
        if (profile.data.title.title) profileData += ' <font color="' + profile.data.title.color + '">(<strong>' + profile.data.title.title + '</strong>)</font>';
        profileData += '<br />';
        profileData += '&nbsp;' + pColor(userid) + '<strong>Rango:</strong> ' + userGroup + '</font>';
        if (Profile.isDev(userid)) profileData += ' <font color="#009320"><strong>(Developer)</strong></font>';
        if (Profile.isVIP(userid)) profileData += ' <font color="#6390F0"><strong>(VIP)</strong></font>';
        profileData += '<br />';
        profileData += '&nbsp;' + pColor(userid) + '<strong>Registrado:</strong> ' + regdate + '</font><br />';
        if (Clans.findClanFromMember(userid)) profileData += '&nbsp;' + pColor(userid) + '<strong>Clan:</strong> ' + clana.compname + '</font><br />';
        if (Clans.findClanFromMember(userid)) profileData += '&nbsp;' + pColor(userid) + '<strong>Rango de Clan:</strong> ' + authority + '</font><br />';
        profileData += '&nbsp;' + pColor(userid) + '<strong>Última vez Visto:</strong> ' + Profile.getLastSeen(userid) + '</font><br />';
        if (Db('friendcode').has(userid)) profileData += '&nbsp;' + pColor(userid) + '<strong>Código Amigo:</strong> ' + Db('friendcode').get(userid) + '</font><br />';
        if (Db('switchfc').has(userid)) profileData += '&nbsp;' + pColor(userid) + '<strong>Código Amigo Switch:</strong> SW-' + Db('switchfc').get(userid) + '</font><br />';
        if (profile.discord) profileData += '&nbsp;' + pColor(userid) + '<strong>Discord Tag:</strong> ' + profile.discord + '</font><br />';
        if (profile.type) profileData += '&nbsp;' + pColor(userid) + '<strong>Tipo Favorito:</strong></font> <img src="https://www.serebii.net/pokedex-bw/type/' + Text.toId(profile.type) + '.gif" height="12" width="32"><br />';
        if (profile.nature) profileData += '&nbsp;' + pColor(userid) + '<strong>Naturaleza:</strong> ' + profile.nature + '</font><br />';
        if (profile.pokemon) profileData += '&nbsp;' + pColor(userid) + '<strong>Pokémon Favorito:</strong></font> <div style="display: inline; position:relative;"><psicon pokemon="' + profile.pokemon + '"></div><br />';
        if (profile.data.music.link) profileData += '&nbsp;<center><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="margin-top: 8px ; width: 90% ; border-radius: 15px ; height: 20px ; background-color: #77777785 ; padding: 1px ; box-shadow: 2px 2px 4px rgba(0 , 0 , 0 , 0.5)"></audio></acronym></center><br />';
        profileData += showBadges(Text.toId(username));
        profileData += '</div></div>';
        this.send('/addhtmlbox ' + profileData, this.room);
    },
};
