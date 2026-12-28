/**
 * Commands File: User Profiles
 * Made by: AlfaStorm
 */

'use strict';

const Text = Tools('text');
const Types = Tools('typechart');
const Pkmn = Tools('inexact-pokemon');
const Profile = require('./profiles.js');
const Db = Profile.Db;
const moment = require('moment');
const TRAINER_SPRITES = require('./trainer-sprites.js');
const Clans = require('../../clans/clan/clan.js');

const COOLDOWN = 1 * 60 * 1000;
const TRAINER_SPRITE_PAGE_SIZE = 24;
const TRAINER_SPRITE_CATEGORIES = [
    'default', 'gen1', 'gen2', 'gen3', 'gen4', 'gen5', 'gen6', 'gen7', 'gen8', 'gen9',
    'masters', 'other', 'all',
];

function buildTrainerSpriteCategories() {
    let categories = {};
    TRAINER_SPRITE_CATEGORIES.forEach(category => {
        categories[category] = new Set(TRAINER_SPRITES[category] || []);
    });

    Profile.getSyncedTrainerSprites().forEach(sprite => {
        let generation = /-gen([1-9])[a-z]*$/i.exec(sprite);
        if (generation) {
            categories['gen' + generation[1]].add(sprite);
        } else if (/-masters\d*$/i.test(sprite)) {
            categories.masters.add(sprite);
        } else {
            categories.other.add(sprite);
        }
    });
    Profile.getTrainerSprites().forEach(sprite => categories.all.add(sprite));

    let result = {};
    TRAINER_SPRITE_CATEGORIES.forEach(category => {
        result[category] = Array.from(categories[category]);
    });
    result.other.sort();
    result.all.sort();
    return result;
}

function sanitizeTrainerSearchQuery(query) {
    return String(query || '').replace(/[^a-z0-9_-]/gi, '');
}

function trainerEditorCommand(category, page, query) {
    let command = 'trainer, ' + category + ', ' + page;
    if (query) command += ', ' + query;
    return command;
}

function isProfileModerator(context, App) {
    let roomData = App.bot && App.bot.rooms && App.bot.rooms[Text.mainRoom(App)];
    let rank = roomData && roomData.users && roomData.users[context.byIdent.id];
    return !!rank && context.parser.equalOrHigherGroup({ group: rank }, 'mod');
}

function editorButton(botId, command, label) {
    return '<button class="button" name="send" value="/msg ' + botId + ', .profileedit ' +
        command + '">' + label + '</button>';
}

function renderProfileEditor(context, App, tab, category, page, canSetCustomAvatar, query) {
    let userid = context.byIdent.id;
    let profile = Db('profile').get(userid, { data: { title: {}, music: {} } }) || {};
    let botId = Text.parseUserIdent(App.bot.getBotNick()).id;
    let html = Profile.renderProfileCard(userid, {
        name: context.byIdent.name,
        room: Text.mainRoom(App),
    });

    html += '<br><center><b>Options:</b><br>';
    [
        ['trainer', 'Trainer'],
        ['header', 'Header'],
        ['table', 'Table'],
        ['footer', 'Footer'],
        ['format', 'Format'],
        ['pokemon', 'Pokemon'],
    ].forEach(tabInfo => {
        html += editorButton(botId, tabInfo[0], tabInfo[1]) + ' ';
    });
    html += '</center><hr>';

    if (tab === 'trainer') {
        let categories = buildTrainerSpriteCategories();
        category = categories[category] ? category : 'default';
        query = sanitizeTrainerSearchQuery(query);
        let sprites = query ?
            categories.all.filter(sprite => sprite.toLowerCase().includes(query.toLowerCase())) :
            categories[category];
        let pageCount = Math.max(1, Math.ceil(sprites.length / TRAINER_SPRITE_PAGE_SIZE));
        page = Math.max(0, Math.min(Number.isInteger(page) ? page : 0, pageCount - 1));
        html += '<center>';
        TRAINER_SPRITE_CATEGORIES.forEach(group => {
            let label = group === 'default' ? 'Default' :
                group === 'masters' ? 'Masters' :
                    group === 'other' ? 'Other' :
                        group === 'all' ? 'All' : 'Gen ' + group.slice(3);
            html += editorButton(botId, trainerEditorCommand(group, 0, query), label) + ' ';
        });
        html += '</center><br>';
        html += '<form data-submitsend="/msg ' + botId + ', .profileedit ' +
            trainerEditorCommand(category, 0, '{query}') + '">' +
            'Search avatar: <input name="query" maxlength="40" value="' + Text.escapeHTML(query) +
            '"> <button type="submit" class="button">Search</button></form> ' +
            editorButton(botId, trainerEditorCommand(category, 0, ''), 'Reset');
        html += '<br><center>';
        let start = page * TRAINER_SPRITE_PAGE_SIZE;
        let visibleSprites = sprites.slice(start, start + TRAINER_SPRITE_PAGE_SIZE);
        visibleSprites.forEach(sprite => {
            html += '<form data-submitsend="/msg ' + botId + ', .profileedit set, trainer, ' +
                sprite + ', ' + category + ', ' + page + (query ? ', ' + query : '') +
                '" style="display:inline-block;margin:4px;">' +
                '<button type="submit" class="button"><img src="https://play.pokemonshowdown.com/sprites/trainers/' +
                encodeURIComponent(sprite) + '.png" width="48" height="48" alt="' + Text.escapeHTML(sprite) +
                '"><br>' + Text.escapeHTML(sprite) + '</button></form>';
        });
        if (!sprites.length) html += 'No trainer sprites match your search.';
        html += '</center><br><center>';
        if (page > 0) {
            html += editorButton(botId, trainerEditorCommand(category, 0, query), 'First') + ' ' +
                editorButton(botId, trainerEditorCommand(category, page - 1, query), 'Previous') + ' ';
        } else {
            html += '<button class="button" disabled>First</button> ' +
                '<button class="button" disabled>Previous</button> ';
        }
        html += 'Page ' + (page + 1) + ' of ' + pageCount;
        if (page + 1 < pageCount) {
            html += ' ' + editorButton(botId, trainerEditorCommand(category, page + 1, query), 'Next') + ' ' +
                editorButton(botId, trainerEditorCommand(category, pageCount - 1, query), 'Last');
        } else {
            html += ' <button class="button" disabled>Next</button> ' +
                '<button class="button" disabled>Last</button>';
        }
        html += ' ' + editorButton(botId, 'clear, trainer', 'Clear / Default') + '</center>';
        if (canSetCustomAvatar) {
            html += '<hr><b>Custom avatar (HTTPS; staff only)</b>' +
                '<form data-submitsend="/msg ' + botId + ', .profileedit set, customavatar, {avatar}">' +
                '<input name="avatar" type="text" placeholder="https://example.com/avatar.png">' +
                '<button type="submit" class="button">Save custom avatar</button></form>' +
                editorButton(botId, 'clear, trainer', 'Use default trainer sprite');
        }
    } else if (tab === 'header' || tab === 'table') {
        let isHeader = tab === 'header';
        let primaryName = isHeader ? 'headerPrimary' : 'tablePrimary';
        let secondaryName = isHeader ? 'headerSecondary' : 'tableSecondary';
        let primaryDefault = isHeader ? '#0f766e' : '#f0fdfa';
        let secondaryDefault = isHeader ? '#ffffff' : '#ccfbf1';
        let primary = Profile.normalizeCardColor(profile[primaryName], primaryDefault);
        let secondary = Profile.normalizeCardColor(profile[secondaryName], secondaryDefault);
        let tabLabel = isHeader ? 'header' : 'table';
        html += '<table width="100%" border="1" cellspacing="0" cellpadding="8"><tr><td bgcolor="' +
            primary + '"><font color="' + secondary + '">Primary preview</font></td><td bgcolor="' +
            secondary + '">Secondary preview</td></tr></table><br>';
        html += '<form data-submitsend="/msg ' + botId + ', .profileedit set, ' + tabLabel +
            ', {primary}, {secondary}">Primary hex: <input name="primary" value="' + primary +
            '"> Secondary hex: <input name="secondary" value="' + secondary +
            '"> <button type="submit" class="button">Save</button></form>';
        html += editorButton(botId, 'clear, ' + tabLabel, 'Clear');
    } else if (tab === 'footer') {
        let footerColor = Profile.normalizeCardColor(profile.footerColor, '#d1fae5');
        let footerSecondary = Profile.normalizeCardColor(profile.footerSecondary, '#000000');
        html += '<table width="100%" border="1" cellspacing="0" cellpadding="8"><tr><td bgcolor="' +
            footerColor + '" align="center"><font color="' + footerSecondary +
            '"><b>Medallas:</b> Sin Medallas</font></td></tr></table><br>';
        html += '<form data-submitsend="/msg ' + botId + ', .profileedit set, footer, {primary}, {secondary}">' +
            'Footer bg hex: <input name="primary" value="' + footerColor +
            '"> Text hex: <input name="secondary" value="' + footerSecondary +
            '"> <button type="submit" class="button">Save</button></form>';
        html += editorButton(botId, 'set, footer, ' + footerColor + ', #000000', 'Black text color') + ' ';
        html += editorButton(botId, 'set, footer, ' + footerColor + ', #ffffff', 'White text color') + ' ';
        html += editorButton(botId, 'clear, footer', 'Clear');
    } else if (tab === 'format') {
        html += '<form data-submitsend="/msg ' + botId + ', .profileedit set, format, {format}">' +
            'Formato favorito: <input name="format" maxlength="40" value="' +
            Text.escapeHTML(profile.favoriteFormat || '') + '">' +
            '<button type="submit" class="button">Save</button></form>';
        html += editorButton(botId, 'clear, format', 'Clear');
    } else if (tab === 'pokemon') {
        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        if (!team.length && profile.pokemon) team = [Text.toId(profile.pokemon)];
        html += '<form data-submitsend="/msg ' + botId + ', .profileedit set, pokemon, {team}">' +
            'Pokémon (up to 6, comma-separated):<br><textarea name="team" rows="3" cols="60">' +
            Text.escapeHTML(team.join(', ')) + '</textarea><br>' +
            '<button type="submit" class="button">Save team</button></form>';
        html += editorButton(botId, 'clear, pokemon', 'Clear team');
    }

    return html;
}

function sendProfileEditor(context, App, tab, category, page, canSetCustomAvatar, query) {
    let html = renderProfileEditor(context, App, tab, category, page, canSetCustomAvatar, query);
    html = html.replace(/\r?\n/g, '');
    return context.send('/sendhtmlpage ' + context.byIdent.id +
        ', profileeditor, ' + html, Text.mainRoom(App) || 'lobby');
}

function pColor(user) {
    let color = Db('profile').get(user, { data: { title: {}, music: {} } }).color;
    if (!color) return '<font color="black">';
    return '<font color="' + color + '">';
}

function sendProfileCard(context, App) {
    try {
        let target = Text.toId(context.arg.trim()) || context.byIdent.id;
        if (target.length > 18) {
            context.errorReply('Los nombres de usuario no pueden exceder los 18 caracteres.');
            return false;
        }
        let targetUser = App.userdata.getLastSeen(target);
        let username = targetUser && targetUser.name ? targetUser.name : target;
        let mainRoom = Text.mainRoom(App) || 'lobby';
        let room = context.isPM ? mainRoom : (context.room || mainRoom);
        let card = Profile.renderProfileCard(target, {
            name: username,
            room: context.isPM ? mainRoom : (context.room || mainRoom),
        });
        let cleanCard = card.replace(/\r?\n/g, '');
        if (context.isPM) {
            context.send('/pminfobox ' + context.byIdent.id + ',' + cleanCard, room);
        } else {
            context.send('/addhtmlbox ' + cleanCard, room);
        }
        return true;
    } catch (err) {
        App.reportCrash(err);
        context.errorReply('No se pudo mostrar el perfil. El error fue registrado.');
        return false;
    }
}

function showBadges(user) {
    if (Db('userBadges').has(Text.toId(user))) {
        let badges = Db('userBadges').get(Text.toId(user));
        let css = 'border:none; background:none; padding:0;';
        if (typeof badges !== 'undefined' && badges !== null) {
            let output = '<div style="float: center; background: rgba(255, 255, 255, 0.6); text-align: center; border-radius: 8px; box-shadow: 0px 0px 5px rgba(0, 0, 0, 0.5) inset; margin: 0px 60px;">';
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
    return '<img src="' + img + '" title="' + name + '" height="16" width="16">';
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
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let params;
        let target = this.arg.trim();
        params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        switch (Text.toId(params[0])) {
            case 'info':
                let badge = params[1];
                if (!badge) return this.errorReply('Uso: ' + this.token + 'badges info, [badge]');
                if (!Db('badgeData').has(Text.toId(badge))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge para ver las medallas existentes.');
                let data = Db('badgeData').get(Text.toId(badge));
                let disp = badgeImg(capitalizeFirst(Text.toId(badge)), data.img) + ' <b>' + capitalizeFirst(badge) + '</b> - ' + data.desc;
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
                break;
            case 'list':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                if (!Db('badgeData').keys().length) return this.errorReply('Actualmente no hay medallas.');
                let html = '<table>';
                Db('badgeData').keys().forEach(badge => {
                    let data = Db('badgeData').get(badge);
                    html += '<tr><td>' + badgeImg(capitalizeFirst(badge), data.img) + '</td><td><b>' + capitalizeFirst(badge) + '</b></td></tr>';
                });
                html += '</table>';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
                break;
            case 'add':
            case 'create':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let badge1 = params[1];
                let desc = params[2];
                let img = params[3];
                if (!badge1 || !desc || !img) return this.errorReply('Uso: ' + this.token + 'badges add, [nombre], [descripcion], [link]');
                if (Db('badgeData').has(Text.toId(badge1))) return this.errorReply(capitalizeFirst(Text.toId(badge1)) + ' ya es una medalla.');
                Db('badgeData').set(Text.toId(badge1), { desc: desc, img: img });
                this.pmReply('Has creado la medalla ' + capitalizeFirst(Text.toId(badge1)) + '.');
                break;
            case 'remove':
            case 'delete':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let badge2 = params[1];
                if (!badge2) return this.errorReply('Uso: ' + this.token + 'badges delete, [nombre]');
                if (!Db('badgeData').has(Text.toId(badge2))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge list para ver las medallas existentes.');
                Db('badgeData').delete(Text.toId(badge2));
                let badgedUsers = Db('userBadges').keys().map(curUser => ({ userid: curUser, badges: Db('userBadges').get(curUser) }));
                badgedUsers.forEach(curUser => {
                    let badges = curUser.badges.filter(b => b !== Text.toId(badge2));
                    if (!badges.length) return Db('userBadges').delete(curUser.userid);
                    Db('userBadges').set(curUser.userid, badges);
                });
                this.pmReply('Has eliminado la medalla ' + capitalizeFirst(Text.toId(badge2)) + '.');
                break;
            case 'set':
            case 'give':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let userid = params[1];
                let badge3 = params[2];
                if (!userid || !badge3) return this.errorReply('Uso: ' + this.token + 'badges give, [usuario], [badge]');
                if (!Db('badgeData').has(Text.toId(badge3))) return this.errorReply('Esa medalla no existe. Usa ' + this.token + 'badge list para ver las medallas existentes.');
                let badges = Db('userBadges').get(Text.toId(userid), []);
                if (badges.includes(Text.toId(badge3))) return this.errorReply(userid + ' ya tiene esa medalla.');
                badges.push(Text.toId(badge3));
                Db('userBadges').set(Text.toId(userid), badges);
                this.pmReply('Has otorgado la medalla ' + Text.toId(badge3) + ' a ' + userid + '.');
                let disp1 = '<strong>~ <b>Staff de Hispano</b></strong><br><br>Has recibido la medalla <b>' + Text.toId(badge3) + '</b>, esta medalla sera visible en tu perfil de Hispano. Puedes acceder a él mediante el comando <code><b>,profile</b></code>.';
                this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp1, Text.mainRoom(App));
                break;
            case 'revoke':
            case 'take':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let userid1 = params[1];
                let badge4 = params[2];
                if (!userid1 || !badge4) return this.errorReply('Uso: ' + this.token + 'badges take, [usuario], [badge]');
                if (!Db('userBadges').get(Text.toId(userid1), []).includes(Text.toId(badge4))) return this.errorReply(userid1 + ' no tiene esa medalla.');
                let badges1 = Db('userBadges').get(Text.toId(userid1), []).filter(b => b !== Text.toId(badge4));
                Db('userBadges').set(Text.toId(userid1), badges1);
                this.pmReply('Has removido la medalla ' + Text.toId(badge4) + ' de ' + userid1 + '.');
                let disp2 = '<strong>~ <b>Staff de Hispano</b></strong><br><br>Se te ha removido la medalla <b>' + Text.toId(badge4) + '</b> de tu perfil de Hispano.';
                this.send('/pmuhtml ' + userid1 + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, Text.mainRoom(App));
                break;
            case 'showcase':
            case 'case':
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
                let userid2 = params[1];
                if (!userid2) userid2 = this.byIdent.id;
                if (!Db('badgeData').keys().length) return this.errorReply('Actualmente no existen medallas.');
                if (Db('userBadges').get(userid2) === undefined) return this.errorReply('No posees ninguna medalla.');
                if (Db('userBadges').get(userid2).length === 0) return this.errorReply('No se encontraron medallas.');
                let html1 = '<table>';
                Db('userBadges').get(Text.toId(userid2), []).forEach(badge => {
                    let data = Db('badgeData').get(badge);
                    html1 += '<td>' + badgeImg(capitalizeFirst(badge), data.img) + '</td>';
                });
                html1 += '</table>';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html1, Text.mainRoom(App));
                break;
            default:
                this.pmReply("No se reconoce el comando.");
        }
    },

    devgive: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        let display = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' te ha otorgado el status DEV.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
    },

    devtake: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        let display = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' te ha removido tu status DEV.';
        this.send('/pmuhtml ' + devUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
    },

    devusers: 'devlist',
    devlist: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (!Db('devs').keys().length) return this.errorReply('Parece que no hay ningún usuario(s) con status DEV.');
        let display = [];
        Db('devs').keys().forEach(devUser => {
            let user = App.userdata.getLastSeen(devUser);
            if (user) { user = user.name; } else { user = devUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<strong>~ <b>Usuarios DEV</b></strong><br><br>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
    },

    /*vipgive: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        let display = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' te ha otorgado el status VIP.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
    },

    viptake: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        let display = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' te ha removido tu status VIP.';
        this.send('/pmuhtml ' + vipUsername + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
    },

    vipusers: 'viplist',
    viplist: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (!Db('vips').keys().length) return this.errorReply('Parece que no hay ningún usuario(s) con status VIP.');
        let display = [];
        Db('vips').keys().forEach(vipUser => {
            let user = App.userdata.getLastSeen(vipUser);
            if (user) { user = user.name; } else { user = vipUser; }
            display.push(Profile.nameColor(user, true));
        });
        let disp = '<u><b><center>Usuarios VIP</center></u></b>' + Text.toListString(display);
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
    },*/

    titleset: 'titlegive',
    titlegive: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('change');
        let target = this.arg.trim();
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        let userid = params[0];
        let titleName = params[1];
        if (!userid || !titleName) return this.errorReply('Uso: ' + this.token + 'titlegive [usuario], [titulo]');
        userid = Text.toId(userid);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        profile.data.title.title = titleName;
        Db('profile').set(userid, profile);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>Has recibido un título personalizado de ' + Profile.nameColor(this.byIdent.name, true) + ' para tu perfil de Hispano!.<br />Título: <strong>' + titleName + '</strong>';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        this.restrictReply('El título personalizado "' + titleName + '" para el perfil de ' + userid + ' ha sido establecido.');
    },

    titledelete: 'titleremove',
    titletake: 'titleremove',
    titleremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('change');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'titleremove [usuario]');
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!(profile.data.title.title)) return this.errorReply(target + ' aún no tiene un título personalizado.');
        delete profile.data.title.title;
        Db('profile').set(userid, profile);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' ha removido el título personalizado de tu perfil de Hispano.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        this.restrictReply('El título personalizado de ' + target + ' fue eliminado del bot.');
    },

    fcswitchadd: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'fcswitchadd [friend code]');
        let fc = target;
        fc = fc.replace(/-/g, "");
        fc = fc.replace(/ /g, "");
        if (isNaN(fc)) {
            return this.errorReply('El código de amigo switch solo debe contener caracteres numéricos (el SW- se añadirá automáticamente).');
        }
        if (fc.length < 12) return this.errorReply('El código de amigo switch debe contener 12 dígitos.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('switchfc').set(this.byIdent.id, fc);
        this.pmReply('El código de amigo switch ' + fc + ' ha sido almacenado en el bot.');
    },

    fcswitchdelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
            this.pmReply('El código de amigo switch ha sido borrado del bot.');
        }
    },

    fcdsadd: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'fcdsadd [friend code]');
        let fc = target;
        fc = fc.replace(/-/g, "");
        fc = fc.replace(/ /g, "");
        if (isNaN(fc)) {
            return this.errorReply('Tu código de amigo debe contener solo caracteres numéricos.');
        }
        if (fc.length < 12) return this.errorReply('El código de amigo debe contener 12 dígitos.');
        fc = `${fc.slice(0, 4)}-${fc.slice(4, 8)}-${fc.slice(8, 12)}`;
        Db('friendcode').set(this.byIdent.id, fc);
        this.pmReply('El código de amigo ' + fc + ' ha sido almacenado en el bot.');
    },

    fcdsremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
            this.pmReply('El código de amigo ha sido borrado del bot.');
        }
    },

    typeadd: "typeset",
    typeset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'typeset [type]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let types = Object.keys(Types);
        for (let u = 0; u < types.length; u++) types[u] = Text.toId(types[u]);
        if (types.includes(target)) {
            profile.type = target[0].toUpperCase() + target.substr(1);
            Db('profile').set(this.byIdent.id, profile);
            this.pmReply('Has establecido tu tipo de Pokémon favorito como "' + profile.type + '".');
        } else {
            this.errorReply('Esto no es un tipo de Pokémon. Verifica que hayas proporcionado bien el nombre del Pokémon.');
        }
    },

    typeremove: 'typedelete',
    typedelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.type) return this.errorReply('No tienes un tipo de pokémon favorito establecido.');
        delete profile.type;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu tipo de pokémon favorito ha sido eliminado de tu perfil.');
    },

    pcolorset: 'pcoloradd',
    pcoloradd: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.restrictReply('Has establecido el color de perfil para ' + user + ' en ' + color + '.');
    },

    pcolortake: 'pcolorremove',
    pcolordelete: 'pcolorremove',
    pcolorremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        this.restrictReply('Has removido el color de perfil de ' + target + '.');
    },

    bgset: 'setbg',
    setbackground: 'setbg',
    setbg: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        let userid = Text.toId(params[0]);
        let link = params[1];
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!userid || !link) return this.errorReply('Uso: ' + this.token + 'bgset [usuario], [link]');
        if (![".png", ".gif", ".jpg"].includes(link.slice(-4))) return this.errorReply('Los fondos deben terminar en una extensión como .png, .gif, o .jpg.');
        profile.background = link;
        Db('profile').set(userid, profile);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>El fondo de este usuario se ha establecido como:<br /><img src="' + link + '" height="90" width="100">';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
    },

    deletebackground: 'deletebg',
    bgdelete: 'deletebg',
    deletebg: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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

    /*setheadercolor: 'sethdcolor',
    sethdcolor: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        console.log(roomData, roomData.users);
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.split(',');
        if (!target || target.length < 2) return this.errorReply('Uso: ' + this.token + 'sethdcolor [usuario], [hex code]');
        let user = Text.toId(target[0]).trim();
        let profile = Db('profile').get(user, { data: { title: {}, music: {} } });
        let color = target[1].trim();
        if (color.charAt(0) !== "#") return this.errorReply('El color tiene que ser un hex que comience con "#". (Ej: #ff0000)');
        profile.headerColor = color;
        Db('profile').set(user, profile);
        this.restrictReply('Has establecido el header color de perfil para ' + user + ' en ' + color + '.');
    },

    removeheadercolor: 'rmhdcolor',
    rmhdcolor: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        this.restrictReply('Has removido el color de perfil de ' + target + '.');
    },*/

    musicadd: 'musicset',
    musicgive: 'musicset',
    musicset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        let userid = Text.toId(params[0]);
        let link = params[1];
        let title = params[2];
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!userid || !link || !title) return this.errorReply('Uso: ' + this.token + 'musicset [usuario], [link], [titulo de cancion]');
        if (![".mp3", ".mp4", ".m4a"].includes(link.slice(-4))) return this.errorReply('Los enlaces de música deben terminar en una extensión como .mp3, .mp4 o .m4a.');
        profile.data.music.link = link;
        profile.data.music.title = title;
        Db('profile').set(userid, profile);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>Se ha establecido la música de perfil de ' + userid + '.<br /><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="width:100%;"></audio></acronym>';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
    },

    musictake: 'musicdelete',
    musicremove: 'musicdelete',
    musicdelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'pokemonset [Pokemon]');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let pkmn = Pkmn.safeResolve(App, target, { pokemon: 1, others: 0 });
        if (pkmn === null) return this.errorReply('No es un Pokémon. Comprueba tu ortografía?');
        profile.pokemon = pkmn;
        Db('profile').set(this.byIdent.id, profile);
        pkmn = Text.toId(pkmn);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>Has establecido a tu Pokémon favorito como <psicon pokemon="' + pkmn + '">';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
    },

    pokemondel: 'pokemondelete',
    pokemonremove: 'pokemondelete',
    pokemondelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.pokemon) return this.errorReply('No tienes un Pokémon favorito establecido.');
        delete profile.pokemon;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu Pokémon favorito ha sido eliminado de tu perfil.');
    },

    formatset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'formatset [formato]');
        if (target.length > 40) return this.errorReply('El formato favorito no puede superar 40 caracteres.');
        if (!/^[^<>{}]+$/.test(target)) return this.errorReply('Formato favorito contiene caracteres no válidos.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        profile.favoriteFormat = target;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido tu formato favorito como ' + target + '.');
    },

    formatdelete: 'formatremove',
    formatremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.favoriteFormat) return this.errorReply('No tienes un formato favorito establecido.');
        delete profile.favoriteFormat;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has eliminado tu formato favorito.');
    },

    teamset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let parts = this.arg.split(',').map(p => p.trim()).filter(p => !!p);
        if (!parts.length) return this.errorReply('Uso: ' + this.token + 'teamset [pokemon1], [pokemon2], ...');
        if (parts.length > 6) return this.errorReply('Solo puedes establecer hasta 6 Pokémon.');
        let team = [];
        for (let i = 0; i < parts.length; i++) {
            let resolved = Pkmn.safeResolve(App, parts[i], { pokemon: 1, others: 0 });
            if (resolved === null) return this.errorReply('No se reconoce el Pokémon "' + parts[i] + '".');
            team.push(Text.toId(resolved));
        }
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        profile.team = team;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido tu equipo favorito de ' + team.length + ' Pokémon.');
    },

    pokeadd: 'pokeset',
    pokeset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'pokeadd [pokemon]');
        let resolved = Pkmn.safeResolve(App, target, { pokemon: 1, others: 0 });
        if (resolved === null) return this.errorReply('No se reconoce ese Pokémon.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        if (!team.length && profile.pokemon) team = [Text.toId(profile.pokemon)];
        let pokemonId = Text.toId(resolved);
        if (team.includes(pokemonId)) return this.errorReply('Ese Pokémon ya está en tu equipo.');
        if (team.length >= 6) return this.errorReply('Tu equipo ya tiene 6 Pokémon.');
        team.push(pokemonId);
        profile.team = team;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has añadido ' + resolved + ' a tu equipo.');
    },

    setpokemon: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let parts = this.arg.split(',').map(p => p.trim());
        let slot = parseInt(parts[0]);
        if (!slot || slot < 1 || slot > 6 || !parts[1]) {
            return this.errorReply('Uso: ' + this.token + 'setpokemon [1-6], [pokemon]');
        }
        let resolved = Pkmn.safeResolve(App, parts[1], { pokemon: 1, others: 0 });
        if (resolved === null) return this.errorReply('No se reconoce ese Pokémon.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        while (team.length < 6) team.push('');
        team[slot - 1] = Text.toId(resolved);
        profile.team = team;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido el Pokémon de la posición ' + slot + ' como ' + resolved + '.');
    },

    pokeremove: 'pokemonteamremove',
    pokemonteamremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        if (!team.length && profile.pokemon) team = [Text.toId(profile.pokemon)];
        if (!team.length) return this.errorReply('No tienes Pokémon favoritos establecidos.');
        let target = this.arg.trim();
        let slot = parseInt(target);
        if (slot >= 1 && slot <= 6) {
            team.splice(slot - 1, 1);
        } else if (target) {
            let pokemonId = Text.toId(target);
            team = team.filter(pokemon => Text.toId(pokemon) !== pokemonId);
        } else {
            team.pop();
        }
        profile.team = team;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has actualizado tu equipo favorito.');
    },

    natureadd: 'natureset',
    natureset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.nature) return this.errorReply('No tienes una naturaleza establecida.');
        delete profile.nature;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu naturaleza ha sido eliminada de tu perfil.');
    },

    /*genderadd: 'genderset',
    genderset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.gender) return this.errorReply('No tienes un género establecido.');
        delete profile.gender;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu género ha sido eliminado de tu perfil.');
    },*/

    discordtagadd: 'discordtagset',
    discordtagset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'discordtagset [tag]');
        if (isNaN(target.slice(-4)) || target.slice(-5, -4) !== "#") return this.errorReply('Tu Discord tag debe terminar con # y cuatro números. (Ej: Hispano#0001)');
        profile.discord = target;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Tu Discord tag ha sido almacenado en el bot como "' + target + '".');
    },

    discordtagremove: 'discordtagdelete',
    discordtagdelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        if (!profile.discord) return this.errorReply('No tienes un Discord tag establecido.');
        delete profile.discord;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has removido tu Discord tag del bot.');
    },

    avataradd: 'avatarset',
    avatarset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
            this.restrictReply('El Avatar de Perfil para ' + target[2] + ' ha sido almacenado en el bot.');
        } else if (target[0] === 'normal') {
            if (!/^[a-z0-9_-]+$/i.test(target[1])) {
                return this.errorReply('Los sprites de entrenador normales deben ser un nombre de sprite válido.');
            }
            profile.avatar = target[1];
            Db('profile').set(this.byIdent.id, profile);
            this.restrictReply('Tu Profile Avatar ha sido almacenado en nuestro sistema.');
        } else {
            return this.errorReply('El tipo de avatar debe ser "normal" o "custom".');
        }
    },

    avatarremove: 'avatardelete',
    avatardelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let target = this.arg.trim();
        let name;
        if (!target) {
            name = this.byIdent.id;
        } else {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
            name = target;
            let profile = Db('profile').get(name, { data: { title: {}, music: {} } });
            if (!profile.avatar) return this.errorReply('El usuario ' + name + ' no tiene un Avatar de Perfil establecido.');
            delete profile.avatar;
            Db('profile').set(Text.toId(name), profile);
            this.restrictReply('Has eliminado el Avatar de Perfil de ' + name + ' del bot.');
        }
        let profile = Db('profile').get(name, { data: { title: {}, music: {} } });
        if (!profile.avatar) return this.errorReply('No tienes un Avatar de Perfil establecido.');
        delete profile.avatar;
        Db('profile').set(name, profile);
        this.restrictReply('Has eliminado tu Avatar de Perfil del bot.');
    },

    textcolorset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let colorValue = Profile.normalizeCardColor(this.arg, '');
        if (!colorValue) return this.errorReply('Color no válido. Usa un hexadecimal como #f0fdfa o un nombre CSS seguro.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        profile.textColor = colorValue;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido el color de texto de tu perfil.');
    },

    textcolordelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        delete profile.textColor;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has restaurado el color de texto predeterminado.');
    },

    bgcolorset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let colorValue = Profile.normalizeCardColor(this.arg, '');
        if (!colorValue) return this.errorReply('Color no válido. Usa un hexadecimal como #065f46 o un nombre CSS seguro.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        profile.bgColor = colorValue;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido el fondo de tu perfil.');
    },

    bgcolordelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        delete profile.bgColor;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has restaurado el fondo predeterminado.');
    },

    framecolorset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let colorValue = Profile.normalizeCardColor(this.arg, '');
        if (!colorValue) return this.errorReply('Color no válido. Usa un hexadecimal como #0f766e o un nombre CSS seguro.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        profile.frameColor = colorValue;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has establecido el marco de tu perfil.');
    },

    framecolordelete: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } });
        delete profile.frameColor;
        Db('profile').set(this.byIdent.id, profile);
        this.pmReply('Has restaurado el marco predeterminado.');
    },

    usercoloradd: 'usercolorset',
    usercolorset: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
        this.restrictReply('Has establecido el color de usuario para ' + user + ' en ' + ucolor + '.');
    },

    usercolortake: 'usercolorremove',
    usercolordelete: 'usercolorremove',
    usercolorremove: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('profile');
        let target = this.arg.trim();
        let userid = Text.toId(target);
        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        if (!target) return this.errorReply('Uso: ' + this.token + 'usercolortake [usuario]');
        if (!profile.ucolor) return this.errorReply(target + ' no tiene un color de usuario establecido.');
        delete profile.ucolor;
        Db('profile').set(userid, profile);
        let disp = '<strong>~ <b>Staff de Hispano</b></strong><br><br>' + Profile.nameColor(this.byIdent.name, true) + ' ha eliminado el color de usuario de tu perfil de Hispano.';
        this.send('/pmuhtml ' + userid + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
        this.restrictReply('Has removido el color de usuario de ' + target + '.');
    },

    //profile page command
    legacyprofile: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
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
            avatar = 'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';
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

        let headerColor = 'rgba(99, 155, 205 , 0.95)';
        if (profile.headerColor && profile.headerColor !== '') {
            headerColor = profile.headerColor;
        }
        let profileData = '';
        if (profile.background) {
            profileData += '<br><center><strong>Perfil de ' + userColor(username) + ' en Hispano</strong></center><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #004888 ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: ' + headerColor + '"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-image: url(' + profile.background + '); background-size: 100% 130%</tr>';
        } else {
            profileData += '<br><center><strong>Perfil de ' + userColor(username) + ' en Hispano</strong></center><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #004888 ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: ' + headerColor + '"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-color: rgba(242,247,250,.98)></tr>';
        }
        profileData += '<tr style="border: 1px solid #aaa ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center"><img src="' + avatar + '" height="80" width="80" style="border-radius: 10px"></td>';
        profileData += '<td style="border: 1px solid #aaa ; text-align: left"><br>';
        profileData += '&nbsp;&nbsp;' + pColor(userid) + '<font style="font-size: 9pt"><b>Información</b>:</font></font>';
        profileData += '<ul>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Nombre</strong>:</font></font> <b><font style="font-size: 9pt">' + userColor(username) + '</font></b> ';
        if (profile.gender) profileData += profile.gender === "M" ? '&#9794;' : '&#9792;';
        if (Profile.isDev(userid)) profileData += ' <strong><font color="#009320"><font style="font-size: 9pt">(Developer)</font></font></strong>';
        if (Profile.isVIP(userid)) profileData += ' <font color="#6390F0"><strong><font style="font-size: 9pt">(VIP)</font></strong></font>';
        profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Rango</strong>:</font> <font style="font-size: 9pt">' + userGroup + ' ' + usersymbol + '</font></font>';
        if (Clans.findClanFromMember(userid)) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Clan</strong>:</font> <font style="font-size: 9pt">' + authority + ' de ' + clana.compname + '</font></font>';
        profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Registrado</strong>:</font> <font style="font-size: 9pt">' + regdate + '</font></font>';
        profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Última actividad</strong>:</font> <font style="font-size: 9pt">' + Profile.getLastSeen(userid) + '</font></font>';
        if (Db('friendcode').has(userid) || Db('switchfc').has(userid) || profile.nature || profile.pokemon || profile.type || profile.data.music.link) {
            profileData += '<details><summary>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Más información</strong>:</font> <font style="font-size: 8pt">(click para ver)</font></font></summary>';
            if (Db('friendcode').has(userid)) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Código de Amigo</strong>:</font> <font style="font-size: 9pt">' + Db('friendcode').get(userid) + '</font></font>';
            if (Db('switchfc').has(userid)) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Código de Amigo Switch</strong>:</font> <font style="font-size: 9pt">SW-' + Db('switchfc').get(userid) + '</font></font>';
            if (profile.pokemon) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Pokémon Favorito</strong>:</font></font> <div style="display: inline; position:relative;"><psicon pokemon="' + profile.pokemon + '"></div>';
            if (profile.type) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Tipo de Pokémon Favorito</strong>:</font></font> <img src="https://www.serebii.net/pokedex-bw/type/' + Text.toId(profile.type) + '.gif" height="12" width="32">';
            if (profile.nature) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Naturaleza</strong>:</font> <font style="font-size: 9pt">' + profile.nature + '</font></font>';
            if (profile.data.music.link) profileData += '<br>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Canción Favorita</strong>:</font> <font style="font-size: 9pt">' + profile.data.music.title + '</font></font><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="margin-top: 8px ; width: 90% ; border-radius: 15px ; height: 20px ; background-color: #77777785 ; padding: 1px ; box-shadow: 2px 2px 4px rgba(0 , 0 , 0 , 0.5)"></audio></acronym>';
            profileData += '</details>';
        }
        profileData += '</ul>';
        profileData += ' ' + showBadges(Text.toId(username)) + ' <br>';
        profileData += '' + pColor(userid) + '<td style="border: 1px solid #aaa ; text-align: center"><img src="https://icon-library.com/images/what-is-the-discord-icon/what-is-the-discord-icon-26.jpg" height="30" width="30"><br><font style="font-size: 9pt">' + pColor(userid) + '<strong>Discord</strong></font></font><br>';
        if (profile.discord) profileData += '' + pColor(userid) + '<font style="font-size: 9pt"><b>' + profile.discord + '</b></font></font><br />';
        profileData += '</font></td></tr>';
        profileData += '<td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #004888 ; text-align: center ; padding: 5px ; text-align: left ; background-color: rgba(99, 155, 205 , 0.95); color: #fff" colspan="3">';
        if (profile.data.title.title) profileData += '<center><strong><font color="#fff"><font style="font-size: 9pt"><i>' + profile.data.title.title + '</i></font></font></strong></center>';
        profileData += '</td></tbody></table></div><br>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispano Profile, ' + profileData, Text.mainRoom(App));
    },

    //profile chat command
    legacyprofileinfo: function (App) {
        let timer = Db('cooldown').get(this.byIdent.id, {});
        if (Date.now() - timer.profileinfo < COOLDOWN) return this.errorReply("Solo puedes usar este comando una vez cada minuto.");
        if (!this.can('profile', this.room)) return this.replyAccessDenied('profile');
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
            avatar = 'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';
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

        let openPmDetails = '';
        if (this.isPM) {
            openPmDetails = 'open';
        }
        let profileData = '';
        if (profile.background) {
            profileData += `<details ${openPmDetails}><summary><b>Perfil de ${userColor(username)}</b> <font style="font-size: 8pt">(Click para ver perfil)</font></summary><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #004888 ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(99 , 155 , 205 , 0.95)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-image: url(${profile.background}); background-size: 100% 130%</tr>`;
        } else {
            profileData += `<details ${openPmDetails}><summary><b>Perfil de ${userColor(username)}</b> <font style="font-size: 8pt">(Click para ver perfil)</font></summary><br><div class="profile-box"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #004888 ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(99 , 155 , 205 , 0.95)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Avatar<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Perfil<th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Contacto</th><tr style="background-color: rgba(242,247,250,.98)></tr>`;
        }
        profileData += '<tr style="border: 1px solid #aaa ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center"><img src="' + avatar + '" height="80" width="80" style="border-radius: 10px"></td>';
        profileData += '<td style="border: 1px solid #aaa ; text-align: left"><br>';
        profileData += '&nbsp;&nbsp;' + pColor(userid) + '<b>Información</b>:</font>';
        profileData += '<ul>' + pColor(userid) + '<strong>Nombre</strong>:</font> <b class="username">' + userColor(username) + '</b> ';
        if (profile.gender) profileData += profile.gender === "M" ? '&#9794;' : '&#9792;';
        if (Profile.isDev(userid)) profileData += ' <strong><font color="#009320">(Developer)</font></strong>';
        if (Profile.isVIP(userid)) profileData += ' <font color="#6390F0"><strong>(VIP)</strong></font>';
        profileData += '<br>' + pColor(userid) + '<strong>Rango</strong>: ' + userGroup + ' ' + usersymbol + '</font>';
        if (Clans.findClanFromMember(userid)) profileData += '<br>' + pColor(userid) + '<strong>Clan</strong>: ' + authority + ' de ' + clana.compname + '</font>';
        profileData += '<br>' + pColor(userid) + '<strong>Registrado</strong>: ' + regdate + '</font>';
        profileData += '<br>' + pColor(userid) + '<strong>Última actividad</strong>: ' + Profile.getLastSeen(userid) + '</font>';
        if (Db('friendcode').has(userid) || Db('switchfc').has(userid) || profile.nature || profile.pokemon || profile.type || profile.data.music.link) {
            profileData += '<details><summary>' + pColor(userid) + '<font style="font-size: 9pt"><strong>Más información</strong>:</font> <font style="font-size: 8pt">(click para ver)</font></font></summary>';
            if (Db('friendcode').has(userid)) profileData += '<br>' + pColor(userid) + '<strong>Código Amigo</strong>: ' + Db('friendcode').get(userid) + '</font>';
            if (Db('switchfc').has(userid)) profileData += '<br>' + pColor(userid) + '<strong>Código Amigo Switch</strong>: SW-' + Db('switchfc').get(userid) + '</font>';
            if (profile.pokemon) profileData += '<br>' + pColor(userid) + '<strong>Pokémon Favorito</strong>:</font> <div style="display: inline; position:relative;"><psicon pokemon="' + profile.pokemon + '"></div>';
            if (profile.type) profileData += '<br>' + pColor(userid) + '<strong>Tipo de Pokémon Favorito</strong>:</font> <img src="https://www.serebii.net/pokedex-bw/type/' + Text.toId(profile.type) + '.gif" height="12" width="32">';
            if (profile.nature) profileData += '<br>' + pColor(userid) + '<strong>Naturaleza</strong>: ' + profile.nature + '</font>';
            if (profile.data.music.link) profileData += '<br>' + pColor(userid) + '<strong>Canción Favorita</strong>: ' + profile.data.music.title + '</font><acronym title="' + profile.data.music.title + '"><br /><audio src="' + profile.data.music.link + '" controls="" style="margin-top: 8px ; width: 90% ; border-radius: 15px ; height: 20px ; background-color: #77777785 ; padding: 1px ; box-shadow: 2px 2px 4px rgba(0 , 0 , 0 , 0.5)"></audio></acronym>';
            profileData += '</details>';
        }
        profileData += '</ul>';
        profileData += ' ' + showBadges(Text.toId(username)) + ' <br>';
        profileData += '' + pColor(userid) + '<td style="border: 1px solid #aaa ; text-align: center"><img src="https://icon-library.com/images/what-is-the-discord-icon/what-is-the-discord-icon-26.jpg" height="30" width="30"><br><font style="font-size: 9pt">' + pColor(userid) + '<strong>Discord</strong></font></font><br>';
        if (profile.discord) profileData += '' + pColor(userid) + '<font style="font-size: 9pt"><b>' + profile.discord + '</b></font></font><br />';
        profileData += '</font></td></tr>';
        profileData += '<td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #004888 ; text-align: center ; padding: 5px ; text-align: left ; background-color: rgba(99, 155, 205 , 0.95); color: #fff" colspan="3">';
        if (profile.data.title.title) profileData += '<center><strong><font color="#fff"><font style="font-size: 9pt"><i>' + profile.data.title.title + '</i></font></font></strong></center>';
        profileData += '</td></tbody></table></div><br></details>';
        timer.profileinfo = Date.now();
        if (this.isPM) {
            this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispano Profile, ' + profileData, Text.mainRoom(App));
        } else {
            Db('cooldown').set(this.byIdent.id, timer);
            this.send('/addhtmlbox ' + profileData, this.room);
        }
    },

    profile: function (App) {
        sendProfileCard(this, App);
    },

    profileinfo: function (App) {
        try {
            let timer = Db('cooldown').get(this.byIdent.id, {});
            if (Date.now() - timer.profileinfo < COOLDOWN) {
                return this.errorReply('Solo puedes usar este comando una vez cada minuto.');
            }
            let room = this.isPM ? Text.mainRoom(App) : this.room;
            if (!this.can('profile', room)) return this.replyAccessDenied('profile');
            if (!sendProfileCard(this, App)) return;
            timer.profileinfo = Date.now();
            Db('cooldown').set(this.byIdent.id, timer);
        } catch (err) {
            App.reportCrash(err);
            this.errorReply('No se pudo mostrar el perfil. El error fue registrado.');
        }
    },

    trainercard: 'profileedit',
    profileedit: function (App) {
        try {
            if (!this.isPM) {
                return this.pmReply('Este comando solo funciona desde el mensaje privado de ' +
                    Text.parseUserIdent(App.bot.getBotNick()).name + '.');
            }

            let args = this.arg.split(',').map(part => part.trim());
            let action = Text.toId(args[0]);
            let tab = action || 'trainer';
            let category = Text.toId(args[1]) || 'default';
            let page = parseInt(args[2]) || 0;
            let query = sanitizeTrainerSearchQuery(args.slice(3).join(','));
            let canSetCustomAvatar = isProfileModerator(this, App);

            if (action === 'set' || action === 'clear') {
                let field = Text.toId(args[1]);
                let profile = Db('profile').get(this.byIdent.id, { data: { title: {}, music: {} } }) || {};
                if (!profile.data) profile.data = { title: {}, music: {} };
                if (!profile.data.title) profile.data.title = {};
                if (!profile.data.music) profile.data.music = {};

                if (action === 'clear') {
                    switch (field) {
                    case 'trainer':
                        delete profile.avatar;
                        tab = 'trainer';
                        break;
                    case 'header':
                        delete profile.headerPrimary;
                        delete profile.headerSecondary;
                        tab = 'header';
                        break;
                    case 'table':
                        delete profile.tablePrimary;
                        delete profile.tableSecondary;
                        tab = 'table';
                        break;
                    case 'footer':
                        delete profile.footerColor;
                        delete profile.footerSecondary;
                        tab = 'footer';
                        break;
                    case 'format':
                        delete profile.favoriteFormat;
                        tab = 'format';
                        break;
                    case 'pokemon':
                        delete profile.team;
                        delete profile.pokemon;
                        tab = 'pokemon';
                        break;
                    default:
                        return this.errorReply('No se reconoce la opción que quieres limpiar.');
                    }
                } else {
                    let value = (field === 'trainer' ? (args[2] || '') : args.slice(2).join(',')).trim();
                    switch (field) {
                    case 'trainer': {
                        let sprite = value.toLowerCase();
                        if (!/^[a-z0-9_-]+$/i.test(sprite) || !Profile.getTrainerSprites().includes(sprite)) {
                            return this.errorReply('No se reconoce ese sprite de entrenador.');
                        }
                        profile.avatar = sprite;
                        tab = 'trainer';
                        break;
                    }
                    case 'customavatar': {
                        if (!isProfileModerator(this, App)) return this.replyAccessDenied('profile');
                        if (!/^https:\/\/[^"'<> \t\r\n]+\.(?:png|gif|jpe?g)(?:\?[^"'<> \t\r\n]*)?$/i.test(value)) {
                            return this.errorReply('El avatar personalizado debe ser una URL HTTPS válida que termine en .png, .gif o .jpg.');
                        }
                        profile.avatar = value;
                        tab = 'trainer';
                        break;
                    }
                    case 'header':
                    case 'table': {
                        let colors = args.slice(2).map(part => part.trim());
                        if (colors.length !== 2 || !colors.every(color => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))) {
                            return this.errorReply('Indica dos colores hexadecimales válidos, por ejemplo #0f766e, #ffffff.');
                        }
                        let prefix = field === 'header' ? 'header' : 'table';
                        profile[prefix + 'Primary'] = colors[0];
                        profile[prefix + 'Secondary'] = colors[1];
                        tab = field;
                        break;
                    }
                    case 'footer': {
                        let rawColors = args.slice(2).map(part => part.trim());
                        let isValidColor = color => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color);
                        if (rawColors.length === 1 && isValidColor(rawColors[0])) {
                            profile.footerColor = rawColors[0];
                        } else if (rawColors.length === 2 && isValidColor(rawColors[0]) && !rawColors[1]) {
                            profile.footerColor = rawColors[0];
                        } else if (rawColors.length === 2 && rawColors.every(isValidColor)) {
                            profile.footerColor = rawColors[0];
                            profile.footerSecondary = rawColors[1];
                        } else {
                            return this.errorReply('Indica uno o dos colores hexadecimales válidos, por ejemplo #d1fae5, #000000.');
                        }
                        tab = 'footer';
                        break;
                    }
                    case 'format':
                        if (!value || value.length > 40 || /[<>{}]/.test(value)) {
                            return this.errorReply('El formato favorito debe tener entre 1 y 40 caracteres y no incluir HTML.');
                        }
                        profile.favoriteFormat = value;
                        tab = 'format';
                        break;
                    case 'pokemon': {
                        let pokemonNames = args.slice(2).join(',').split(',').map(name => name.trim()).filter(Boolean);
                        if (!pokemonNames.length || pokemonNames.length > 6) {
                            return this.errorReply('Indica entre 1 y 6 Pokémon, separados por comas.');
                        }
                        let team = [];
                        for (let pokemonName of pokemonNames) {
                            let resolved = Pkmn.safeResolve(App, pokemonName, { pokemon: 1, others: 0 });
                            if (resolved === null) return this.errorReply('No se reconoce el Pokémon "' + Text.escapeHTML(pokemonName) + '".');
                            team.push(Text.toId(resolved));
                        }
                        profile.team = team;
                        delete profile.pokemon;
                        tab = 'pokemon';
                        break;
                    }
                    default:
                        return this.errorReply('No se reconoce la opción que quieres guardar.');
                    }
                }

                Db('profile').set(this.byIdent.id, profile);
                category = Text.toId(args[3]) || 'default';
                page = parseInt(args[4]) || 0;
                query = sanitizeTrainerSearchQuery(args.slice(5).join(','));
            }

            if (!['trainer', 'header', 'table', 'footer', 'format', 'pokemon'].includes(tab)) {
                tab = 'trainer';
            }
            if (action === 'set' || action === 'clear') {
                if (tab === 'trainer') {
                    category = Text.toId(args[3]) || 'default';
                    page = parseInt(args[4]) || 0;
                    query = sanitizeTrainerSearchQuery(args.slice(5).join(','));
                }
            }
            return sendProfileEditor(this, App, tab, category, page, canSetCustomAvatar, query);
        } catch (err) {
            App.reportCrash(err);
            return this.errorReply('No se pudo abrir o actualizar el editor de perfil. El error fue registrado.');
        }
    },

    profilehelp: function (App) {
        try {
            return sendProfileEditor(this, App, 'trainer', 'default', 0,
                isProfileModerator(this, App));
        } catch (err) {
            App.reportCrash(err);
            return this.errorReply('No se pudo abrir el editor de perfil. El error fue registrado.');
        }
    },

    profilecommands: function (App) {
        let display = "<br><center><b>Perfil & Medallas de Hispano</b></center>";
        display += "<br>&nbsp;&nbsp;<b>Comandos</b>";
        display += "<br><small>";
        display += "&nbsp;&nbsp;Como recordatorio, los comandos deben usarse directamente desde el mensaje privado de " + Text.parseUserIdent(App.bot.getBotNick()).name + ".<br>&nbsp;&nbsp;También es importante recordar que deben obviarse los corchetes a la hora de usar los comandos.";
        display += "<ul><li><details><summary><b>Comandos Generales</b> <font style='font-size: 8pt'>(click para ver información)</font></summary><br><strong>&nbsp;&nbsp;Comandos Generales para el Plugin de Perfil & Medallas</strong><br><br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "profile</strong> [usuario] - muestra el perfil de un usuario.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "profileedit</strong> - abre el editor interactivo de Trainer Profile.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "profileinfo</strong> [usuario] - muestra el perfil de un usuario en el chat. (Solo Staff)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "devusers</strong> - muestra la lista de usuarios dev.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge case</strong> - muestra las medallas obtenidas.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge list</strong> - muestra el listado de medallas existentes.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge info</strong> [medalla] - proporciona información de una medalla.<br><br></details></li>";
        display += "<li><details><summary><b>Comandos de Personalización</b> <font style='font-size: 8pt'>(click para ver información)</font></summary><br><strong>&nbsp;&nbsp;Comandos de Personalización para el Plugin de Perfil & Medallas</strong><br><br>";
        display += "(<b>~</b>) Pueden requerir permisos de <b>Owner</b> (<b>#</b>), <b>Mod</b> (<b>@</b>) o <b>Driver</b> (<b>%</b>) de Sala.<br>";
        display += "(<b>*</b>) Pueden ser usados por <b>Usuarios Regulares</b>.<br><br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "avatarset</strong> [normal, avatar, usuario] - añade un avatar normal. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "avatarset</strong> [custom, avatar, usuario] - añade un avatar personalizado. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "avatardelete</strong> - elimina el avatar actual. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "formatset</strong> [formato] - establece el formato favorito. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "formatdelete</strong> - elimina el formato favorito. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "teamset</strong> [pokemon1, pokemon2, ...] - establece hasta 6 Pokémon. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "setpokemon</strong> [1-6, pokemon] - establece una posición del equipo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pokeadd</strong> [pokemon] - añade un Pokémon al equipo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pokeremove</strong> [posición o pokemon] - elimina una entrada del equipo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "textcolorset</strong> [color] - establece el color de texto. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "bgcolorset</strong> [color] - establece el fondo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "framecolorset</strong> [color] - establece el marco. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "discordtagadd</strong> [tag] - establece el tag de discord. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "discordtagremove</strong> - elimina el tag de discord. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "usercoloradd</strong> [usuario, hex] - establece un color para el nombre de usuario. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "usercolordelete</strong> [usuario] - elimina un color personalizado. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "titlegive</strong> [usuario, titulo] - establece un titulo personalizado. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "titleremove</strong> usuario - elimina un titulo personalizado. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pcolorset</strong> [hex code] - añade un color de texto. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pcolortake</strong> usuario - elimina un color de texto. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "setbg</strong> [usuario, link] - establece un fondo de perfil. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "deletebg</strong> usuario - elimina un fondo de perfil. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "musicadd</strong> [usuario, link, titulo de canción] - establece una canción favorita. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "musicremove</strong> usuario - elimina una canción. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "fcdsadd</strong> [friend code] - establece un código amigo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "fcdsremove</strong> - elimina un código amigo. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "fcswitchadd</strong> [friend code] - establece un código amigo switch. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "fcswitchdelete</strong> - elimina un código amigo switch. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pokemonadd</strong> [pokemon] - establece un pokémon favorito. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "pokemondelete</strong> - elimina un pokémon. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "typeadd</strong> [type] - establece un tipo de pokémon favorito. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "typeremove</strong> - elimina un tipo de pokémon. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "natureadd</strong> [nature] - establece una naturaleza pokémon. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "natureremove</strong> - elimina una naturaleza. (~, *)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "devgive</strong> [usuario] - otorga el título Developer. (~, solo #)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "devtake</strong> [usuario] - remueve el título Developer. (~, solo #)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge add</strong>, [nombre, descripción, link de imagen] - crea una medalla. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge delete</strong>, [nombre] - elimina una medalla. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge give</strong>, [usuario, medalla] - otorga una medalla a un usuario. (~, solo # y @)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "badge take</strong>, [usuario, medalla]- remueve una a un usuario. (~, solo # y @)<br><br>";
        display += "<b>NOTAS:</b><br><br>";
        display += "<li><b>pcolorset</b> establece un color para el texto del perfil, los códigos pueden conseguirse <a href='https://htmlcolorcodes.com/es/'>aquí</a>.</li>";
        display += "<li><b>avatar normal</b> debe escribirse con su nombre, no con su número. Pueden conseguirse <a href='https://play.pokemonshowdown.com/sprites/trainers/'>aquí</a>.</li>";
        display += "<li><b>avatar custom</b> es un avatar personalizado, estos pueden terminar en formato .gif, .jpg o .png.</li>";
        display += "<li><b>musicadd</b> añade una canción al perfil de usuario, esta debe terminar en formato .mp3.</li>";
        display += "<li><b>pokemon</b> añade un pokémon, debe suministrarse bien el nombre para que el bot lo reconozca.</li>";
        display += "<li><b>type</b> añade un tipo de pokémon, este debe ser suministrado al bot en inglés.</li>";
        display += "<li><b>nature</b> añade una naturaleza pokémon, esta debe ser suministrada al bot en inglés.</li>";
        display += "<li><b>(Unregistered)</b> se muestra si es la primera vez que un usuario usa el comando. Al segundo uso del comando, " + Text.parseUserIdent(App.bot.getBotNick()).name + " reconoce inmediatamente su fecha de registro.</li><br>";
        display += "<b>EJEMPLOS:</b><br><br>";
        display += "<li>" + this.token + "discordtagadd Hispano#0001</li>";
        display += "<li>" + this.token + "pcolorset #6499FC</li>";
        display += "<li>" + this.token + "avatarset normal, nita, usuario</li>";
        display += "<li>" + this.token + "avatarset custom, linkdeavatar.gif/.png/jpg, usuario</li>";
        display += "<li>" + this.token + "musicadd usuario, linkdecanción.mp3, título de canción</li>";
        display += "<li>" + this.token + "pokemonadd pikachu</li>";
        display += "<li>" + this.token + "typeadd electric</li>";
        display += "<li>" + this.token + "natureset jolly</li>";
        display += "</details></li></ul>";
        display += '</small>';
        display += "&nbsp;&nbsp;<b>Créditos</b>";
        display += "<small>";
        display += "<ul><li><b><font color=#a631ba>AlfaStorm</font></b> – Desarrollo (código original para bot)</li>";
        display += "<li><b><font color=#b24a58>Neon</font></b> – Contribuidor (github)</li></ul>";
        display += "</small><br>";
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Profile Help, ' + display, Text.mainRoom(App));
    },
};
