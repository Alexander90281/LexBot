/**
 * Commands File
 *
 * toursrank: gets the tournament ranking
 * top: gets the TOP5 for a room
 * toursrankconfig: gets the points system configuration for a room
 * tourleaderboards: gets the TOP100 table for a room
 * official: makes a tournament official
 * unofficial: makes a tournament unofficial
 */

'use strict';

const Path = require('path');
const Pastie = Tools('pastie');
const Text = Tools('text');
const Chat = Tools('chat');
const LineSplitter = Tools('line-splitter');
const canSendTournamentHtml = require('./main.js').botCanHtml;

const Lang_File = Path.resolve(__dirname, 'commands.translations');

function toDecimalFormat(num) {
	num = Math.floor(num * 100) / 100;
	num = "" + num;
	let decimal = num.split(".")[1];
	if (decimal) {
		while (decimal.length < 2) {
			decimal += "0";
			num += "0";
		}
		return num;
	} else {
		return num + ".00";
	}
}

function botCanHtml(room, App) {
	let roomData = App.bot.rooms[room];
	let botid = Text.toId(App.bot.getBotNick());
	return (roomData && roomData.users[botid] && App.parser.equalOrHigherGroup({ group: roomData.users[botid] }, 'bot'));
}

module.exports = {
	lbhelp: function (App) {
		const token = Text.escapeHTML(this.token);
		let html = '<ul>';
		html += '<li><details><summary><b>Comandos Generales</b> <font style="font-size: 8pt">(click para ver información)</font></summary><br>';
		html += '<strong style="color:#8097ba;">' + token + 'lb</strong> [sala] - muestra la tabla de Tour Ladder.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'top</strong>, <strong>' + token + 'top5</strong>, <strong>' + token + 'top100</strong> [sala] - muestra los mejores puestos de Tour Ladder.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'toph</strong> [sala] - muestra el ranking histórico de Tour Ladder.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'rank</strong> / <strong>' + token + 'rankh</strong> [usuario], [sala] - consulta el ranking de Tour Ladder.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'tourldbcustom</strong> / <strong>' + token + 'tlbdc</strong> view|info|list - consulta las tablas personalizadas.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualpoints</strong> [usuario], [año] - consulta los puntos anuales de un usuario.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualrank</strong> [usuario], [año] - consulta su puesto en el ranking anual.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualtop</strong> [año] - muestra el ranking anual.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualtop5</strong> [año] - muestra los cinco primeros del ranking anual.<br>';
		html += 'Puntos anuales por torneo: 6-10 jugadores: 3 al ganador y 1 al finalista; más de 10: 5 y 2.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'lbhelp</strong> - muestra esta ayuda.<br>';
		html += '</details></li>';
		html += '<li><details><summary><b>Comandos Administrativos</b> <font style="font-size: 8pt">(click para ver información)</font></summary><br>';
		html += '<strong style="color:#8097ba;">' + token + 'settoursrankconfig</strong> [sala, configuración] - administra el Tour Ladder mensual.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'resettourleaderboards</strong> [sala] - reinicia solo el Tour Ladder mensual de una sala.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'backuplb</strong> [sala] - genera una copia de seguridad del ranking.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualpointsadd</strong> [usuario, puntos, sala opcional, año opcional] - ajusta los puntos anuales.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualpointsreset</strong> [usuario], [año] - reinicia los puntos anuales de un usuario.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'annualpointsresetyear</strong> [año], confirm - reinicia el ranking anual y guarda una copia de seguridad.<br>';
		html += 'El reinicio anual no modifica los datos mensuales de Tour Ladder.<br>';
		html += '<strong style="color:#8097ba;">' + token + 'tourldbcustom</strong> create|config|reset|remove|rename - administra las tablas personalizadas.<br>';
		html += '</details></li></ul>';
		html += '<b>Créditos</b><small><ul>';
		html += '<li><b><font color=#a631ba>AlfaStorm</font></b> — Desarrollo (código original para bot)</li>';
		html += '<li><b><font color=#168be3>n128</font></b> — Contribuidor</li>';
		html += '<li><b><font color=#b24a58>alexander90281</font></b> — Códigos, diseño y mantenimiento del bot</li>';
		html += '</ul></small>';
		const htmlNoNewlines = html.replace(/\r?\n/g, '');
		this.send('/sendhtmlpage ' + Text.escapeHTML(this.byIdent.id) + ', lbhelp, ' + htmlNoNewlines, Text.mainRoom(App));
	},

	rank: "toursrank",
	toursrank: function (App) {
		this.setLangFile(Lang_File);
		let user = Text.toId(this.args[0]) || this.byIdent.id;
		let room = this.parseRoomAliases(Text.toRoomid(this.args[1])) || this.room;
		if (!user || !room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('user'), optional: true }, { desc: this.usageTrans('room'), optional: true }));
		}

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.config.modules.tourldbcustom) {
			const customConfig = App.config.modules.tourldbcustom;
			const Mod = App.modules.tourldbcustom.system;
			const tableId = Mod.findAlias(Text.toId(room));

			if (customConfig[tableId] && (this.args[1] || customConfig[tableId].room === this.room)) {
				// Custom table found
				this.cmd = 'tourldbcustom';
				this.arg = "rank" + ", " + tableId + "," + user;
				this.args = ["rank", tableId, user];
				this.parser.exec(this);
			} else {
				this.cmd = 'toursrankh';
				this.parser.exec(this);
			}
		} else {
			this.cmd = 'toursrankh';
			this.parser.exec(this);
		}
	},

	rankh: "toursrankh",
	toursrankh: function (App) {
		this.setLangFile(Lang_File);
		const Config = App.config.modules.tourleaderboards;
		let mod = App.modules.tourleaderboards.system;
		let user = Text.toId(this.args[0]) || this.byIdent.id;
		let room = this.parseRoomAliases(Text.toRoomid(this.args[1])) || this.room;
		if (!user || !room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('user'), optional: true }, { desc: this.usageTrans('room'), optional: true }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		if (user.length > 19) {
			return this.errorReply(this.mlt(1));
		}
		let rank = mod.getUserPoints(room, user);
		let txt = this.mlt(2) + " " + Chat.bold(rank.name) + " " +
			this.mlt('in') + " " + Chat.italics(this.parser.getRoomTitle(room)) + " | ";
		txt += this.mlt(3) + ": " + toDecimalFormat(rank.points) + " | ";
		txt += this.mlt(4) + ": " + rank.wins + ", " + this.mlt(5) +
			": " + rank.finals + ", " + this.mlt(6) + ": " + rank.semis + ". ";
		txt += this.mlt(7) + ": " + rank.tours + " " + this.mlt(8) +
			", " + rank.battles + " " + this.mlt(9) + " (" + this.mlt('ratio') + " = " + toDecimalFormat(rank.ratio) + ").";
		this.restrictReply(txt, 'toursrank');
	},

	top: function (App) {
		this.setLangFile(Lang_File);
		let room = this.parseRoomAliases(Text.toRoomid(this.args[0])) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.config.modules.tourldbcustom) {
			const customConfig = App.config.modules.tourldbcustom;
			const Mod = App.modules.tourldbcustom.system;
			const tableId = Mod.findAlias(Text.toId(room));

			if (customConfig[tableId] && (this.arg || customConfig[tableId].room === this.room)) {
				// Custom table found
				this.cmd = 'tourldbcustom';
				this.arg = "top" + ", " + tableId;
				this.args = ["top", tableId];
				this.parser.exec(this);
			} else {
				this.cmd = 'toph';
				this.arg = room;
				this.args = [room];
				this.parser.exec(this);
			}
		} else {
			this.cmd = 'toph';
			this.arg = room;
			this.args = [room];
			this.parser.exec(this);
		}
	},

	toph: function (App) {
		this.setLangFile(Lang_File);
		const Config = App.config.modules.tourleaderboards;
		let mod = App.modules.tourleaderboards.system;
		let room = this.parseRoomAliases(Text.toRoomid(this.args[0])) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		let top = mod.getTop(room);
		if (!top || !top.length) {
			return this.restrictReply(this.mlt(10) + " " + Chat.italics(room) + " " + this.mlt(11), "rank");
		}

		let server = App.config.server.url;

		if (this.getRoomType(this.room) === 'chat' && botCanHtml(this.room, App) && this.can('toursrank', this.room)) {
			// Send html table in chat
			let html = '<h3 style="text-align:center;">' + Text.escapeHTML(this.parser.getRoomTitle(room)) + " | " + Text.escapeHTML(this.mlt(25)) + '</h3><div style="overflow: auto; height: 120px; width: 100%;">';

			html += '<table border="1" cellspacing="0" cellpadding="3" style="min-width:100%;">';

			html += '<tr>';
			html += '<th>#</th>';
			html += '<th>' + Text.escapeHTML(this.mlt("user")) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(3)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(4)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(5)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(6)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(27)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(26)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt("ratio")) + '</th>';
			html += '</tr>';

			for (let i = 0; i < 10 && i < top.length; i++) {
				html += '<tr>';

				html += '<td style="text-align:center;"><b>' + (i + 1) + '</b></td>';

				html += '<td><b>' + Text.escapeHTML(top[i][0]) + '</b></td>';

				html += '<td>' + toDecimalFormat(top[i][6]) + '</td>';

				html += '<td>' + top[i][1] + '</td>';

				html += '<td>' + top[i][2] + '</td>';

				html += '<td>' + top[i][3] + '</td>';

				html += '<td>' + top[i][4] + '</td>';

				html += '<td>' + top[i][5] + '</td>';

				html += '<td>' + toDecimalFormat(top[i][4] / (top[i][5] || 1)) + '</td>';

				html += '</tr>';
			}

			html += '</table>';

			html += '<p>' + Text.escapeHTML(this.mlt(28)) + ': ' + Text.escapeHTML(Config[room].cleanPoint || "-") + '</p>';

			if (server) {
				let fullTablelink;
				if (server.charAt(server.length - 1) === '/') {
					fullTablelink = App.config.server.url + 'tourtable/' + room + '/get';
				} else {
					fullTablelink = App.config.server.url + '/tourtable/' + room + '/get';
				}

				html += '<p>' + Text.escapeHTML(this.mlt(29)) + ': <a href="' + fullTablelink + '">' + fullTablelink + '</a></p>';
			}

			html += '</div>';

			this.send("/addhtmlbox " + html, this.room);
		} else {
			// Send text message
			let topResults = [];
			for (let i = 0; i < 5 && i < top.length; i++) {
				topResults.push(Chat.italics("#" + (i + 1)) + " " + Chat.bold(top[i][0]) + " (" + toDecimalFormat(top[i][6]) + ")");
			}

			let spl = new LineSplitter(App.config.bot.maxMessageLength);

			spl.add(Chat.bold(this.parser.getRoomTitle(room)) + " | " + topResults.join(", ") + " | ");

			if (server) {
				if (server.charAt(server.length - 1) === '/') {
					spl.add(App.config.server.url + 'tourtable/' + room + '/get');
				} else {
					spl.add(App.config.server.url + '/tourtable/' + room + '/get');
				}
			}

			this.restrictReply(spl.getLines(), "toursrank");
		}
	},

	lb: function (App) {
        this.setLangFile(Lang_File);
        const Config = App.config.modules.tourleaderboards;
        if (!this.can('tourlb', this.room) && !this.isPM) return this.replyAccessDenied('tourlb');
        let mod = App.modules.tourleaderboards.system;
        let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
        if (!room) {
            return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
        }
        if (!Config[room]) {
            return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
        }
        let html = '';
        if (this.isPM) {
            html += mod.generateTableCom(room);
            this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispano Leaderboard, ' + html, Text.mainRoom(App));
        } else {
            html += '<div align="center" style="padding:5px;" class="infobox-limited">' + mod.generateTableCom(room) + '</div>';
            this.send('/adduhtml phbot' + ',' + html, this.room);
        }
    },

	backuplb: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');
		const mod = App.modules.tourleaderboards.system;
		const Config = App.config.modules.tourleaderboards;
		const room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
        if (!room) return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		if (!Config[room]) return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		const top = mod.getTop(room);
		const today = new Date();
		const topResults = [];
		topResults.push(today.toUTCString());
		for (let i = 0; i < top.length; i++) {
			topResults.push(`#${i + 1} ${top[i][0]} ${toDecimalFormat(top[i][6])}`);
		}
		Pastie.upload(topResults.join('\n'), function (link, err) {
			if (err) {
				this.pmReply('Error durante la creación de los datos. No fue posible disponer del servicio de pastie.');
			} else {
				this.pmReply(`Backup de los datos de la leaderboard a la fecha de __${today.toUTCString()}__: ${link}`);
			}
		}.bind(this));
	},

	top5: function (App) {
		this.setLangFile(Lang_File);
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.config.modules.tourldbcustom) {
			const customConfig = App.config.modules.tourldbcustom;
			const Mod = App.modules.tourldbcustom.system;
			const tableId = Mod.findAlias(Text.toId(room));

			if (customConfig[tableId] && (this.arg || customConfig[tableId].room === this.room)) {
				// Custom table found
				this.cmd = 'tourldbcustom';
				this.arg = "top5" + ", " + tableId;
				this.args = ["top5", tableId];
				this.parser.exec(this);
			} else {
				this.cmd = 'toph5';
				this.arg = room;
				this.args = [room];
				this.parser.exec(this);
			}
		} else {
			this.cmd = 'toph5';
			this.arg = room;
			this.args = [room];
			this.parser.exec(this);
		}
	},

	top5h: "toph5",
	toph5: function (App) {
		this.setLangFile(Lang_File);
		const Config = App.config.modules.tourleaderboards;
		let mod = App.modules.tourleaderboards.system;
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}
		let top = mod.getTop(room);
		if (!top || !top.length) {
			return this.restrictReply(this.mlt(10) + " " + Chat.italics(room) + " " + this.mlt(11), "rank");
		}

		//let server = App.config.server.url;

		let topResults = [];
		for (let i = 0; i < 5 && i < top.length; i++) {
			topResults.push(Chat.italics("#" + (i + 1)) + " " + Chat.bold(top[i][0]) + " (" + toDecimalFormat(top[i][6]) + ")");
		}
		this.restrictReply(Chat.bold(this.parser.getRoomTitle(room)) + " | " + topResults.join(", "), "toursrank");
    },

	toursrankconfig: function (App) {
		this.setLangFile(Lang_File);
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.config.modules.tourldbcustom) {
			const customConfig = App.config.modules.tourldbcustom;
			const Mod = App.modules.tourldbcustom.system;
			const tableId = Mod.findAlias(Text.toId(room));

			if (customConfig[tableId] && (this.arg || customConfig[tableId].room === this.room)) {
				// Custom table found
				this.cmd = 'tourldbcustom';
				this.arg = "info" + ", " + tableId;
				this.args = ["info", tableId];
				this.parser.exec(this);
			} else {
				this.cmd = 'toursrankconfigh';
				this.arg = room;
				this.args = [room];
				this.parser.exec(this);
			}
		} else {
			this.cmd = 'toursrankconfigh';
			this.arg = room;
			this.args = [room];
			this.parser.exec(this);
		}
	},

	toursrankconfigh: function (App) {
		this.setLangFile(Lang_File);
		const Config = App.config.modules.tourleaderboards;
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		this.restrictReply(this.mlt(18) + " " + Chat.italics(this.parser.getRoomTitle(room)) + ": " +
			Chat.bold(Config[room].winner) + " " + this.mlt(19) + ", " + Chat.bold(Config[room].finalist) +
			" " + this.mlt(20) + ", " + Chat.bold(Config[room].semifinalist) + " " + this.mlt(21) +
			", " + Chat.bold(Config[room].battle) + " " + this.mlt(22) + "." +
			(Config[room].onlyOfficial ? (" " + this.mlt(23) + ".") : "") +
			(Config[room].useratio ? (" " + this.mlt(24) + ".") : ""), "toursrank");
	},

	settoursrankconfig: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');
		const Config = App.config.modules.tourleaderboards;

		let room = this.parseRoomAliases(Text.toRoomid(this.args[0]));
		if (!room || this.args.length < 2) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }, { desc: 'win: N', optional: true }, { desc: 'final: N', optional: true }, { desc: 'semi_final: N', optional: true }, { desc: 'battle_win: N', optional: true }, { desc: 'use_ratio: yes/no', optional: true }, { desc: 'only_official: yes/no', optional: true }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		let newConfig = {
			onlyOfficial: Config[room].onlyOfficial,
			winner: Config[room].winner,
			finalist: Config[room].finalist,
			semifinalist: Config[room].semifinalist,
			battle: Config[room].battle,
			useratio: Config[room].useratio,
		};

		for (let i = 1; i < this.args.length; i++) {
			let arg = this.args[i].trim();
			let parts = arg.split(":");

			if (parts.length < 2) {
				return this.errorReply(this.usage({ desc: this.usageTrans('room') }, { desc: 'win: N', optional: true }, { desc: 'final: N', optional: true }, { desc: 'semi_final: N', optional: true }, { desc: 'battle_win: N', optional: true }, { desc: 'use_ratio: yes/no', optional: true }, { desc: 'only_official: yes/no', optional: true }));
			}

			let key = Text.toId(parts[0]);
			let val = parseInt(parts[1].trim()) || 0;
			let valBool = ['y', 'yes', 'true', '1'].indexOf(Text.toId(parts[1])) >= 0;

			switch (key) {
				case "win":
				case "winner":
					newConfig.winner = val;
					break;
				case "final":
				case "finalist":
					newConfig.finalist = val;
					break;
				case "semi":
				case "semifinal":
				case "semifinalist":
					newConfig.semifinalist = val;
					break;
				case "battle":
				case "battlewin":
					newConfig.battle = val;
					break;
				case "official":
				case "onlyofficial":
					newConfig.onlyOfficial = valBool;
					break;
				case "ratio":
				case "useratio":
					newConfig.useratio = valBool;
					break;
				default:
					return this.errorReply(this.usage({ desc: this.usageTrans('room') }, { desc: 'win: N', optional: true }, { desc: 'final: N', optional: true }, { desc: 'semi_final: N', optional: true }, { desc: 'battle_win: N', optional: true }, { desc: 'use_ratio: yes/no', optional: true }, { desc: 'only_official: yes/no', optional: true }));
			}
		}

		Config[room].onlyOfficial = newConfig.onlyOfficial;
		Config[room].winner = newConfig.winner;
		Config[room].finalist = newConfig.finalist;
		Config[room].semifinalist = newConfig.semifinalist;
		Config[room].battle = newConfig.battle;
		Config[room].useratio = newConfig.useratio;

		App.db.write();
		App.modules.tourleaderboards.system.generateTable(room);
		this.addToSecurityLog();

		this.restrictReply(this.mlt(18) + " " + Chat.italics(this.parser.getRoomTitle(room)) + ": " +
			Chat.bold(Config[room].winner) + " " + this.mlt(19) + ", " + Chat.bold(Config[room].finalist) +
			" " + this.mlt(20) + ", " + Chat.bold(Config[room].semifinalist) + " " + this.mlt(21) +
			", " + Chat.bold(Config[room].battle) + " " + this.mlt(22) + "." +
			(Config[room].onlyOfficial ? (" " + this.mlt(23) + ".") : "") +
			(Config[room].useratio ? (" " + this.mlt(24) + ".") : ""), "toursrank");
	},

	annualpoints: function (App) {
		const mod = App.modules.tourleaderboards.system;
		const parts = this.arg.split(',').map(part => part.trim());
		const userid = Text.toId(parts[0]) || this.byIdent.id;
		let year;
		if (parts[1]) {
			if (!/^\d{1,4}$/.test(parts[1])) {
				return this.errorReply('Uso: ' + this.token + 'annualpoints [usuario opcional], [año opcional]');
			}
			year = Number(parts[1]);
		}
		try {
			const points = mod.getTotalAnnualPoints(userid, year);
			const annualYear = mod.getAnnualYear(year);
			this.restrictReply('Puntos anuales de ' + Text.escapeHTML(userid) + ' en ' + annualYear + ': ' + points + '.');
		} catch (err) {
			return this.errorReply(err.message);
		}
	},

	annualrank: function (App) {
		const mod = App.modules.tourleaderboards.system;
		const parts = this.arg.split(',').map(part => part.trim());
		const userid = Text.toId(parts[0]) || this.byIdent.id;
		let year;
		if (parts[1]) {
			if (!/^\d{1,4}$/.test(parts[1])) {
				return this.errorReply('Uso: ' + this.token + 'annualrank [usuario opcional], [año opcional]');
			}
			year = Number(parts[1]);
		}
		try {
			const annualYear = mod.getAnnualYear(year);
			const entry = mod.getAnnualRank(userid, annualYear);
			if (!entry) {
				return this.restrictReply(Text.escapeHTML(userid) + ' no tiene puntos en el ranking anual de ' + annualYear + '.');
			}
			this.restrictReply(entry.rank + ' ' + Text.escapeHTML(entry.name) + ' | ' + entry.points + ' puntos en ' + annualYear + '.');
		} catch (err) {
			return this.errorReply(err.message);
		}
	},

	annualtop: function (App) {
		const mod = App.modules.tourleaderboards.system;
		const yearText = this.arg.trim();
		if (yearText && !/^\d{1,4}$/.test(yearText)) {
			return this.errorReply('Uso: ' + this.token + 'annualtop [año opcional]');
		}
		try {
			const year = mod.getAnnualYear(yearText ? Number(yearText) : undefined);
			const ranking = mod.getAnnualRanking(year, 10);
			if (!ranking.length) return this.restrictReply('El ranking anual de ' + year + ' está vacío.');
			const results = ranking.map(entry => entry.rank + ' ' + Text.escapeHTML(entry.name) + ' (' + entry.points + ')');
			this.restrictReply('Ranking anual ' + year + ': ' + results.join(', ') + '.');
		} catch (err) {
			return this.errorReply(err.message);
		}
	},

	annualtoph: 'annualtop5',
	annualtop5h: 'annualtop5',
	annualtop5: function (App) {
		const mod = App.modules.tourleaderboards.system;
		const yearText = this.arg.trim();
		if (yearText && !/^\d{1,4}$/.test(yearText)) {
			return this.errorReply('Uso: ' + this.token + 'annualtop5 [año opcional]');
		}
		let year, ranking;
		try {
			year = mod.getAnnualYear(yearText ? Number(yearText) : undefined);
			ranking = mod.getAnnualRanking(year, 5);
		} catch (err) {
			return this.errorReply(err.message);
		}
		if (this.getRoomType(this.room) === 'chat' && canSendTournamentHtml(this.room, App)) {
			let html = '<div class="infobox"><b>Top 5 anual ' + year + '</b>';
			html += '<table><tr><th>Puesto</th><th>Usuario</th><th>Puntos</th></tr>';
			for (const entry of ranking) {
				html += '<tr><td>' + Text.escapeHTML(entry.rank) + '</td><td>' +
					Text.escapeHTML(entry.name) + '</td><td>' + entry.points + '</td></tr>';
			}
			if (!ranking.length) html += '<tr><td colspan="3">El ranking está vacío.</td></tr>';
			html += '</table></div>';
			return App.bot.sendTo(this.room, '/adduhtml annual-top5-' + Text.toRoomid(this.room) + ', ' + html);
		}
		if (!ranking.length) return this.restrictReply('El ranking anual de ' + year + ' está vacío.');
		const results = ranking.map(entry => entry.rank + ' ' + entry.name + ' (' + entry.points + ')');
		return this.restrictReply('Top 5 anual ' + year + ': ' + results.join(', ') + '.');
	},

	annualpointsset: 'annualpointsadd',
	annualpointsadd: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');
		let parts = this.arg.split(',').map(p => p.trim());
		let userid = Text.toId(parts[0]);
		let points = parseInt(parts[1]);
		let room = Text.toRoomid(parts[2]) || '_manual';
		let year = parseInt(parts[3]) || new Date().getFullYear();
		if (!userid || isNaN(points)) {
			return this.errorReply('Uso: ' + this.token + 'annualpointsadd [usuario], [puntos], [sala opcional], [año opcional]');
		}
		let isSet = Text.toId(this.cmd) === 'annualpointsset';
		const mod = App.modules.tourleaderboards.system;
		const total = isSet ?
			mod.setAnnualPoints(userid, points, year, room) :
			mod.addAnnualPoints(userid, points, year, room);
		this.restrictReply('Puntos anuales actualizados para ' + userid + ': ' + total + '.');
	},

	annualpointsreset: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');
		let parts = this.arg.split(',').map(p => p.trim());
		let userid = Text.toId(parts[0]);
		let year = parseInt(parts[1]) || new Date().getFullYear();
		if (!userid) return this.errorReply('Uso: ' + this.token + 'annualpointsreset [usuario], [año opcional]');
		App.modules.tourleaderboards.system.resetAnnualPoints(userid, year);
		this.restrictReply('Puntos anuales reiniciados para ' + userid + ' en ' + year + '.');
	},

	annualpointsresetyear: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');
		const parts = this.arg.split(',').map(part => part.trim());
		if (!/^\d{1,4}$/.test(parts[0]) || parts.length !== 2 || parts[1].toLowerCase() !== 'confirm') {
			return this.errorReply('Uso: ' + this.token + 'annualpointsresetyear [año], confirm');
		}
		const year = Number(parts[0]);
		if (year < 1 || year > 9999) {
			return this.errorReply('Uso: ' + this.token + 'annualpointsresetyear [año], confirm');
		}
		const backupKey = App.modules.tourleaderboards.system.resetAnnualRanking(year);
		this.restrictReply('Puntos anuales reiniciados para el año ' + year + '. Copia de seguridad: ' + backupKey + '.');
	},

	resettourleaderboards: function (App) {
		this.setLangFile(Lang_File);
		if (!this.can('tourldbconfig', this.room)) return this.replyAccessDenied('tourldbconfig');

		const Config = App.config.modules.tourleaderboards;

		let room = this.parseRoomAliases(Text.toRoomid(this.arg));

		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		const data = App.modules.tourleaderboards.system.data[room] || {};

		App.modules.tourleaderboards.system.data[room] = Object.create(null);

		const now = new Date();
		Config[room].cleanPoint = now.toString();
		App.db.write();
		App.modules.tourleaderboards.system.db.write();
		App.modules.tourleaderboards.system.generateTable(room);

		this.addToSecurityLog();

		let key = App.data.temp.createTempFile(
			"<html>" +
			"<body><p>" +
			JSON.stringify(data) +
			"</p></body>" +
			"</html>"
		);

		this.reply(this.mlt(30) + " " + Chat.italics(this.parser.getRoomTitle(room)) + ". " + this.mlt(31) + ": " + App.server.getControlPanelLink('/temp/' + key));
	},

	top100: "tourleaderboards",
	tourleaderboards: function (App) {
		this.setLangFile(Lang_File);
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.config.modules.tourldbcustom) {
			const customConfig = App.config.modules.tourldbcustom;
			const Mod = App.modules.tourldbcustom.system;
			const tableId = Mod.findAlias(Text.toId(room));

			if (customConfig[tableId] && (this.arg || customConfig[tableId].room === this.room)) {
				// Custom table found
				this.cmd = 'tourldbcustom';
				this.arg = "top100" + ", " + tableId;
				this.args = ["top100", tableId];
				this.parser.exec(this);
			} else {
				this.cmd = 'tourleaderboardsh';
				this.arg = room;
				this.args = [room];
				this.parser.exec(this);
			}
		} else {
			this.cmd = 'tourleaderboardsh';
			this.arg = room;
			this.args = [room];
			this.parser.exec(this);
		}
	},

	top100h: "tourleaderboardsh",
	toph100: "tourleaderboardsh",
	tourleaderboardsh: function (App) {
		this.setLangFile(Lang_File);
		const Config = App.config.modules.tourleaderboards;
		let mod = App.modules.tourleaderboards.system;
		let server = App.config.server.url;
		let room = this.parseRoomAliases(Text.toRoomid(this.arg)) || this.room;
		if (!room) {
			return this.errorReply(this.usage({ desc: this.usageTrans('room') }));
		}

		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}

		if (this.getRoomType(this.room) === 'chat' && botCanHtml(this.room, App) && this.can('toursrank', this.room)) {
			// Get top 100
			let top = mod.getTop(room);
			if (!top || !top.length) {
				return this.restrictReply(this.mlt(10) + " " + Chat.italics(room) + " " + this.mlt(11), "rank");
			}

			// Send html table in chat
			let html = '<h3 style="text-align:center;">' + Text.escapeHTML(this.parser.getRoomTitle(room)) + " | " + Text.escapeHTML(this.mlt(25)) + '</h3><div style="overflow: auto; height: 120px; width: 100%;">';

			html += '<table border="1" cellspacing="0" cellpadding="3" style="min-width:100%;">';

			html += '<tr>';
			html += '<th>#</th>';
			html += '<th>' + Text.escapeHTML(this.mlt("user")) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(3)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(4)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(5)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(6)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(27)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt(26)) + '</th>';
			html += '<th>' + Text.escapeHTML(this.mlt("ratio")) + '</th>';
			html += '</tr>';

			for (let i = 0; i < 100 && i < top.length; i++) {
				html += '<tr>';

				html += '<td style="text-align:center;"><b>' + (i + 1) + '</b></td>';

				html += '<td><b>' + Text.escapeHTML(top[i][0]) + '</b></td>';

				html += '<td>' + toDecimalFormat(top[i][6]) + '</td>';

				html += '<td>' + top[i][1] + '</td>';

				html += '<td>' + top[i][2] + '</td>';

				html += '<td>' + top[i][3] + '</td>';

				html += '<td>' + top[i][4] + '</td>';

				html += '<td>' + top[i][5] + '</td>';

				html += '<td>' + toDecimalFormat(top[i][4] / (top[i][5] || 1)) + '</td>';

				html += '</tr>';
			}

			html += '</table>';

			html += '<p>' + Text.escapeHTML(this.mlt(28)) + ': ' + Text.escapeHTML(Config[room].cleanPoint || "-") + '</p>';

			if (server) {
				let fullTablelink;
				if (server.charAt(server.length - 1) === '/') {
					fullTablelink = App.config.server.url + 'tourtable/' + room + '/get';
				} else {
					fullTablelink = App.config.server.url + '/tourtable/' + room + '/get';
				}

				html += '<p>' + Text.escapeHTML(this.mlt(29)) + ': <a href="' + fullTablelink + '">' + fullTablelink + '</a></p>';
			}

			html += '</div>';

			this.send("/addhtmlbox " + html, this.room);
		} else {
			if (!server) {
				return this.pmReply(this.mlt(13));
			}
			if (server.charAt(server.length - 1) === '/') {
				return this.restrictReply(App.config.server.url + 'tourtable/' + room + '/get', 'toursrank');
			} else {
				return this.restrictReply(App.config.server.url + '/tourtable/' + room + '/get', 'toursrank');
			}
		}
	},

	"tourofficial": "official",
	official: function (App) {
		this.setLangFile(Lang_File);

		if (this.arg && this.args.length === 1) {
			const tableId = Text.toId(this.arg);
			if (tableId && App.modules.tourldbcustom && App.modules.tourldbcustom.system) {
				this.cmd = 'tourldbcustom';
				this.arg = "official" + ", " + tableId;
				this.args = ["official", tableId];
				this.parser.exec(this);
				return;
			}
		}

		const Config = App.config.modules.tourleaderboards;
		if (!this.can('tourofficial', this.room)) return this.replyAccessDenied('tourofficial');
		let mod = App.modules.tourleaderboards.system;
		let room = this.room;
		if (!room || this.getRoomType(room) !== 'chat') {
			return this.errorReply(this.mlt('nochat'));
		}
		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}
		if (!mod.tourData[room]) {
			return this.errorReply(this.mlt(12));
		}
		if (!mod.isOfficial[room]) {
			mod.isOfficial[room] = true;
			this.reply(this.mlt(14));
		} else {
			this.errorReply(this.mlt(15));
		}
	},

	"tourunofficial": "unofficial",
	unofficial: function (App) {
		this.setLangFile(Lang_File);

		let room = this.room;

		if (App.modules.tourldbcustom && App.modules.tourldbcustom.system && App.modules.tourldbcustom.system.isOfficial[room]) {
			this.cmd = 'tourldbcustom';
			this.arg = "unofficial";
			this.args = ["unofficial"];
			this.parser.exec(this);
			return;
		}

		const Config = App.config.modules.tourleaderboards;
		if (!this.can('tourofficial', this.room)) return this.replyAccessDenied('tourofficial');
		let mod = App.modules.tourleaderboards.system;

		if (!room || this.getRoomType(room) !== 'chat') {
			return this.errorReply(this.mlt('nochat'));
		}
		if (!Config[room]) {
			return this.errorReply(this.mlt(0) + " " + Chat.italics(room));
		}
		if (!mod.tourData[room]) {
			return this.errorReply(this.mlt(12));
		}
		if (mod.isOfficial[room]) {
			mod.isOfficial[room] = false;
			this.reply(this.mlt(16));
		} else {
			this.errorReply(this.mlt(17));
		}
	},
};
