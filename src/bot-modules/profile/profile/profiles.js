/**
 * Bot Module: User Profiles
 * Made by: AlfaStorm
 */

'use strict';

const Text = Tools('text');
const color = Tools('util');
const FileSystem = require('fs');
const https = require('https');
const Db = require('origindb')('config/db');

let regdateCache = {};

function loadRegdateCache() {
    try {
        regdateCache = JSON.parse(FileSystem.readFileSync('config/regdate.json', 'utf8'));
    } catch (e) { }
}
loadRegdateCache();

function saveRegdateCache() {
    FileSystem.writeFileSync('config/regdate.json', JSON.stringify(regdateCache));
}

const SAFE_COLORS = new Set([
    'white', 'black', 'silver', 'gray', 'grey', 'red', 'maroon', 'yellow',
    'olive', 'lime', 'green', 'aqua', 'cyan', 'teal', 'blue', 'navy',
    'fuchsia', 'magenta', 'purple', 'orange', 'pink', 'brown', 'gold',
    'indigo', 'violet', 'turquoise', 'emerald', 'beige', 'ivory', 'tan',
]);

function normalizeCardColor(value, fallback) {
    if (typeof value !== 'string') return fallback;
    value = value.trim();
    if (/^#[0-9a-f]{3}$/i.test(value) || /^#[0-9a-f]{6}$/i.test(value)) {
        return value;
    }
    if (SAFE_COLORS.has(value.toLowerCase())) return value.toLowerCase();
    return fallback;
}

function safeImageUrl(value) {
    if (typeof value !== 'string') return '';
    value = value.trim();
    if (/^https:\/\/[^"'<>\s]+$/i.test(value)) return Text.escapeHTML(value);
    return '';
}

exports.setup = function (App) {
    exports.nameColor = function (name, bold) {
        return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
    };

    exports.isDev = function (user) {
        if (!user) return;
        if (typeof user === "object") user = user.id;
        let dev = Db('devs').get(Text.toId(user));
        if (dev === 1) return true;
        return null;
    };

    exports.isVIP = function (user) {
        if (!user) return;
        if (typeof user === "object") user = user.id;
        let vip = Db('vips').get(Text.toId(user));
        if (vip === 1) return true;
        return null;
    };

    exports.regdate = function (target, callback) {
        target = Text.toId(target);
        if (target === 'constructor') return callback(0);
        if (regdateCache[target]) return callback(regdateCache[target]);

        let options = {
            host: 'pokemonshowdown.com',
            port: 443,
            path: '/users/' + target + '.json',
            method: 'GET',
        };

        https.get(options, function (res) {
            let data = '';

            res.on('data', function (chunk) {
                data += chunk;
            }).on('end', function () {
                data = JSON.parse(data);
                let date = data['registertime'];
                if (date !== 0 && date.toString().length < 13) {
                    while (date.toString().length < 13) {
                        date = Number(date.toString() + '0');
                    }
                }
                if (date !== 0) {
                    regdateCache[target] = date;
                    saveRegdateCache();
                }
                callback((date === 0 ? false : date));
            });
        });
    };

    exports.getLastSeen = function (user) {
        let userid = Text.toId(user);
        let targetUser = App.userdata.getLastSeen(userid);
        if (targetUser === null) return 'Nunca visto';
        let seen = targetUser.lastSeen;
        let time = Math.round((Date.now() - seen.time) / 1000);
        let times = [];
        let aux;
        aux = time % 60; // Seconds
        if (aux > 0 || time === 0) times.unshift(aux + ' ' + (aux === 1 ? 'segundo' : 'segundos'));
        time = Math.floor(time / 60);
        aux = time % 60; // Minutes
        if (aux > 0) times.unshift(aux + ' ' + (aux === 1 ? 'minuto' : 'minutos'));
        time = Math.floor(time / 60);
        aux = time % 24; // Hours
        if (aux > 0) times.unshift(aux + ' ' + (aux === 1 ? 'hora' : 'horas'));
        time = Math.floor(time / 24); // Days
        if (time > 0) times.unshift(time + ' ' + (time === 1 ? 'día' : 'días'));
        let reply = times.join(', ');
        return reply;
    };

    exports.userSymbol = function (user, room) {
        let userid = Text.toId(user);
        let roomData = room || (App.bot && App.bot.rooms && App.bot.rooms[Text.mainRoom(App)]);
        let users = roomData && roomData.users;
        if (!users) return '';
        let rank = users[userid];
        if (rank === undefined) return '';
        return rank;
    };

    exports.normalizeCardColor = normalizeCardColor;

    exports.getAnnualPoints = function (user, year) {
        if (!year) year = new Date().getFullYear();
        let userid = Text.toId(user);
        let annual = Db('annualTournamentPoints').get(String(year), {});
        let total = 0;
        for (let room in annual) {
            if (annual[room] && typeof annual[room][userid] === 'number') {
                total += annual[room][userid];
            }
        }
        return total;
    };

    exports.renderProfileCard = function (user, options) {
        options = options || {};
        let userid = Text.toId(user);
        let targetUser = App.userdata && App.userdata.getLastSeen ?
            App.userdata.getLastSeen(userid) :
            null;
        let displayName = targetUser && targetUser.name ? targetUser.name : (options.name || userid);
        displayName = Text.escapeHTML(displayName);

        let profile = Db('profile').get(userid, { data: { title: {}, music: {} } });
        let frameColor = normalizeCardColor(profile.frameColor, '#0f766e');
        let bgColor = normalizeCardColor(profile.bgColor, '#065f46');
        let textColor = normalizeCardColor(profile.textColor, '#f0fdfa');

        let avatar = 'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';
        if (profile.avatar) {
            if (/^https?:\/\/[^"'<>]+$/i.test(profile.avatar) &&
                    /\.(png|gif|jpg|jpeg)(\?.*)?$/i.test(profile.avatar)) {
                avatar = profile.avatar;
            } else if (/^[a-z0-9_-]+$/i.test(profile.avatar)) {
                avatar = 'https://play.pokemonshowdown.com/sprites/trainers/' +
                    encodeURIComponent(profile.avatar) + '.png';
            }
        }
        avatar = safeImageUrl(avatar) ||
            'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';

        let room = App.bot && App.bot.rooms && App.bot.rooms[Text.mainRoom(App)];
        let rank = exports.userSymbol ? exports.userSymbol(userid, room) : '';
        let roomRank = 'Regular User';
        if (rank === '#') roomRank = 'Room Owner';
        else if (rank === '@') roomRank = 'Moderator';
        else if (rank === '%') roomRank = 'Driver';
        else if (rank === '*') roomRank = 'Bot';
        else if (rank === '+') roomRank = 'Voice';
        let rankLabel = rank ? roomRank + ' (' + Text.escapeHTML(rank) + ')' : roomRank;

        let year = new Date().getFullYear();
        let annualPoints = typeof options.annualPoints === 'number' ?
            options.annualPoints :
            exports.getAnnualPoints(userid, year);

        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        if (!team.length && profile.pokemon) team = [profile.pokemon];

        let favoriteFormat = profile.favoriteFormat ?
            String(profile.favoriteFormat).replace(/[^\w\[\]()[\] .+/-]/g, '').slice(0, 40) :
            'Sin definir';
        favoriteFormat = Text.escapeHTML(favoriteFormat);

        let html = '<div class="trainer-profile-card" style="max-width:760px;margin:8px auto;border:3px solid ' +
            frameColor + ';border-radius:16px;overflow:hidden;background:' + bgColor +
            ';color:' + textColor + ';box-shadow:0 8px 20px rgba(0,0,0,.25);position:relative;">';
        html += '<div style="position:absolute;top:82px;right:-55px;width:170px;height:170px;border:18px solid rgba(240,253,250,.08);border-radius:50%;pointer-events:none;"></div>';
        html += '<div style="background:' + frameColor +
            ';padding:10px 16px;font-weight:bold;font-size:16px;position:relative;">Trainer Profile — ' +
            displayName + '</div>';
        html += '<div style="display:flex;flex-wrap:wrap;padding:14px 16px 10px;gap:14px;position:relative;">';
        html += '<div style="flex:1 1 260px;min-width:220px;">';
        html += '<div style="font-size:18px;font-weight:bold;margin-bottom:3px;">' +
            '<font color="' + Text.escapeHTML(normalizeCardColor(profile.ucolor, color.hashColor(displayName))) + '">' +
            displayName + '</font></div>';
        html += '<div style="font-size:12px;opacity:.95;margin-bottom:12px;">' + rankLabel + '</div>';
        html += '<table style="width:100%;border-collapse:separate;border-spacing:6px 7px;margin:0;"><tbody>';
        html += '<tr><td style="font-weight:bold;width:42%;">Puntos anuales</td><td><b>' +
            Math.max(0, Math.round(annualPoints)) + '</b></td></tr>';
        html += '<tr><td style="font-weight:bold;width:42%;"><span style="white-space:nowrap;">Formato favorito</span></td><td>' +
            favoriteFormat + '</td></tr></tbody></table>';
        html += '<div style="text-align:center;margin-top:8px;"><img src="' + avatar +
            '" height="92" width="92" style="border-radius:12px;border:2px solid rgba(240,253,250,.55);object-fit:contain;"></div>';
        html += '</div>';

        html += '<div style="flex:1.35 1 330px;min-width:280px;">';
        html += '<table style="width:100%;border-collapse:separate;border-spacing:7px;"><tbody>';
        for (let row = 0; row < 2; row++) {
            html += '<tr>';
            for (let col = 0; col < 3; col++) {
                let index = row * 3 + col;
                let pokemon = team[index];
                html += '<td style="width:33.33%;height:74px;text-align:center;vertical-align:middle;border:1px solid rgba(240,253,250,.32);border-radius:10px;background:rgba(240,253,250,.08);">';
                if (pokemon) {
                    let pokemonId = Text.toId(pokemon);
                    if (pokemonId) html += '<psicon pokemon="' + Text.escapeHTML(pokemonId) + '">';
                } else {
                    html += '<span style="opacity:.45;font-size:20px;">—</span>';
                }
                html += '</td>';
            }
            html += '</tr>';
        }
        html += '</tbody></table></div></div>';

        html += '<div style="min-height:48px;border-top:1px solid rgba(240,253,250,.28);background:rgba(0,0,0,.12);padding:8px 14px;text-align:center;">';
        let badges = Db('userBadges').get(userid, []);
        if (!Array.isArray(badges) || !badges.length) {
            html += '<span style="opacity:.7;font-size:12px;">Medallas / Badges</span>';
        } else {
            html += '<span style="font-size:12px;font-weight:bold;margin-right:8px;">Medallas</span>';
            badges.forEach(badgeId => {
                let badge = Db('badgeData').get(Text.toId(badgeId));
                if (!badge || !badge.img) return;
                let badgeUrl = safeImageUrl(badge.img);
                if (!badgeUrl) return;
                let badgeName = Text.escapeHTML(badgeId);
                html += '<img src="' + badgeUrl + '" height="28" width="28" alt="' +
                    badgeName + '" title="' + badgeName +
                    '" style="margin:2px 5px;object-fit:contain;">';
            });
        }
        html += '</div></div>';
        return html.replace(/[\r\n]/g, '');
    };
};
