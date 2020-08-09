/**
 * Commands File
 * Custom Commands
 */

'use strict';

const Text = Tools('text');

module.exports = {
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
};
