'use strict';

const Text = Tools('text');

module.exports = {
    randcat: async function (App) {
        if (!this.can('random', this.room)) return this.replyAccessDenied('random');
        const mod = App.modules.cats.system;
        try {
            const randCatUrl = await mod.random();
            let roomData = App.bot.rooms[this.room];
		    let botid = Text.toId(App.bot.getBotNick());
		    if (this.can('random') && roomData && roomData.users[botid] && this.parser.equalOrHigherGroup({ group: roomData.users[botid] }, 'voice')) {
		        this.send('!show ' + randCatUrl, this.room);
		    } else {
		        this.pmReply(Text.stripCommands(randCatUrl));
		    }
        } catch (err) {
            this.pmReply('Ocurrió un error al momento de contactar con el servidor de imágenes.');
        }
    },

    httpcat: async function (App) {
        if (!this.can('random', this.room)) return this.replyAccessDenied('random');
        let target = this.arg.trim();
        if (!target) return this.pmReply('Uso: ' + this.token + 'httpcat [status code] - From 100 to 599.');
        const statusCode = parseInt(target);
        if (Number.isNaN(statusCode)) return this.pmReply('Uso: ' + this.token + 'httpcat [status code] - From 100 to 599.');
        if (statusCode < 100 || statusCode > 599) return this.pmReply('Uso: ' + this.token + 'httpcat [status code] - From 100 to 599.');
        const link = 'https://http.cat/' + statusCode.toString();
        let roomData = App.bot.rooms[this.room];
		let botid = Text.toId(App.bot.getBotNick());
		if (this.can('random') && roomData && roomData.users[botid] && this.parser.equalOrHigherGroup({ group: roomData.users[botid] }, 'voice')) {
			this.send('!show ' + link, this.room);
		} else {
			this.pmReply(Text.stripCommands(link));
		}
    },
};