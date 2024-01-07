/**
 * Commands File
 * Custom Commands
 */

'use strict';

const Text = Tools('text');
const Weather = require('weather-js');
const moment = require('moment');
const request = require('request');
const discord = require('../../discord/main.js');
const Db = require('origindb')('config/db');

/*async function pokemonCode(link, App) {
    let pokedex = App.data.getPokedex();
    const pkmns = await new Promise((resolve, reject) => {
        request(
            (link.endsWith('/json') ? link : (link + '/json')),
            (error, response, body) => {
                if (error) {
                    return reject(error);
                }
                let obj;
                try {
                    obj = JSON.parse(body);
                } catch (e) {
                    return this.reply('Invalid paste.');
                }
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
                const pkmns = pkmn;
                resolve(pkmns);
            },
        );
    });
    return pkmns;
}*/

async function titleCode(link) {
    const title = await new Promise((resolve, reject) => {
        request(
            (link.endsWith('/json') ? link : (link + '/json')),
            (error, response, body) => {
                if (error) {
                    return reject(error);
                }
                let obj;
                try {
                    obj = JSON.parse(body);
                } catch (e) {
                    return this.reply('Invalid paste.');
                }
                const title = obj.title;
                resolve(title);
            },
        );
    });
    return title;
}

async function WeatherInfo(location, unit) {
    let Deg = unit.toUpperCase();
    const info = await new Promise((resolve, reject) => {
        Weather.find(
            { search: location, degreeType: Deg },
            function (err, result) {
                if (err) {
                    return reject(err);
                }
                let val = JSON.stringify(result[0], null, 2);
                val = JSON.parse(val);
                let data = [];
                data.push(val.location.name, val.current.imageUrl, val.current.skytext, val.current.temperature, val.current.humidity, val.current.winddisplay, val.current.date, val.current.observationtime, val.current.feelslike, val.location.degreetype);
                const info = data;
                resolve(info);
            });
    });
    return info;
}

module.exports = {
    addteam: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('showpaste');
        let target = this.arg.split(',');
        if (!target || target.length < 3) return this.errorReply('Uso: ' + this.token + 'addteam [id], [tier], [link]');
        let id = target[0].trim();
        let tier = target[1].trim();
        let link = target[2].trim();
        for (let i = 0; i < Object.keys(Db('pokepaste').object()).length; i++) {
            let stor = Object.keys(Db('pokepaste').object());
            if (stor[i] === id) return this.errorReply('El ID ya existe.');
        }
        if (App.bot.formats[Text.toId(tier)] === undefined) {
            return this.errorReply('El formato no esta valido.');
        } else {
            tier = App.bot.formats[Text.toId(tier)].name;
        }
        let tar = 0;
        for (let j = 0; j < Object.keys(Db('pokepaste').object()).length; j++) {
            let num = Db('pokepaste').object();
            let stor2 = Object.keys(num);
            if (num[stor2[j]].tier === tier) {
                tar = tar + 1;
            }
            if (tar > 15) return this.errorReply('No puedes colocar mas de 16 equipos por formato.');
        }
        if (!/^https?:\/\/pokepast\.es\/[0-9a-z]+(?:\/json)?$/.test(link)) return this.errorReply('Enlace no valida.');
        let paste = Db('pokepaste').get(id, {});
        paste.name = this.byIdent.name;
        Db('pokepaste').set(id, paste);
        paste.tier = tier;
        Db('pokepaste').set(id, paste);
        paste.link = link;
        Db('pokepaste').set(id, paste);
        paste.date = Date.now();
        Db('pokepaste').set(id, paste);
        this.pmReply('Equipo "' + id + '" añadido con exito.');
    },

    removeteam: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('showpaste');
        let target = this.arg.trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'removeteam [id]');
        let id = target;
        if (!Db('pokepaste').has(id)) return this.errorReply('El ID no existe.');
        Db('pokepaste').delete(id);
        this.pmReply('Equipo "' + id + '" eliminado con exito.');
    },

    teams: async function (App) {
        if (!this.can('showpaste', this.room) && !this.isPM) return this.replyAccessDenied('showpaste');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.errorReply('Uso: ' + this.token + 'teams [tier]');
        if (App.bot.formats[Text.toId(target)] === undefined) {
            return this.errorReply('El formato no esta valido.');
        } else {
            target = App.bot.formats[Text.toId(target)].name;
        }
        let html = '<div style="max-height: 210px ; overflow-y: auto"><b><u>Equipos ' + target + ':</u> Presiona un botón para exportar el equipo</b><br><div style="display: inline ; width: 100%">';
        for (let i = 0; i < Object.keys(Db('pokepaste').object()).length; i++) {
            let num = Db('pokepaste').object();
            let stor2 = Object.keys(num);
            if (num[stor2[i]].tier === target) {
                let dat = num[stor2[i]];
                let link = dat.link;
                let time = moment(dat.date).format("L");
                let poke = await pokemonCode(link, App);
                let title = await titleCode(link);
                html += '<div style="text-align: center ; background-color: rgba(102 , 136 , 170 , 0.4) ; margin: 5px ; padding: 2px ; float: left ; border: 1px solid #68a ; border-radius: 4px ; width: 250px ; height: 92px"><a href="' + link + '" target="_blank" rel="noopener">' + poke + '</a><br><b>' + title + '</b><br><i><small>Añadido por ' + dat.name + ' en ' + time + '</small></i><br><i><small> Tier: ' + dat.tier + ' </small></i></div>';
            }
        }
        if (Object.keys(Db('pokepaste').object()).length === 0) return this.errorReply('La base de datos no encontre ningun equipo.');
        html += '</div></div>';
        if (this.isPM) {
            this.send('/sendhtmlpage ' + this.byIdent.id + ', Teams List, ' + '<center>' + html + '</center>', Text.mainRoom(App));
        } else {
            this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
        }
    },

    teamslist: async function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('showpaste');
        let len = Object.keys(Db('pokepaste').object());
        let names = [];
        for (let i = 0; i < Object.keys(Db('pokepaste').object()).length; i++) {
            let num = Db('pokepaste').object();
            let stor = Object.keys(num);
            let data = num[stor[i]];
            let title = await titleCode(data.link);
            names.push(title);
        }
        let html = '<details><summary><b><u>IDs de Equipos:</u></b></summary><br>';
        if (len.length === 0) html += 'La base de datos esta vacia';
        if (len.length === 1) html += len[0] + ': ' + names[0];
        let fin = [];
        if (len.length > 1) {
            html += '<ul>';
            for (let j = 0; j < names.length; j++) {
                fin.push('<li>' + len[j] + ': ' + names[j] + '</li>');
                html += fin[j];
            }
            html += '</ul></details>';
        }
        this.send('/pminfobox ' + this.byIdent.id + ',' + html, Text.mainRoom(App));
    },

    teamshelp: function (App) {
        let display = "<br><center><b>Comandos de Equipos</b></center>";
        display += "<br>&nbsp;&nbsp;<b>Comandos</b>";
        display += "<br><small>";
        display += "&nbsp;&nbsp;Recuerda que los comandos deben ser usados directamente en los mensajes privados de " + Text.parseUserIdent(App.bot.getBotNick()).name + ".<br><br>";
        display += "&nbsp;&nbsp;<strong style='color: #8097ba;'>" + this.token + "addteam</strong> [id], [tier], [link] - agrega un equipo a la lista de equipos. (%, @, y #)<br>";
        display += "&nbsp;&nbsp;<strong style='color: #8097ba;'>" + this.token + "removeteam</strong> [id] - elimina un equipo de la lista de equipos. (%, @, y #)<br>";
        display += "&nbsp;&nbsp;<strong style='color: #8097ba;'>" + this.token + "teamslist</strong> - muestra la lista de IDs de equipos. (%, @, y #)<br>";
        display += "&nbsp;&nbsp;<strong style='color: #8097ba;'>" + this.token + "teams</strong> [tier] - muestra la lista de equipos en la sala y en mensaje privado. (+, %, @, y #)<br>";
        display += "&nbsp;&nbsp;<strong style='color: #8097ba;'>" + this.token + "teamshelp</strong> - muestra los comandos usados para equipos.<br>";
        display += '</small><br>';
        display += "&nbsp;&nbsp;<b>Créditos</b>";
        display += "<small>";
        display += "<ul><li><b><font color=#a631ba>AlfaStorm</font></b> – Desarrollo (código original para bot)</li></ul>";
        display += "</small><br>";
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Teams List Help, ' + display, Text.mainRoom(App));
    },

    showpaste: function (App) {
        if (!this.can('showpaste', this.room)) return this.replyAccessDenied('showpaste');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.reply('You need a link.');
        let link = this.arg;
        let pokedex = App.data.getPokedex();
        if (!/^https?:\/\/pokepast\.es\/[0-9a-z]+(?:\/json)?$/.test(link)) return this.reply('Not a valid paste.');
        require('request')((link.endsWith('/json') ? link : (link + '/json')), (error, response, body) => {
            if (error) return;
            let obj;
            try {
                obj = JSON.parse(body);
            } catch (e) {
                return this.reply('Invalid paste.');
            }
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
            let display = '<details><summary><strong>' + obj.title + '</strong> <small>(Haz click para exportar)</small><br><div style="display: inline ; width: 100%"><div style="text-align: center ; background-color: rgba(102 , 136 , 170 , 0.4) ; margin: 5px ; padding: 2px ; border: 1px solid #68a ; border-radius: 4px ; width: 264px ; height: 50px"><center><strong>Team Preview</strong></center>' + pkmn + '</div></div></summary><br><hr><br>' + obj.paste.replace(/\n/g, '<br>') + '<hr></details>';
            this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, this.room);
        });
    },

    weather: async function (App) {
        if (!this.can('showpaste', this.room)) return this.replyAccessDenied('showpaste');
        let target = this.arg.split(',');
        if (!target || target.length < 2) return this.errorReply('Uso: ' + this.token + 'weather [ciudad], [C/F]');
        let unit = Text.toId(target[1]);
        if (unit !== 'c' && unit !== 'f') return this.errorReply('Unidad no valida.');
        let value = await WeatherInfo(target[0], unit);
        let disp = '<div class="infobox"><table width="100%"><tr><td style="text-shadow: 1px 1px 1px #CCC; padding: 3px 8px; background: rgba(170, 165, 215, 0.5); box-shadow: 2px 2px 5px rgba(170, 165, 215, 0.8); border: 1px solid rgba(170, 165, 215, 1); border-radius: 5px; color: #2D2B40; text-align: center; font-size: 15pt;"><b>Pronostico de ' + value[0] + '</b></td><td rowspan="6">';
        disp += '<img src="' + value[1] + '" height="45" width="55" title="' + value[2] + '" style="float: right; border-radius: 10px; box-shadow: 4px 4px 3px rgba(0, 0, 0, 0.5), 1px 1px 2px rgba(255, 255, 255, 0.5) inset;" /></td></tr><tr><td style="text-shadow: 1px 1px 1px #CCC; padding: 3px 8px;">Actualizado: ' + value[6] + ' a las ' + value[7] + '</td></tr><td style="text-shadow: 1px 1px 1px #CCC; padding: 3px 8px;"><b>Temperatura: </b>' + value[3] + '°' + value[9] + ' (Se siente como: ' + value[8] + '°' + value[9] + ')</td></tr><tr>';
        disp += '<td style="text-shadow: 1px 1px 1px #CCC; padding: 3px 8px;"><b>Humedad relativa: </b>' + value[4] + '%</td></tr><tr><tr><td style="text-shadow: 1px 1px 1px #CCC; padding: 3px 8px;"><b>Velocidad del viento: </b>' + value[5] + '</td></tr></table></div>';
        this.send('/adduhtml ' + this.byIdent.id + ',' + disp, this.room);
    },

    pmdiscord: async function (App) {
        if (!this.isExcepted()) return;
        let target = this.arg;
        if (!target) return this.errorReply('Uso: ' + this.token + 'pmdiscord [mensaje]');
        discord.messageRoom(target, 'staff');
        this.pmReply('Mensaje enviado al canal de staff.');
    },
};
