/**
 * Bot Module: Tour Leaderboards
 */

'use strict';

//const Top_Table_Length = 100;
//const Valid_Formats = ['[Gen 8] OU', '[Gen 8] Ubers', '[Gen 8] UU', '[Gen 8] LC', '[Gen 8] Doubles OU', '[Gen 8] VGC 2021 Series 10', '[Gen 8] National Dex', '[Gen 7] OU', '[Gen 7] Ubers', '[Gen 7] UU', '[Gen 6] OU', '[Gen 5] OU', '[Gen 4] OU', '[Gen 3] OU'];

const Path = require('path');
const FileSystem = require('fs');
const Text = Tools('text');
const parseTourTree = Tools('tour-tree');
const checkDir = Tools('checkdir');
const color = Tools('util');
const AnnualPoints = require('./annual-points.js');
const Db = AnnualPoints.Db;

const MIN_PLAYERS_FOR_OFFICIAL_TOUR = 5;

function getAnnualTourPayout(participantCount) {
	if (participantCount > 10) return { winner: 5, finalist: 2 };
	if (participantCount > 5) return { winner: 3, finalist: 1 };
	return { winner: 0, finalist: 0 };
}

exports.getAnnualTourPayout = getAnnualTourPayout;

function botCanHtml(room, App) {
	let roomid = Text.toRoomid(room);
	let roomData = App.bot && App.bot.rooms && App.bot.rooms[roomid];
	let botid = Text.toId(App.bot.getBotNick());
	let rank = roomData && roomData.users && roomData.users[botid];
	return !rank || ['*', '@', '#', '&', '~'].includes(rank) ||
		App.parser.equalOrHigherGroup({ group: rank }, 'bot');
}

exports.botCanHtml = botCanHtml;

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

function isEven(num) {
    return (num % 2) === 0;
}

function isOdd(num) {
    return !isEven(num);
}

function nameColor(name, bold) {
    return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
}

exports.setup = function (App) {
	if (!App.config.modules.tourleaderboards) {
		App.config.modules.tourleaderboards = Object.create(null);
	}

	checkDir(Path.resolve(App.dataDir, 'tour-tables/'));

	class TourLeaderBoardsModule {
		constructor() {
			this.db = App.dam.getDataBase('leaderloards.json');
			this.data = this.db.data;
			this.tourData = Object.create(null);
			this.isOfficial = Object.create(null);
			this.completedTours = Object.create(null);
		}

		addUser(room, user, type, auxData) {
			let ladder = this.data;
			let userid = Text.toId(user);
			if (!ladder[room]) ladder[room] = Object.create(null);
			if (!ladder[room][userid]) ladder[room][userid] = [user, 0, 0, 0, 0, 0];
			switch (type) {
				case 'A':
					ladder[room][userid][0] = user; //update user name
					ladder[room][userid][5]++;
					break;
				case 'W':
					ladder[room][userid][1]++;
					break;
				case 'F':
					ladder[room][userid][2]++;
					break;
				case 'S':
					ladder[room][userid][3]++;
					break;
				case 'B':
					let val = parseInt(auxData);
					if (!val) return;
					ladder[room][userid][4] += val;
					break;
			}
		}

		getTop(room) {
			let ladder = this.data;
			let config = App.config.modules.tourleaderboards[room];
			if (!config) return null;
			let points = {
				winner: config.winner || 0,
				finalist: config.finalist || 0,
				semifinalist: config.semifinalist || 0,
				battle: config.battle || 0,
			};
			if (!ladder[room]) return [];
			let top = [];
			let rank = 0;
			let bannedUsers = new Set((config.banned || "").split(",").map(Text.toId).filter(a => !!a));
			for (let u in ladder[room]) {
				if (bannedUsers.has(u)) {
					continue;
				}
				rank = (points.winner * ladder[room][u][1]) + (points.finalist * ladder[room][u][2]) +
					(points.semifinalist * ladder[room][u][3]) + (points.battle * ladder[room][u][4]);
				if (config.useratio) {
					rank = rank * (ladder[room][u][4] / ladder[room][u][5]);
				}
				top.push(ladder[room][u].concat([rank]));
			}
			return top.sort(function (a, b) {
				if (a[6] !== b[6]) return b[6] - a[6]; //Points
				if (a[1] !== b[1]) return b[1] - a[1]; //Wins
				if (a[2] !== b[2]) return b[2] - a[2]; //Finals
				if (a[3] !== b[3]) return b[3] - a[3]; //Semis
				if (a[4] !== b[4]) return b[4] - a[4]; //Battles
				if (a[5] !== b[5]) return b[5] - a[5]; //Tours played
				return 0;
			});
		}

		getUserPoints(room, user) {
			let userid = Text.toId(user);
			let ladder = this.data;
			let config = App.config.modules.tourleaderboards[room];
			if (!config) return null;
			let points = {
				winner: config.winner || 0,
				finalist: config.finalist || 0,
				semifinalist: config.semifinalist || 0,
				battle: config.battle || 0,
			};
			let res = {
				name: user,
				room: room,
				wins: 0,
				finals: 0,
				semis: 0,
				battles: 0,
				tours: 0,
				points: 0,
				ratio: 0,
			};
			if (!ladder[room] || !ladder[room][userid]) return res;
			res.name = ladder[room][userid][0];
			res.wins = ladder[room][userid][1];
			res.finals = ladder[room][userid][2];
			res.semis = ladder[room][userid][3];
			res.battles = ladder[room][userid][4];
			res.tours = ladder[room][userid][5];
			res.ratio = ladder[room][userid][4] / ladder[room][userid][5];
			res.points = (points.winner * res.wins) + (res.finals * points.finalist) +
				(res.semis * points.semifinalist) + (res.battles * points.battle);
			if (config.useratio) {
				res.points = res.points * (ladder[room][userid][4] / ladder[room][userid][5]);
			}
			return res;
		}

		getAnnualPoints(room, user, year) {
			year = this.getAnnualYear(year);
			let annual = Db('annualTournamentPoints').get(String(year), {});
			let userid = Text.toId(user);
			return annual[room] && typeof annual[room][userid] === 'number' ?
				annual[room][userid] :
				0;
		}

		getAnnualYear(year) {
			if (year === undefined || year === null || year === '') {
				return new Date().getFullYear();
			}
			year = Number(year);
			if (!Number.isInteger(year) || year < 1 || year > 9999) {
				throw new Error('Invalid annual ranking year');
			}
			return year;
		}

		getTotalAnnualPoints(user, year) {
			year = this.getAnnualYear(year);
			return AnnualPoints.getTotal(Text.toId(user), year);
		}

		addAnnualPoints(userid, points, year, room) {
			userid = Text.toId(userid);
			points = Number(points);
			year = this.getAnnualYear(year);
			if (!userid || !Number.isFinite(points)) {
				throw new Error('A valid user and points value are required');
			}
			room = Text.toRoomid(room) || '_manual';
			let annual = Db('annualTournamentPoints').get(String(year), {});
			if (!annual[room]) annual[room] = Object.create(null);
			annual[room][userid] = (annual[room][userid] || 0) + points;
			Db('annualTournamentPoints').set(String(year), annual);
			return annual[room][userid];
		}

		setAnnualPoints(userid, points, year, room) {
			userid = Text.toId(userid);
			points = Number(points);
			year = this.getAnnualYear(year);
			if (!userid || !Number.isFinite(points)) {
				throw new Error('A valid user and points value are required');
			}
			room = Text.toRoomid(room) || '_manual';
			let annual = Db('annualTournamentPoints').get(String(year), {});
			if (!annual[room]) annual[room] = Object.create(null);
			annual[room][userid] = points;
			Db('annualTournamentPoints').set(String(year), annual);
			return points;
		}

		getAnnualRanking(year, limit) {
			year = this.getAnnualYear(year);
			const annual = Db('annualTournamentPoints').get(String(year), {});
			const totals = Object.create(null);
			for (const room of Object.keys(annual)) {
				const roomPoints = annual[room];
				if (!roomPoints || typeof roomPoints !== 'object') continue;
				for (const userid of Object.keys(roomPoints)) {
					const points = roomPoints[userid];
					if (typeof points !== 'number' || !Number.isFinite(points)) continue;
					totals[userid] = (totals[userid] || 0) + points;
				}
			}
			const ranking = Object.keys(totals).map(userid => ({
				userid: userid,
				name: userid,
				points: totals[userid],
			})).sort((a, b) => b.points - a.points || a.userid.localeCompare(b.userid));

			let previousPoints = null;
			let rank = 0;
			for (let i = 0; i < ranking.length; i++) {
				if (ranking[i].points !== previousPoints) rank = i + 1;
				ranking[i].rank = '#' + rank;
				previousPoints = ranking[i].points;
			}
			if (limit !== undefined && limit !== null) {
				limit = Number(limit);
				if (!Number.isInteger(limit) || limit < 0) {
					throw new Error('Ranking limit must be a non-negative integer');
				}
				return ranking.slice(0, limit);
			}
			return ranking;
		}

		getAnnualRank(userid, year) {
			userid = Text.toId(userid);
			if (!userid) return null;
			return this.getAnnualRanking(year).find(entry => entry.userid === userid) || null;
		}

		resetAnnualRanking(year) {
			year = this.getAnnualYear(year);
			const yearKey = String(year);
			const annualDb = Db('annualTournamentPoints');
			const annual = annualDb.get(yearKey, {});
			const backupDb = Db('annualTournamentPointsBackups');
			const createdAt = new Date().toISOString();
			const backupBase = yearKey + '-' + createdAt.replace(/[-:.]/g, '');
			let backupKey = backupBase;
			let suffix = 1;
			while (backupDb.get(backupKey, null) !== null) {
				backupKey = backupBase + '-' + suffix++;
			}
			const snapshot = JSON.parse(JSON.stringify(annual));
			backupDb.set(backupKey, {
				year: year,
				createdAt: createdAt,
				points: snapshot,
			});
			annualDb.set(yearKey, {});
			return backupKey;
		}

		awardAnnualTourPoints(room, results, participantCount) {
			let payout = getAnnualTourPayout(participantCount);
			if (!payout.winner && !payout.finalist) return;

			let winners = Array.isArray(results.winner) ? results.winner : [results.winner];
			let finalists = Array.isArray(results.finalist) ? results.finalist : [results.finalist];
			let winnerIds = new Set(winners.map(Text.toId).filter(Boolean));
			let finalistIds = new Set(finalists.map(Text.toId).filter(userid => userid && !winnerIds.has(userid)));
			if (!winnerIds.size) return;
			for (let userid of winnerIds) {
				this.addAnnualPoints(userid, payout.winner, undefined, room);
			}
			for (let userid of finalistIds) {
				this.addAnnualPoints(userid, payout.finalist, undefined, room);
			}
		}

		resetAnnualPoints(user, year) {
			if (!year) year = new Date().getFullYear();
			year = String(year);
			let annual = Db('annualTournamentPoints').get(year, {});
			let userid = Text.toId(user);
			if (userid) {
				for (let room in annual) {
					if (annual[room]) delete annual[room][userid];
				}
			}
			Db('annualTournamentPoints').set(year, annual);
		}

		generateTable(room) {
			let tableFile = Path.resolve(App.dataDir, 'tour-tables', room + '.html');
			let config = App.config.modules.tourleaderboards[room];
			if (!config) return;
			let top = this.getTop(room);
			if (!top) return;
			let html = '';
			html += '<html>';
			html += '<head><title>Leaderboards of ' + Text.escapeHTML(App.parser.getRoomTitle(room)) + '</title>' +
				'<style>td {padding:5px;}</style></head>';
			html += '<body>';
			html += '<div align="center" style="padding:5px;">';
			html += '<h1>Tours Leaderboards</h1>';
			html += '<h2>Room: ' + Text.escapeHTML(App.parser.getRoomTitle(room)) + '</h2>';
			html += '<table width="100%" border="1">';
			html += '<tr><td><div align="center"><h3><strong>#</strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Name</strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Points</strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Winner </strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Finalist</strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Semi-Finalist</strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Battles Won </strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Tours Played </strong></h3></div></td>' +
				'<td><div align="center"><h3><strong>Ratio </strong></h3></div></td></tr>';

			for (let i = 0; i < top.length && i < 1000; i++) {
				html += '<tr>';
				html += '<td><div align="center">' + (i + 1) + '</div></td>';
				html += '<td><div align="center">' + top[i][0] + '</div></td>';
				html += '<td><div align="center">' + toDecimalFormat(top[i][6]) + '</div></td>';
				html += '<td><div align="center">' + top[i][1] + '</div></td>';
				html += '<td><div align="center">' + top[i][2] + '</div></td>';
				html += '<td><div align="center">' + top[i][3] + '</div></td>';
				html += '<td><div align="center">' + top[i][4] + '</div></td>';
				html += '<td><div align="center">' + top[i][5] + '</div></td>';
				html += '<td><div align="center">' + toDecimalFormat(top[i][4] / top[i][5]) + '</div></td>';
				html += '</tr>';
			}

			html += '</table>';

			let now = new Date();
			html += '<p><strong>Last Updated: ' + now.toString() + '</strong></p>';
			if (config.cleanPoint) {
				html += '<p><strong>Clear Point: ' + config.cleanPoint + '</strong></p>';
			}
			html += '</div>';
			html += '</body>';
			html += '</html>';
            FileSystem.writeFileSync(tableFile, html);
        }

        generateTableCom(room) {
            let config = App.config.modules.tourleaderboards[room];
            if (!config) return;
            let top = this.getTop(room);
            if (!top) return;
            let html = '';
            html += '<center>';
			html += '<table style="border-collapse:collapse; border-spacing:0; border-color:#aaa;"><colgroup><col style="width:40px"><col style="width:160px"><col style="width:70px"><col style="width:70px"></colgroup><tr>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Rank</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Nombre</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Puntos</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Victorias</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Finales</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Semifinales</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Batallas</th>';
            html += '<th style="font-family:Arial, sans-serif;font-size:13px;font-weight:normal;padding:2px 3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#111;color:#fff;background-color:#E53939;font-weight:bold;text-align:center;vertical-align:top;min-width: 60px;">Torneos</th></tr>';

			let rowBgColor = '';
            for (let i = 0; i < top.length && i < 40; i++) {
				if (isOdd(i + 1)) {
					rowBgColor = 'rgba(229, 229, 229, 0.85)';
				} else {
					rowBgColor = 'rgba(255, 255, 255, 0.85)';
				}

                html += '<tr>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + (i + 1) + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + nameColor(top[i][0]) + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + toDecimalFormat(top[i][6]) + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + top[i][1] + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + top[i][2] + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + top[i][3] + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + top[i][4] + '</td>';
                html += '<td style="font-family:Arial, sans-serif;padding:3px;border-style:solid;border-width:1px;overflow:hidden;word-break:normal;border-color:#aaa;color:#333;background-color:' + rowBgColor + ';border-color:inherit;text-align:center;vertical-align:top;font-weight:bold;">' + top[i][5] + '</td>';
                html += '</tr>';
            }

            html += '</table>';
            html += '</center>';
            return html;
        }

		generateAnnualTop5(year) {
			year = this.getAnnualYear(year);
			let ranking = this.getAnnualRanking(year, 5);
			let html = '<div class="infobox"><b>Top 5 anual ' + year + '</b>';
			html += '<table><tr><th>Puesto</th><th>Usuario</th><th>Puntos</th></tr>';
			for (const entry of ranking) {
				html += '<tr><td>' + Text.escapeHTML(entry.rank) + '</td><td>' +
					Text.escapeHTML(entry.name) + '</td><td>' + entry.points + '</td></tr>';
			}
			if (!ranking.length) html += '<tr><td colspan="3">El ranking está vacío.</td></tr>';
			return html + '</table></div>';
		}

		parseTourResults(room, data) {
			if (!data || typeof data !== 'object' || this.completedTours[room] === data) return;
			let results = getResults(data);
			let canScoreMonthly = !!results;
			if (!results) {
				let entries = Array.isArray(data.results) ? data.results : [];
				results = { players: [], winner: entries[0] || [], finalist: entries[1] || [], semiFinalists: [], general: {} };
			}
			let participantCount = new Set(results.players.map(Text.toId).filter(Boolean)).size;
			this.completedTours[room] = data;
			this.awardAnnualTourPoints(room, results, participantCount);
			let custom = App.modules.tourldbcustom && App.modules.tourldbcustom.system;
			let customApplied = false;
			if (room === 'hispano' && custom) {
				if (canScoreMonthly) customApplied = custom.parseTourResults(room, data);
				delete custom.isOfficial[room];
				custom.dbOfficial.write();
			}
			let config = App.config.modules.tourleaderboards[room];
			let format = App.bot.formats[data.format];
			let tier = format && format.name || data.format || '-';
			let tooSmall = participantCount < MIN_PLAYERS_FOR_OFFICIAL_TOUR && !this.isOfficial[room];
			let monthlyEligible = !customApplied && canScoreMonthly && config && (!config.onlyOfficial || this.isOfficial[room]) &&
				format && format.name && !tooSmall;
			let header = `<div align="center" style="padding:5px; overflow: hidden;" class="infobox-limited">`;
			header += `<h2>Resultados del Torneo</h2><p style="margin: 2px 0; line-height: 1.25;"><strong>Formato:</strong> ${Text.escapeHTML(tier)}</p>`;
			if (monthlyEligible) {
				if (!this.data[room]) this.data[room] = Object.create(null);
				for (let i = 0; i < results.players.length; i++) {
					this.addUser(room, results.players[i], 'A');
				}
				if (results.winner) {
					if (results.winner instanceof Array) {
						for (let win of results.winner) {
							this.addUser(room, win, 'W');
						}
					} else {
						this.addUser(room, results.winner, 'W');
					}
				}
				if (results.finalist) {
					if (results.finalist instanceof Array) {
						for (let finalist of results.finalist) {
							this.addUser(room, finalist, 'F');
						}
					} else {
						this.addUser(room, results.finalist, 'F');
					}
				}
				for (let i = 0; i < results.semiFinalists.length; i++) {
					this.addUser(room, results.semiFinalists[i], 'S');
				}
				for (let user in results.general) {
					this.addUser(room, user, 'B', results.general[user]);
				}
				this.db.write();
				this.generateTable(room);
				header += `<p style="margin: 2px 0; line-height: 1.25;"><strong style="font-weight: bold; color: green;">+${config.winner}</strong> puntos para <strong style="font-weight: bold;">${Text.escapeHTML(results.winner || "-")}</strong></p>`;
				header += `<p style="margin: 2px 0; line-height: 1.25;"><strong style="font-weight: bold; color: green;">+${config.finalist}</strong> puntos para <strong style="font-weight: bold;">${Text.escapeHTML(results.finalist || "-")}</strong></p>`;
				header += `<p style="margin: 2px 0; line-height: 1.25;"><strong style="font-weight: bold; color: blue;">+${config.semifinalist}</strong> punto para el resto de semi-finalistas</p>`;
			} else if (!customApplied && config && canScoreMonthly && tooSmall && (!config.onlyOfficial || this.isOfficial[room])) {
				header += `<p style="margin: 2px 0; line-height: 1.25;">Este torneo fue de menos de ${MIN_PLAYERS_FOR_OFFICIAL_TOUR} jugadores, no contará para el leaderboard.</p>`;
			}
			let winner = data.results && data.results[0] && data.results[0][0];
			if (!winner) {
				App.log('Skipped tournament result announcement in ' + room + ': no winner.');
				return;
			}
			let system = App.modules.profile && App.modules.profile.system;
			let profile = system && system.templates && system.templates.profile;
			if (!profile || typeof profile.renderProfileCard !== 'function') profile = system;
			if (!profile || typeof profile.renderProfileCard !== 'function') profile = require('../profile/profile/profiles.js');
			let winnerCard = profile && typeof profile.renderProfileCard === 'function' ?
				profile.renderProfileCard(winner, { name: winner, room: room }) : '';
			if (winnerCard) winnerCard = winnerCard.replace(/[\r\n]/g, '');
			if (!winnerCard) {
				App.log('Tournament winner profile card is empty or profile module is unavailable in ' + room + '.');
				winnerCard = '<p>Perfil del ganador no disponible.</p>';
			}
			let table = custom && typeof custom.makeRoomChatTableHTML === 'function' ? custom.makeRoomChatTableHTML(room) : '';
			if (!table) table = this.generateAnnualTop5();
			let html = header + '<p style="margin: 2px 0; line-height: 1.25;">¡Felicidades ' + Text.escapeHTML(winner) + ' por haber ganado el torneo!</p></div>' +
				winnerCard + '<div align="center" style="padding:5px;" class="infobox-limited">' + table + '</div>';
			if (!App.bot || typeof App.bot.sendTo !== 'function') {
				App.log('Skipped tournament result announcement in ' + room + ': App.bot.sendTo is unavailable.');
				return;
			}
			App.bot.sendTo(room, '/adduhtml tour-result-' + Text.toRoomid(room) + ', ' + html.replace(/[\r\n]/g, ''));
		}
	}

	const TourLeaderBoardsMod = new TourLeaderBoardsModule();

	const tourData = TourLeaderBoardsMod.tourData;
	const isOfficial = TourLeaderBoardsMod.isOfficial;

	function getResults(data) {
		let generator = Text.toId(data.generator || "");
		if (!Array.isArray(data.results) || !Array.isArray(data.results[0]) || !data.bracketData ||
			(generator.endsWith("elimination") && !data.bracketData.rootNode) ||
			(generator.endsWith("roundrobin") && (!data.bracketData.tableHeaders ||
				!Array.isArray(data.bracketData.tableHeaders.cols) || !Array.isArray(data.bracketData.scores)))) {
			App.log('Incomplete tournament results or bracket data.');
			return null;
		}
		if ((generator + "").endsWith("elimination")) {
			let res = Object.create(null);
			let parsedTree = parseTourTree(data.bracketData.rootNode);
			let players = new Set();
			let collectPlayers = node => {
				if (typeof node.team === 'string' && Text.toId(node.team)) players.add(node.team);
				if (node.children) node.children.forEach(collectPlayers);
			};
			collectPlayers(data.bracketData.rootNode);
			res.players = Array.from(players);
			res.general = Object.create(null);
			for (let i in parsedTree) {
				res.general[Text.toId(i)] = parsedTree[i];
			}
			res.winner = Text.toId(data.results[0][0]);
			res.finalist = "";
			res.semiFinalists = [];
			let aux, aux2;
			if (data.bracketData.rootNode.children) {
				for (let f = 0; f < data.bracketData.rootNode.children.length; f++) {
					aux = Text.toId(data.bracketData.rootNode.children[f].team || "");
					if (aux && aux !== res.winner) {
						res.finalist = aux;
					}
					if (data.bracketData.rootNode.children[f].children) {
						for (let j = 0; j < data.bracketData.rootNode.children[f].children.length; j++) {
							aux2 = Text.toId(data.bracketData.rootNode.children[f].children[j].team || "");
							if (aux2 && aux2 !== res.winner && aux2 !== res.finalist && res.semiFinalists.indexOf(aux2) < 0) {
								res.semiFinalists.push(aux2);
							}
						}
					}
				}
			}

			res.semiFinalists = res.semiFinalists.filter(sf => {
				return sf !== res.finalist && sf !== res.winner;
			});

			return res;
		} else if ((generator + "").endsWith("roundrobin")) {
			let res = Object.create(null);
			res.players = data.bracketData.tableHeaders.cols;
			res.general = Object.create(null);
			for (let i = 0; i < res.players.length; i++) {
				res.general[Text.toId(res.players[i])] = data.bracketData.scores[i];
			}
			res.winner = data.results[0];
			res.finalist = data.results[1];
			res.semiFinalists = data.results[2] || [];
			return res;
		} else {
			App.log("Incompatible generator: " + data.generator);
			return null; //Not compatible generator
		}
	}

	App.bot.on('line', (room, line, spl, isIntro) => {
		if (spl[0] !== 'tournament') return;
		if (isIntro) return;
		switch (spl[1]) {
			case 'create':
				delete TourLeaderBoardsMod.completedTours[room];
				tourData[room] = Object.create(null);
				break;
			case 'update':
				if (!tourData[room]) {
					delete TourLeaderBoardsMod.completedTours[room];
					tourData[room] = Object.create(null);
				}
				try {
					let data = JSON.parseNoPrototype(spl.slice(2).join("|"));
					for (let i in data) {
						tourData[room][i] = data[i];
					}
				} catch (e) {
					App.log("INVALID TOUR DATA: " + spl.slice(2).join("|"));
				}
				break;
			case 'end':
				if (!tourData[room] && TourLeaderBoardsMod.completedTours[room]) break;
				if (!tourData[room]) tourData[room] = Object.create(null);
				try {
					let data = JSON.parseNoPrototype(spl[2]);
					for (let i in data) {
						tourData[room][i] = data[i];
					}
				} catch (e) {
					App.log("INVALID TOUR DATA: " + spl[2]);
				}
				TourLeaderBoardsMod.parseTourResults(room, tourData[room]);
				delete tourData[room];
				delete isOfficial[room];
				break;
			case 'forceend':
				delete tourData[room];
				delete isOfficial[room];
				break;
		}
	});

	App.bot.on('disconnect', () => {
		for (let room in tourData) {
			delete tourData[room];
		}
		for (let room in isOfficial) {
			delete isOfficial[room];
		}
	});

	return TourLeaderBoardsMod;
};
