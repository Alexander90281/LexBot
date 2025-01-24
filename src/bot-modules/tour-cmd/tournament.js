/**
 * Tournament
 */

'use strict';
const discord = require('../discord/main.js');

class Tournament {
	constructor(app, room, details) {
		this.app = app;
		this.format = details.format || 'randombattle';
		this.type = details.type || 'elimination';
		this.users = 0;
		this.maxUsers = details.maxUsers || null;
		this.rounds = details.rounds || null;
		this.signups = false;
		this.started = false;
		this.startTimer = null;
		this.room = room || 'lobby';
		this.timeToStart = details.timeToStart || 30 * 1000;
		this.autodq = details.autodq || false;
		this.scoutProtect = details.scoutProtect || false;
		this.forcedTimer = details.forcedTimer || false;
		this.rules = details.rules || null;
		this.name = details.name || null;
	}

	create() {
		if (this.maxUsers && this.maxUsers > 0) {
			if (this.rounds && this.rounds > 0) {
				this.app.bot.sendTo(this.room, '/tournament create ' + this.format + ', ' + this.type + ', ' + this.maxUsers + ', ' + this.rounds);
			} else {
				this.app.bot.sendTo(this.room, '/tournament create ' + this.format + ', ' + this.type + ', ' + this.maxUsers);
			}
		} else {
			if (this.rounds && this.rounds > 0) {
				this.app.bot.sendTo(this.room, '/tournament create ' + this.format + ', ' + this.type + ",," + this.rounds);
			} else {
				this.app.bot.sendTo(this.room, '/tournament create ' + this.format + ', ' + this.type);
			}
		}
	}

	startTimeout() {
		if (!this.timeToStart) return;
		this.signups = true;
		let cmds = [];
		if (this.rules) {
			cmds.push('/tournament rules ' + this.rules);
		}
		if (this.name) {
			cmds.push('/tournament name ' + this.name);
		}
		if (this.timeToStart) {
			cmds.push('/tournament autostart ' + (this.timeToStart / 60000));
		}
		if (this.autodq) {
			cmds.push('/tournament autodq ' + this.autodq);
		}
		if (this.scoutProtect && this.app.bot.formats[this.format] && this.app.bot.formats[this.format].team) {
			cmds.push('/tournament setscouting disallow');
		}
		if (this.forcedTimer) {
			cmds.push('/tournament forcetimer on');
		}
		if (this.app.config.modules.tourcmd.createMessage) {
			cmds.push(this.app.config.modules.tourcmd.createMessage);
		}
		if (cmds.length > 0) this.app.bot.sendTo(this.room, cmds);
	}

    initMessage() {
        if (this.format === 'randombattle') {
            discord.messageRoom('Ha empezado un torneo [Gen 8] Random Battle. https://play.pokemonshowdown.com/hispano <@&750163618217328670>', 'notif');
        } else {
            discord.messageRoom('Ha empezado un torneo ' + this.app.bot.formats[this.format].name + '. https://play.pokemonshowdown.com/hispano <@&750163618217328670>', 'notif');
        }
    }

    checkUsers() {
        if (!this.maxUsers) return;
        if (this.maxUsers <= this.users) this.start();
    }

    start() {
        this.app.bot.sendTo(this.room, '/tournament start');
    }

    end() {
        this.app.bot.sendTo(this.room, '/tournament end');
    }
}

module.exports = Tournament;
