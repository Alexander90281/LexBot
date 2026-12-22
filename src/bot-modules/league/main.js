/**
 * Bot Module: League System
 */

'use strict';

const Text = Tools('text');
const color = Tools('util');
const Path = require('path');
const FileSystem = require('fs');

function nameColor(name, bold) {
    return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
}

exports.setup = function (App) {
    App.bot.on('userchat', (room, time, by, msg) => {
        if (!App.bot.rooms[room] || App.bot.rooms[room].type !== 'chat') return;
        let name = Text.parseUserIdent(by).name;
        let pokedex = App.data.getPokedex();
        if (/^https?:\/\/pokepast\.es\/[0-9a-z]+(?:\/json)?$/.test(msg)) {
            let link = msg.endsWith('/json') ? msg : (msg + '/json');
            fetch(link).then(response => {
                if (!response.ok) throw new Error('PokéPaste request failed with status ' + response.status);
                return response.json();
            }).then(obj => {
                let me = obj.paste.split(/(?:^|\r?\n\r?\n)([^\r\n]*?)\r?\n/g).length;
                me = me - 1;
                me = me / 2;
                if (me > 6) return App.bot.sendTo(room, 'Tu team no puede mostrarse, tiene mas de 6 pokemon.');
                let pkmn = obj.paste.match(/(?:^|\r?\n\r?\n)([^\r\n]*?)\r?\n/g);
                if (!pkmn) return;
                pkmn = pkmn.map(m => {
                    m = m.trim();
                    let l = m.match(/\([^\(\)]+\)/g);
                    if (!l) return m.split('@')[0].trim();
                    else if (l.length === 2) return m.match(/\(.*?\)/)[0].substr(1).slice(0, -1);
                    else if (l.length === 1 && /\([MF]\)/.test(m)) return m.split(/\([MF]\)/)[0].trim();
                    else if (l.length === 1) return m.match(/\(.*?\)/)[0].substr(1).slice(0, -1);
                    else return m.split('@')[0].trim();
                }).map(m => m.toLowerCase().replace(/[^a-z0-9-]/g, '')).filter(m => pokedex[Text.toId(m)] || pokedex[m.split('-')[0]]).map(m => pokedex[Text.toId(m)] ? Text.toId(m) : m);
                pkmn = pkmn.map(m => `<psicon pokemon="${m}" style="veritcal-align: middle;">`).join('');
                let display = '<b>Equipo de</b> ' + nameColor(name, true) + (!obj.author ? '' : ' (Author: ' + obj.author + ')') + '<details><summary><strong></strong> <small>(Haz click para exportar)</small><br><div style="display: inline ; width: 100%"><div style="text-align: center ; background-color: rgba(102 , 136 , 170 , 0.4) ; margin: 5px ; padding: 2px ; border: 1px solid #68a ; border-radius: 4px ; width: 264px ; height: 50px"><center><strong>' + obj.title + '</strong></center>' + pkmn + '</div></div></summary><br><hr><br>' + obj.paste.replace(/\n/g, '<br>') + '<hr></details>';
                App.bot.sendTo(room, '/addhtmlbox ' + display);
            }).catch(error => {
                if (error instanceof SyntaxError) {
                    App.bot.sendTo(room, 'Invalid paste.');
                    return;
                }
                App.bot.sendTo(room, 'Unable to retrieve paste: ' + error.message);
            });
        }
    });

    const LeagueModule = {};

    LeagueModule.templates = {};

    let files = FileSystem.readdirSync(__dirname);
    files.forEach(file => {
        let mainFile = Path.resolve(__dirname, file, 'system.js');
        if (FileSystem.existsSync(mainFile) && FileSystem.statSync(mainFile).isFile()) {
            try {
                LeagueModule.templates[file] = require(mainFile);
                if (typeof LeagueModule.templates[file].setup === "function") {
                    LeagueModule.templates[file] = LeagueModule.templates[file].setup(App);
                }
            } catch (err) {
                App.reportCrash(err);
            }
        }
    });

    return LeagueModule;
};
