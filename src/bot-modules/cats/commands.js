'use strict';

const Text = Tools('text');

module.exports = {
    randcat: async function (App) {
        if (!this.can('random', this.room)) return this.replyAccessDenied('random');
        const mod = App.modules.cats.system;
        const randCatUrl = await mod.random();
        let roomData = App.bot.rooms[this.room];
		let botid = Text.toId(App.bot.getBotNick());
		if (this.can('random') && roomData && roomData.users[botid] && this.parser.equalOrHigherGroup({ group: roomData.users[botid] }, 'voice')) {
			this.send('!show ' + randCatUrl, this.room);
		} else {
			this.pmReply(Text.stripCommands(randCatUrl));
		}
    },
};