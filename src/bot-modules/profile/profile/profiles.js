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
exports.Db = Db;
const League = require('../../league/liga/league.js');
const TRAINER_SPRITES = require('./trainer-sprites.js');

let regdateCache = {};
const TRAINER_SPRITE_CACHE = 'config/trainer-sprites.json';
const TRAINER_SPRITE_URL = 'https://play.pokemonshowdown.com/sprites/trainers/';
const TRAINER_SPRITE_PATTERN = /^[a-z0-9_-]+$/i;
let trainerSpriteCache = [];
let trainerSpriteSyncInterval;

function normalizeTrainerSprites(sprites) {
    if (!Array.isArray(sprites)) return [];
    return Array.from(new Set(sprites
        .filter(sprite => typeof sprite === 'string' && TRAINER_SPRITE_PATTERN.test(sprite))
        .map(sprite => sprite.toLowerCase()))).sort();
}

function curatedTrainerSprites() {
    return Object.keys(TRAINER_SPRITES).reduce((sprites, category) =>
        sprites.concat(TRAINER_SPRITES[category]), []);
}

function loadTrainerSpriteCache() {
    try {
        let cachedSprites = JSON.parse(FileSystem.readFileSync(TRAINER_SPRITE_CACHE, 'utf8'));
        let normalizedSprites = normalizeTrainerSprites(cachedSprites);
        if (normalizedSprites.length) trainerSpriteCache = normalizedSprites;
    } catch (e) {}
}
loadTrainerSpriteCache();

function reportTrainerSpriteError(App, err) {
    if (App && typeof App.reportCrash === 'function') {
        try {
            App.reportCrash(err);
            return;
        } catch (reportError) {}
    }
    console.error('Trainer sprite catalog:', err.message);
}

function saveTrainerSpriteCache(sprites, App) {
    try {
        FileSystem.writeFileSync(TRAINER_SPRITE_CACHE, JSON.stringify(sprites));
    } catch (err) {
        reportTrainerSpriteError(App, err);
    }
}

function syncTrainerSpriteCatalog(App, url, redirects) {
    url = url || TRAINER_SPRITE_URL;
    redirects = redirects || 0;
    if (redirects > 3) {
        reportTrainerSpriteError(App, new Error('Too many trainer sprite index redirects.'));
        return;
    }

    let request;
    try {
        request = https.get(url, function (response) {
            if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                let redirectUrl;
                try {
                    redirectUrl = new URL(response.headers.location, url);
                } catch (err) {
                    response.resume();
                    reportTrainerSpriteError(App, err);
                    return;
                }
                response.resume();
                if (redirectUrl.protocol === 'https:' && redirectUrl.hostname === 'play.pokemonshowdown.com') {
                    syncTrainerSpriteCatalog(App, redirectUrl.href, redirects + 1);
                } else {
                    reportTrainerSpriteError(App, new Error('Unexpected trainer sprite index redirect.'));
                }
                return;
            }
            if (response.statusCode < 200 || response.statusCode >= 300) {
                response.resume();
                reportTrainerSpriteError(App, new Error('Trainer sprite index returned HTTP ' + response.statusCode + '.'));
                return;
            }

            let html = '';
            response.on('data', chunk => {
                html += chunk;
                if (html.length > 2 * 1024 * 1024) request.destroy(new Error('Trainer sprite index is too large.'));
            });
            response.on('end', () => {
                let matches = [];
                let expression = /href=["']([a-z0-9_-]+)\.png["']/gi;
                let match;
                while ((match = expression.exec(html))) matches.push(match[1]);
                let sprites = normalizeTrainerSprites(matches);
                if (!sprites.length) return;
                trainerSpriteCache = sprites;
                saveTrainerSpriteCache(sprites, App);
            });
        });
        request.setTimeout(10000, () => request.destroy(new Error('Trainer sprite index request timed out.')));
        request.on('error', err => {
            reportTrainerSpriteError(App, err);
        });
    } catch (err) {
        reportTrainerSpriteError(App, err);
    }
}

function getTrainerSprites() {
    return normalizeTrainerSprites(curatedTrainerSprites().concat(trainerSpriteCache));
}
function getSyncedTrainerSprites() {
    return trainerSpriteCache.slice();
}
exports.getTrainerSprites = getTrainerSprites;
exports.getSyncedTrainerSprites = getSyncedTrainerSprites;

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
    if (!/^https:\/\/[^"'<>\s\\\u0000-\u001f]+$/i.test(value)) return '';
    return value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

exports.setup = function (App) {
    if (!trainerSpriteSyncInterval) {
        syncTrainerSpriteCatalog(App);
        trainerSpriteSyncInterval = setInterval(() => syncTrainerSpriteCatalog(App), 24 * 60 * 60 * 1000);
        if (trainerSpriteSyncInterval.unref) trainerSpriteSyncInterval.unref();
    }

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
    exports.getTrainerSprites = getTrainerSprites;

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

    function getLeagueMedals(userid) {
        let earned = League.medal && League.medal.users && League.medal.users[userid];
        let leagueData = League.league || {};
        let medalData = League.medal && League.medal.data || {};
        if (!earned) return [];

        let medals = [];
        for (let leagueId of Object.keys(leagueData)) {
            let league = leagueData[leagueId];
            let leaders = league && league.leaders || {};
            for (let medalId of Object.keys(leaders)) {
                if (!earned[medalId] || !medalData[medalId]) continue;
                let leagueName = league.name || leagueId;
                let medalName = medalData[medalId].name || medalId;
                medals.push(Text.escapeHTML(leagueName) + ': ' + Text.escapeHTML(medalName));
            }
        }
        return medals;
    }

    exports.renderProfileCard = function (user, options) {
        options = options || {};
        let userid = Text.toId(user);
        let targetUser = App.userdata && App.userdata.getLastSeen ?
            App.userdata.getLastSeen(userid) :
            null;
        let displayName = targetUser && targetUser.name ? targetUser.name : (options.name || userid);
        displayName = Text.escapeHTML(displayName);

        let profile = Db('profile').get(userid, {}) || {};
        let avatar = 'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';
        if (profile.avatar) {
            if (typeof profile.avatar === 'string' &&
                    /^https:\/\/[^"'<>]+$/i.test(profile.avatar) &&
                    /\.(png|gif|jpe?g)(\?.*)?$/i.test(profile.avatar)) {
                avatar = profile.avatar.trim();
            } else if (typeof profile.avatar === 'string' && /^[a-z0-9_-]+$/i.test(profile.avatar)) {
                avatar = 'https://play.pokemonshowdown.com/sprites/trainers/' +
                    encodeURIComponent(profile.avatar) + '.png';
            }
        }
        avatar = safeImageUrl(avatar) ||
            'https://play.pokemonshowdown.com/sprites/trainers/unknown.png';

        let room = options.room || Text.mainRoom(App);
        let roomData = typeof room === 'string' && App.bot && App.bot.rooms ?
            App.bot.rooms[room] :
            room;
        let rank = exports.userSymbol ? exports.userSymbol(userid, roomData) : '';
        let rankNames = { '#': 'Room Owner', '@': 'Moderator', '%': 'Driver', '*': 'Bot', '+': 'Voice', '~': 'Administrator' };
        let rankLabel = rank ? (rankNames[rank] || 'User') + ' (' + Text.escapeHTML(rank) + ')' : 'Regular User';

        let year = new Date().getFullYear();
        let annualPoints = Number.isFinite(options.annualPoints) ?
            options.annualPoints :
            exports.getAnnualPoints(userid, year);
        annualPoints = Math.max(0, Math.round(annualPoints));

        let team = Array.isArray(profile.team) ? profile.team.slice(0, 6) : [];
        if (!team.length && profile.pokemon) team = [profile.pokemon];
        let favoriteFormat = String(profile.favoriteFormat || 'Sin definir').slice(0, 40);
        favoriteFormat = Text.escapeHTML(favoriteFormat);
        let usernameColor = normalizeCardColor(profile.ucolor, color.hashColor(userid));
        let headerPrimary = normalizeCardColor(profile.headerPrimary, '#0f766e');
        let headerSecondary = normalizeCardColor(profile.headerSecondary, '#ffffff');
        let tablePrimary = normalizeCardColor(profile.tablePrimary, '#f0fdfa');
        let tableSecondary = normalizeCardColor(profile.tableSecondary, '#ccfbf1');
        let footerColor = normalizeCardColor(profile.footerColor, '#d1fae5');
        let footerSecondary = normalizeCardColor(profile.footerSecondary, '#000000');
        let medals = getLeagueMedals(userid);

        let html = '<table width="100%" border="1" cellspacing="0" cellpadding="6"><tbody>';
        html += '<tr bgcolor="' + headerPrimary + '"><th colspan="3"><font color="' +
            headerSecondary + '"><strong>Trainer Profile</strong></font></th></tr>';
        html += '<tr bgcolor="' + tablePrimary + '"><td colspan="3" align="center"><font color="' + usernameColor + '"><b>' +
            displayName + '</b></font> (' + rankLabel + ')</td></tr>';
        html += '<tr bgcolor="' + tablePrimary + '"><td><b>Puntos anuales:</b> ' + annualPoints + '</td>';
        html += '<td><b>Formato favorito:</b> ' + favoriteFormat + '</td>';
        html += '<td align="center"><img src="' + avatar + '" height="92" width="92" alt="Trainer avatar"></td></tr>';
        html += '<tr bgcolor="' + tablePrimary + '"><td colspan="3"><table width="100%" border="1" cellspacing="0" cellpadding="6"><tbody>';
        for (let row = 0; row < 2; row++) {
            html += '<tr>';
            for (let col = 0; col < 3; col++) {
                let index = row * 3 + col;
                let pokemon = team[index];
                html += '<td width="33%" align="center" bgcolor="' + tableSecondary + '">';
                if (pokemon) {
                    let pokemonId = Text.toId(pokemon);
                    if (pokemonId) html += '<psicon pokemon="' + Text.escapeHTML(pokemonId) + '">';
                }
                html += '&nbsp;';
                html += '</td>';
            }
            html += '</tr>';
        }
        html += '</tbody></table></td></tr>';
        html += '<tr bgcolor="' + footerColor + '"><td colspan="3" align="center"><font color="' +
            footerSecondary + '"><b>Medallas:</b> ' +
            (medals.length ? medals.join(' | ') : 'Sin Medallas') + '</font></td></tr>';
        html += '</tbody></table>';
        return html.replace(/[\r\n]/g, '');
    };
};
