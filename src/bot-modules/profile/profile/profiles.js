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
const mainroom = 'hispano';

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

    exports.pColor = function (user) {
        let color = Db('profile').get(user, { data: { title: {}, music: {} } }).color;
        if (!color) return '<font>';
        return '<font color="' + color + '">';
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

    exports.userSymbol = function (user) {
        let userid = Text.toId(user);
        let users = App.bot.rooms[mainroom].users;
        let rank = users[userid];
        if (rank === undefined) return '';
        return rank;
    };
};
