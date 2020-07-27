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
    if (!color) return '<font color="black">';
    return '<font color="' + color + '">';
}

function showBadges(user) {
    if (Db('userBadges').has(Text.toId(user))) {
        let badges = Db('userBadges').get(Text.toId(user));
        let css = 'border:none; background:none; padding:0;';
        if (typeof badges !== 'undefined' && badges !== null) {
            let output = '<div style="float: center; background: rgba(0 , 0 , 0 , 0.2); text-align: center; border-radius: 8px; box-shadow: 0px 0px 5px rgba(0, 0, 0, 0.4) inset; margin: 0px 60px;">';
            output += ' <center><table style="' + css + '"> <tr>';
            for (let i in badges) {
                if (i !== 0 && i % 10 === 0) output += '</tr> <tr>';
                output += '<td><img src="' + Db('badgeData').get(badges[i]).img + '" height="16" width="16" alt="' + badges[i] + '" title="' + capitalizeFirst(badges[i]) + '"></td>';
            }
            output += '</tr> </table></center></div>';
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

function userColor(user) {
    let userid = Text.toId(user);
    let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
    if (profile.ucolor) {
        return '<b><font color=' + profile.ucolor + '>' + user + '</font></b>';
    } else {
        return Profile.nameColor(user, true);
    }
}

module.exports = {
    badge: 'badges',
    badges: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let roomId = this.room;
        let params;
        let target = this.arg.trim();
        params = target.split(',');
        switch (Text.toId(params[0])) {
            case 'info':
                let [info, badge] = target.split(',').map(p => { return p.trim(); });
                if (!info || !badge) return this.errorReply('Uso: ' + this.token + 'badges info, [badge]');
                if (!Db('badgeData').has(Text.toId(badge))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge para ver las medallas existentes.');
                let data = Db('badgeData').get(Text.toId(badge));
                let disp = badgeImg(capitalizeFirst(Text.toId(badge)), data.img) + ': ' + data.desc;
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
                break;
            case 'list':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                if (!Db('badgeData').keys().length) return this.errorReply('Actualmente no hay medallas.');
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
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let [add, badge1, desc, img] = target.split(',').map(p => { return p.trim(); });
                if (!add || !badge1 || !desc || !img) return this.errorReply('Uso: ' + this.token + 'badges add, [nombre], [descripcion], [link]');
                if (Db('badgeData').has(Text.toId(badge1))) return this.errorReply(capitalizeFirst(Text.toId(badge1)) + ' ya es una medalla.');
                Db('badgeData').set(Text.toId(badge1), { desc: desc, img: img });
                this.reply(this.byIdent.name + ' creó la medalla ' + capitalizeFirst(Text.toId(badge1)) + '.');
                this.pmReply('Has creado la medalla ' + capitalizeFirst(Text.toId(badge1)) + '.');
                break;
            case 'remove':
            case 'delete':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let [remove, badge2] = target.split(',').map(p => { return p.trim(); });
                if (!remove || !badge2) return this.errorReply('Uso: ' + this.token + 'badges delete, [nombre]');
                if (!Db('badgeData').has(Text.toId(badge2))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge list para ver las medallas existentes.');
                Db('badgeData').delete(Text.toId(badge2));
                let badgedUsers = Db('userBadges').keys().map(curUser => ({ userid: curUser, badges: Db('userBadges').get(curUser) }));
                badgedUsers.forEach(curUser => {
                    let badges = curUser.badges.filter(b => b !== Text.toId(badge2));
                    if (!badges.length) return Db('userBadges').delete(curUser.userid);
                    Db('userBadges').set(curUser.userid, badges);
                });
                this.reply(this.byIdent.name + ' removió la medalla ' + capitalizeFirst(Text.toId(badge2)) + '.');
                this.pmReply('La medalla ' + capitalizeFirst(Text.toId(badge2)) + ' ha sido removida.');
                break;
            case 'set':
            case 'give':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let [give, userid, badge3] = target.split(',').map(p => { return p.trim(); });
                if (!userid || !badge3) return this.errorReply('Uso: ' + this.token + 'badges give, [usuario], [badge]');
                if (!Db('badgeData').has(Text.toId(badge3))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge list para ver las medallas existentes.');
                let badges = Db('userBadges').get(Text.toId(userid), []);
                if (badges.includes(Text.toId(badge3))) return this.errorReply(userid + ' ya tiene esa medalla.');
                badges.push(Text.toId(badge3));
                Db('userBadges').set(Text.toId(userid), badges);
                this.reply(this.byIdent.name + ' otorgó la medalla ' + capitalizeFirst(Text.toId(badge3)) + ' a ' + userid + '.');
                this.pmReply('Has dado la medalla ' + Text.toId(badge3) + ' a ' + userid);
                let disp1 = 'Has recibido la medalla ' + Text.toId(badge3) + '!';
                this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp1, this.room);
                break;
            case 'revoke':
            case 'take':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let [take, userid1, badge4] = target.split(',').map(p => { return p.trim(); });
                if (!take || !userid1 || !badge4) return this.errorReply('Uso: ' + this.token + 'badges take, [usuario], [badge]');
                if (!Db('userBadges').get(Text.toId(userid1), []).includes(Text.toId(badge4))) return this.errorReply(userid1 + ' no tiene esa medalla.');
                let badges1 = Db('userBadges').get(Text.toId(userid1), []).filter(b => b !== Text.toId(badge4));
                Db('userBadges').set(Text.toId(userid1), badges1);
                this.reply(this.byIdent.name + ' removió la medalla ' + capitalizeFirst(Text.toId(badge4)) + ' de ' + userid1 + '.');
                this.pmReply('Has removido la medalla ' + Text.toId(badge4) + ' de ' + userid1);
                let disp2 = 'Has perdido la medalla ' + Text.toId(badge4) + '!';
                this.send('/pmuhtml ' + userid1 + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, this.room);
                break;
            case 'showcase':
            case 'case':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let [showcase, userid2] = target.split(',').map(p => { return p.trim(); });
                if (!userid2) userid2 = this.byIdent.id;
                if (!Db('badgeData').keys().length) return this.errorReply('Actualmente no hay medallas.');
                if (Db('userBadges').get(userid2) === undefined) return this.errorReply('No tienes ninguna medalla.');
                if (Db('userBadges').get(userid2).length === 0) return this.errorReply('No se encontraron medallas.');
                let html1 = '<table>';
                Db('userBadges').get(Text.toId(userid2), []).forEach(badge => {
                    let data = Db('badgeData').get(badge);
                    html1 += '<td>' + badgeImg(capitalizeFirst(badge), data.img) + '</td>';
                });
                html1 += '</table>';
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html1, this.room);
                break;
            default:
                this.reply("No se reconoce el comando.");
        }
    },

    devgive: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('update');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'devgive [usuario]');
        let devUsername = Text.toId(target);
        if (devUsername.length > 18) return this.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres.');
        if (Profile.isDev(devUsername)) return this.errorReply(target + ' ya es un usuario DEV.');
        Db('devs').set(devUsername, 1);
        let user = App.userdata.getLastSeen(devUsername);
        if (user) { user = user.name; } else { user = devUsername; }
        let disp = Profile.nameColor(user, true) + ' se le ha otorgado el status DEV.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = '' + Profile.nameColor(this.byIdent.name, true) + ' te ha otorgado el status DEV.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    devtake: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('update');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'devtake [usuario]');
        let devUsername = Text.toId(target);
        if (devUsername.length > 18) return this.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres.');
        if (!Profile.isDev(devUsername)) return this.errorReply(target + ' no es un usuario DEV.');
        Db('devs').delete(devUsername);
        let user = App.userdata.getLastSeen(devUsername);
        if (user) { user = user.name; } else { user = devUsername; }
        let disp = Profile.nameColor(user, true) + ' ha sido degradado de su status DEV.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = '' + Profile.nameColor(this.byIdent.name, true) + ' te ha degradado de tu status DEV.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    devusers: 'devlist',
    devlist: function (App) {
        if (!Db('devs').keys().length) return this.errorReply('Parece que no hay ningún usuario(s) con status DEV.');
        let display = [];
        Db('devs').keys().forEach(devUser => {
            let user = App.userdata.getLastSeen(devUser);
            if (user) { user = user.name; } else { user = devUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<strong><u><font size="2"><center>DEV Users:</center></font></u></strong>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    vipgive: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('update');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'vipgive [usuario]');
        let vipUsername = Text.toId(target);
        if (vipUsername.length > 18) return this.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres.');
        if (Profile.isVIP(vipUsername)) return this.errorReply(target + ' ya es un usuario VIP.');
        Db('vips').set(vipUsername, 1);
        let user = App.userdata.getLastSeen(vipUsername);
        if (user) { user = user.name; } else { user = vipUsername; }
        let disp = Profile.nameColor(vipUsername, true) + ' se le ha otorgado el status VIP.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = '' + Profile.nameColor(this.byIdent.name, true) + ' te ha otorgado el status VIP.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    viptake: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('update');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'viptake [usuario]');
        let vipUsername = Text.toId(target);
        if (vipUsername.length > 18) return this.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres.');
        if (!Profile.isVIP(vipUsername)) return this.errorReply(target + ' no es un usuario VIP.');
        Db('vips').delete(vipUsername);
        let user = App.userdata.getLastSeen(vipUsername);
        if (user) { user = user.name; } else { user = vipUsername; }
        let disp = Profile.nameColor(user, true) + ' ha sido degradado de su status VIP.';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        let display = '' + Profile.nameColor(this.byIdent.name, true) + ' te ha degradado de tu status VIP.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
    },

    vipusers: 'viplist',
    viplist: function (App) {
        if (!Db('vips').keys().length) return this.errorReply('Parece que no hay ningún usuario(s) con status VIP.');
        let display = [];
        Db('vips').keys().forEach(vipUser => {
            let user = App.userdata.getLastSeen(vipUser);
            if (user) { user = user.name; } else { user = vipUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<strong><u><font size="2"><center>VIP Users:</center></font></u></strong>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    titleset: 'titlegive',
    titlegive: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('change');
        let target = this.arg.trim();
        let [userid, titleName] = target.split(",").map(p => { return p.trim(); });
        if (!titleName) return this.errorReply('Uso: ' + this.token + 'titlegive [usuario], [titulo], [hex]');
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        profile.data.title.title = titleName;
        Db('profile').set(userid, profile);
        let disp = 'Has recibido un título personalizado de ' + Profile.nameColor(this.byIdent.name, true) + '.<br />Título: <strong>' + titleName + '</strong>';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        this.restrictReply('El título "' + titleName + '" para el perfil de ' + userid + ' ha sido establecido.');
    },

    titledelete: 'titleremove',
    titletake: 'titleremove',
    titleremove: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('change');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'titleremove [usuario]');
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!(profile.data.title.title)) return this.errorReply(target + ' aún no tiene un título personalizado.');
        delete profile.data.title.title;
        Db('profile').set(userid, profile);
        let disp = Profile.nameColor(this.byIdent.name, true) + ' ha removido tu título personalizado.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        this.restrictReply('El título personalizado y el color del título del usuario ' + target + ' fue eliminado de la memoria del bot.');
    },

    fcswitchadd: 'fcswitchset',
    fcswitchset: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'fcswitchset [friend code]');
        let fc = target;
        fc = fc.replace(/-/g, "");
        fc = fc.replace(/ /g, "");
        if (isNaN(fc)) {
            return this.errorReply('El código de amigo switch solo debe contener caracteres numéricos (el SW- se añadirá automáticamente).');
        }
        if (fc.length < 12) return this.errorReply('El código de Amigo switch debe contener 12 dígitos.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('switchfc').set(this.byIdent.id, fc);
        this.pmReply('Tu código de amigo Switch: ' + fc + ' ha sido guardado en el bot.');
    },

    fcswitchremove: 'fcswitchdelete',
    fcswitchdelete: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let target = this.arg.trim();
        if (!target) {
            if (!Db('switchfc').has(this.byIdent.id)) return this.errorReply('Tu código de amigo switch no está establecido.');
            Db('switchfc').delete(this.byIdent.id);
            this.pmReply('Tu código de amigo switch ha sido borrado del bot.');
        } else {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
            let userid = Text.toId(target);
            if (!Db('switchfc').has(userid)) return this.errorReply(target + ' no ha establecido un código de amigo switch.');
            Db('switchfc').delete(userid);
            this.pmReply('El código de amigo switch de ' + target + ' ha sido borrado del bot.');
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
            return this.errorReply('Tu código de amigo debe contener sólo caracteres numéricos.');
        }
        if (fc.length < 12) return this.errorReply('El código de amigo debe contener 12 dígitos.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('friendcode').set(this.byIdent.id, fc);
        this.pmReply('Tu codigo de amigo: ' + fc + ' ha sido guardado en el bot.');
    },

    fcdsremove: 'fcdsdelete',
    fcdsdelete: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let target = this.arg.trim();
        if (!target) {
            if (!Db('friendcode').has(this.byIdent.id)) return this.errorReply('Tu código de amigo no está establecido.');
            Db('friendcode').delete(this.byIdent.id);
            this.pmReply('Tu código de amigo ha sido borrado del bot.');
        } else {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
            let userid = Text.toId(target);
            if (!Db('friendcode').has(userid)) return this.errorReply(target + ' no ha establecido un código de amigo.');
            Db('friendcode').delete(userid);
            this.pmReply('El código de amigo de ' + target + ' ha sido borrado del bot.');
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
            this.pmReply('Has establecido tu tipo de pokémon favorito como "' + profile.type + '".');
        } else {
            this.errorReply('Esto no es un tipo de pokémon. Comprueba tu ortografía?');
        }
    },

    typeremove: 'typedelete',
    typedelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.type) return this.errorReply('No tienes un tipo de pokémon favorito establecido.');
        delete profile.type;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu tipo de pokémon favorito ha sido eliminado de tu perfil.');
    },

    pcolorset: 'pcoloradd',
    pcoloradd: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.split(',');
        if (!target || target.length < 2) return this.errorReply('Uso: ' + this.token + 'pcolorset [usuario], [hex code]');
        let user = Text.toId(target[0]).trim();
        let profile = Db('profile').get(user, { data: { title: {}, music: {} } });
        let color = target[1].trim();
        if (color.charAt(0) !== "#") return this.errorReply('El color tiene que ser un hex que comience con "#". (Ej: #ff0000)');
        profile.color = color;
        Db('profile').set(user, profile);
        this.restrictReply('Has establecido el color de perfil para ' + user + ' (' + color + ').');
    },

    pcolortake: 'pcolorremove',
    pcolordelete: 'pcolorremove',
    pcolorremove: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'pcolortake [usuario]');
        if (!profile.color) return this.errorReply(target + ' no tiene un color de perfil establecido.');
        delete profile.color;
        Db('profile').set(userid, profile);
        let disp = Profile.nameColor(this.byIdent.name, true) + ' ha eliminado el color de tu perfil.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        this.restrictReply('Has removido el color de perfil de ' + target + '.');
    },

    bgset: 'setbg',
    setbackground: 'setbg',
    setbg: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let [userid, link] = target.split(",").map(p => { return p.trim(); });
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!link) return this.errorReply('Uso: ' + this.token + 'bgset [usuario], [link]');
        if (![".png", ".gif", ".jpg"].includes(link.slice(-4))) return this.errorReply('Los fondos deben terminar en una extensión como .png, .gif, o .jpg.');
        profile.background = link;
        Db('profile').set(userid, profile);
        let disp = 'El fondo de este usuario se ha establecido como:<br /><img src="' + link + '" height="90" width="100">';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    deletebackground: 'deletebg',
    bgdelete: 'deletebg',
    deletebg: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let targ = Text.toId(target);
        if (!targ) return this.errorReply('Uso: ' + this.token + 'bgdelete [usuario]');
        let profile = Db('profile').get(targ, { data: { title: {}, music: {} } });
        if (!profile.background) return this.errorReply(target + '  no tiene un fondo personalizado.');
        delete profile.background;
        Db('profile').set(targ, profile);
        this.restrictReply('El fondo personalizado de ' + target + ' fue eliminado.');
    },

    musicadd: 'musicset',
    musicgive: 'musicset',
    musicset: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let [userid, link, title] = target.split(",").map(p => { return p.trim(); });
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!title) return this.errorReply('Uso: ' + this.token + 'musicset [usuario], [link], [titulo de cancion]');
        if (![".mp3", ".mp4", ".m4a"].includes(link.slice(-4))) return this.errorReply('Los enlaces de música deben terminar en una extensión como .mp3, .mp4 o .m4a.');
        profile.data.music.link = link;
        profile.data.music.title = title;
        Db('profile').set(userid, profile);
        let disp = 'Se ha establecido la música de perfil de ' + userid + '.<br /><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="width:100%;"></audio></acronym>';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
    },

    musictake: 'musicdelete',
    musicremove: 'musicdelete',
    musicdelete: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        target = Text.toId(target);
        let profile = Db('profile').get(target, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'musictake [usuario]');
        if (!(profile.data.music.link || profile.data.music.title)) return this.errorReply(target + ' no tiene ninguna música de perfil.');
        delete profile.data.music.link;
        delete profile.data.music.title;
        Db('profile').set(target, profile);
        this.restrictReply('Has removido la música del perfil de ' + target + '.');
    },

    pokemonadd: 'pokemonset',
    pokemonset: function (App) {
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'pokemonset [Pokemon]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let pkmn = Pkmn.safeResolve(App, target, { pokemon: 1, others: 0 });
        if (pkmn === null) return this.errorReply('No es un Pokémon. Comprueba tu ortografía?');
        profile.pokemon = pkmn;
        Db('profile').set(this.byIdent.id, profile);
        pkmn = Text.toId(pkmn);
        let disp = 'Has establecido tu Pokémon favorito a <psicon pokemon="' + pkmn + '">';
        if (this.isPM) {
            this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        } else {
            this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        }
    },

    pokemondel: 'pokemondelete',
    pokemonremove: 'pokemondelete',
    pokemondelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.pokemon) return this.errorReply('No tienes un Pokémon favorito establecido.');
        delete profile.pokemon;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu Pokémon favorito ha sido eliminado de tu perfil.');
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
            this.pmReply('Has establecido tu naturaleza en tu perfil');
        } else {
            this.errorReply('Esto no es una naturaleza. Comprueba tu ortografía?');
        }
    },

    naturetake: 'naturedelete',
    natureremove: 'naturedelete',
    naturedelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.nature) return this.errorReply('No tienes una naturaleza establecida.');
        delete profile.nature;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu naturaleza ha sido eliminada de tu perfil.');
    },

    genderadd: 'genderset',
    genderset: function (App) {
        let target = this.arg.trim();
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'genderset [gender]');
        let possibleGenders = ["M", "F"];
        target = target.toUpperCase();
        if (target.length > 1) return this.errorReply('Tu género debe ser "M" o "F".');
        if (!possibleGenders.includes(target)) return this.errorReply('Tu género debe ser "M" o "F"');
        profile.gender = target;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido tu género como "' + target + '".');
    },

    genderremove: 'genderdelete',
    genderdelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.gender) return this.errorReply('No tienes un género establecido.');
        delete profile.gender;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu género ha sido eliminado de tu perfil.');
    },

    discordtagadd: 'discordtagset',
    discordtagset: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'discordtagset [tag]');
        if (isNaN(target.slice(-4)) || target.slice(-5, -4) !== "#") return this.errorReply('Tu Discord tag debe terminar con # y cuatro números. (Ej: Hispano#0001)');
        profile.discord = target;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu Discord tag ha sido almacenado como "' + target + '" en nuestro sistema.');
    },

    discordtagremove: 'discordtagdelete',
    discordtagdelete: function (App) {
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.discord) return this.errorReply('No tienes un Discord tag establecido.');
        delete profile.discord;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has removido tu Discord tag del bot.');
    },

    avataradd: 'avatarset',
    avatarset: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let target = this.arg.split(',');
        if (!target || target.length < 2) return this.errorReply('Uso: ' + this.token + 'avatarset [normal/custom], [avatar], [usuario]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        target[0] = target[0].trim();
        target[1] = target[1].trim();
        if (target[0] === 'custom') {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
            if (!target[2]) return this.errorReply('Tienes que especificar un usuario para custom avatars.');
            target[2] = Text.toId(target[2]).trim();
            profile = Db('profile').get(target[2], { data: { title: {}, music: {} } });
            if (![".png", ".gif", ".jpg"].includes(target[1].slice(-4))) return this.errorReply('Los fondos deben terminar en una extensión como .png, .gif o .jpg.');
            profile.avatar = target[1];
            Db('profile').set(target[2], profile);
            this.restrictReply('El Profile Avatar ha sido almacenado en nuestro sistema.');
        } else {
            profile.avatar = target[1];
            Db('profile').set(this.byIdent.id, profile);
            this.restrictReply('Tu Profile Avatar ha sido almacenado en nuestro sistema.');
        }
    },

    avatarremove: 'avatardelete',
    avatardelete: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let target = this.arg.trim();
        let name;
        if (!target) {
            name = this.byIdent.id;
        } else {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
            name = target;
            let profile = Db('profile').get(name, { data: { title: {}, music: {} } });
            if (!profile.avatar) return this.errorReply('El usuario ' + name + ' no tiene un Profile Avatar establecido.');
            delete profile.avatar;
            Db('profile').set(Text.toId(name), profile);
            this.restrictReply('Has eliminado el Profile Avatar de ' + name + ' del bot.');
        }
        let profile = Db('profile').get(name, { data: { title: {}, music: {} } });
        if (!profile.avatar) return this.errorReply('No tienes un Profile Avatar establecido.');
        delete profile.avatar;
        Db('profile').set(name, profile);
        this.restrictReply('Has eliminado tu Profile Avatar del bot.');
    },

    usercoloradd: 'usercolorset',
    usercolorset: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.split(',');
        if (!target || target.length !== 2) return this.errorReply('Uso: ' + this.token + 'usercolorset [usuario], [hex code]');
        let user = Text.toId(target[0]).trim();
        let profile = Db('profile').get(user, { data: { title: {}, music: {} } });
        let ucolor = target[1].trim();
        if (ucolor.charAt(0) !== "#") return this.errorReply('El color tiene que ser un hex que comience con "#". (Ej: #ff0000)');
        profile.ucolor = ucolor;
        Db('profile').set(Text.toId(user), profile);
        this.restrictReply('Has establecido el color de usuario para ' + user + ' (' + ucolor + ').');
    },

    usercolortake: 'usercolorremove',
    usercolordelete: 'usercolorremove',
    usercolorremove: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'usercolortake [usuario]');
        if (!profile.ucolor) return this.errorReply(target + ' no tiene un color de usuario establecido.');
        delete profile.ucolor;
        Db('profile').set(userid, profile);
        let disp = Profile.nameColor(this.byIdent.name, true) + ' ha eliminado el color de usuario de tu perfil.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, this.room);
        this.restrictReply('Has removido el color usuario de ' + target + '.');
    },

    profile: function (App) {
        let target = this.arg.trim();
        target = Text.toId(target);
        if (!target) target = this.byIdent.id;
        if (target.length > 18) return this.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres..');
        let targetUser = App.userdata.getLastSeen(target);
        if (targetUser) { targetUser = targetUser.name; } else { targetUser = target; }
        let username = targetUser;
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        let avatar;
        if (profile.avatar === undefined) {
            avatar = 'https://play.pokemonshowdown.com/sprites/trainers/blue-gen7.png';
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
        let usersymbol = userGroup === 'Regular User' ? '' : '(<b>' + Profile.userSymbol(userid) + '</b>)';
        let clan = Clans.findClanFromMember(userid);
        let clana = Clans.getProfile(clan);
        let authmem = Clans.authMember(clan, userid);
        let authority;
        switch (authmem) {
            case 3:
                authority = 'Líder';
                break;
            case 2:
                authority = 'Sub-Líder';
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
                regdate = moment(date).format("LL");
            }
        });

        let profileData = '';
        if (profile.background) {
            profileData += '<details><summary><b>Perfil de ' + userColor(username) + '</b> <small>(Click para ver perfil)</small></summary><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #68a ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(64, 112, 170, 0.85)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-image: url(' + profile.background + '); background-size: 100% 130%</tr>';
        } else {
            profileData += '<details><summary><b>Perfil de ' + userColor(username) + '</b> <small>(Click para ver perfil)</small></summary><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #68a ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(64, 112, 170, 0.85)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-color: rgba(255 , 255 , 255)></tr>';
        }
        profileData += '<tr style="border: 1px solid #aaa ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center"><img src="' + avatar + '" height="80" width="80" style="border-radius: 10px"></td>';
        profileData += '<td style="border: 1px solid #aaa ; text-align: left"><br>';
        profileData += '&nbsp;&nbsp;' + pColor(userid) + '<b>Información</b>:</font>';
        profileData += '<ul>' + pColor(userid) + '<strong>Nombre</strong>:</font> <b class="username">' + userColor(username) + '</b> ';
        if (profile.gender) profileData += profile.gender === "M" ? '&#9794;' : '&#9792;';
        if (Profile.isDev(userid)) profileData += ' <strong><font color="#009320">(Developer)</font></strong>';
        if (Profile.isVIP(userid)) profileData += ' <font color="#6390F0"><strong>(VIP)</strong></font>';
        profileData += '<br>' + pColor(userid) + '<strong>Rango</strong>: ' + userGroup + ' ' + usersymbol + '</font>';
        if (Clans.findClanFromMember(userid)) profileData += '<br>' + pColor(userid) + '<strong>Clan:</strong> ' + authority + ' de ' + clana.compname + '</font>';
        profileData += '<br>' + pColor(userid) + '<strong>Registrado</strong>: ' + regdate + '</font>';
        profileData += '<br>' + pColor(userid) + '<strong>Visto por última vez</strong>: ' + Profile.getLastSeen(userid) + '</font>';
        if (Db('friendcode').has(userid) || Db('switchfc').has(userid) || profile.nature || profile.pokemon || profile.type || profile.data.music.link) {
            profileData += '<details><summary><strong>' + pColor(userid) + 'Otros Detalles</font></strong></summary>';
            if (Db('friendcode').has(userid)) profileData += '<br>' + pColor(userid) + '<strong>Código Amigo</strong>: ' + Db('friendcode').get(userid) + '</font>';
            if (Db('switchfc').has(userid)) profileData += '<br>' + pColor(userid) + '<strong>Código Amigo Switch</strong>: SW-' + Db('switchfc').get(userid) + '</font>';
            if (profile.nature) profileData += '<br>' + pColor(userid) + '<strong>Naturaleza:</strong> ' + profile.nature + '</font>';
            if (profile.pokemon) profileData += '<br>' + pColor(userid) + '<strong>Pokémon Favorito</strong>:</font> <div style="display: inline; position:relative;"><psicon pokemon="' + profile.pokemon + '"></div>';
            if (profile.type) profileData += '<br>' + pColor(userid) + '<strong>Tipo de Pokémon Favorito</strong>:</font> <img src="https://www.serebii.net/pokedex-bw/type/' + Text.toId(profile.type) + '.gif" height="12" width="32">';
            if (profile.data.music.link) profileData += '<br>' + pColor(userid) + '<strong>Canción Favorita</strong>: ' + profile.data.music.title + '</font><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="margin-top: 8px ; width: 90% ; border-radius: 15px ; height: 20px ; background-color: #77777785 ; padding: 1px ; box-shadow: 2px 2px 4px rgba(0 , 0 , 0 , 0.5)"></audio></acronym>';
            profileData += '</details>';
        }
        profileData += '</ul>';
        profileData += ' ' + showBadges(Text.toId(username)) + ' <br>';
        profileData += '<td style="border: 1px solid #aaa ; text-align: center">' + pColor(userid) + '';
        if (profile.discord) profileData += '<img src="https://icon-library.com/images/what-is-the-discord-icon/what-is-the-discord-icon-26.jpg" height="30" width="30"><br><strong>Discord</strong><br>' + profile.discord + '<br />';
        profileData += '</font></td></tr>';
        profileData += '<td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #68a ; text-align: center ; padding: 5px ; text-align: left ; background-color: rgba(64, 112, 170, 0.85); color: #fff" colspan="3">';
        if (profile.data.title.title) profileData += '<center><strong><font color="#fff">' + profile.data.title.title + '</font></strong></center>';
        profileData += '</td></tbody></table></div><br></details>';
        this.send('/addhtmlbox ' + profileData, this.room);
    },
};
