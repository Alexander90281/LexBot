/**
 * Bot Module: War System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const FileSystem = require('fs');
const Text = Tools('text');
const randomize = Tools('randomize');
const renderWarCard = require('./war-card.js');

const clans = require('../clan/clan.js');

const warDataFile = 'config/wars.json';
if (!FileSystem.existsSync(warDataFile)) {
    FileSystem.writeFileSync(warDataFile, '{}');
}

let wars = JSON.parse(FileSystem.readFileSync(warDataFile).toString());

exports.wars = wars;

exports.setup = function (App) {
    function displayName(user) {
        let seen = App.userdata && App.userdata.getLastSeen(user);
        return seen && seen.name || user;
    }

    function warLogos(war) {
        return { A: (clans.getProfile(war.teamA) || {}).logo, B: (clans.getProfile(war.teamB) || {}).logo };
    }

    exports.writeWarData = function () {
        FileSystem.writeFileSync(warDataFile, JSON.stringify(wars));
    };

    exports.getTours = function () {
        if (!wars) {
            return 'No hay ninguna guerra en curso.';
        }
        let tourList = '';
        let name;
        let len = 9 + (Text.mainRoom(App)).length;
        for (let w in wars) {
            if (w.substr(0, 9) === 'groupchat') { name = 'groupchat-' + Text.mainRoom(App) + '-' + w.substr(len); } else { name = w; }
            if (wars[w].tourRound === 0) {
                tourList += '<b>-</b> Guerra <b>' + wars[w].format + '</b> entre  <b>' + wars[w].teamA + '</b> y <b>' + wars[w].teamB + '</b> en <a href="/' + name + '"><button><b>' + name + '</b></button></a> (<font color=red><b>En espera</b></font>).<br>';
            } else {
                tourList += '<b>-</b> Guerra <b>' + wars[w].format + '</b> entre  <b>' + wars[w].teamA + '</b> y <b>' + wars[w].teamB + '</b> en <a href="/' + name + '"><button><b>' + name + '</b></button></a> (<font color=green><b>Iniciada</b></font>).<br>';
            }
        }
        if (!tourList || tourList === '') {
            return 'No hay ninguna guerra en curso.';
        }
        return tourList;
    };

    exports.findTourFromMatchup = function (p1, p2, format, battleLink) {
        p1 = Text.toId(p1);
        p2 = Text.toId(p2);
        for (let i in wars) {
            if (wars[i].tourRound === 0) continue;
            for (let j in wars[i].matchups) {
                // Free-text tiers that are not real formats cannot restrict the battle format
                let tier = Text.toId(wars[i].matchups[j].tier);
                if (tier && App.bot && App.bot.formats && App.bot.formats[tier]) {
                    if (tier !== Text.toId(format)) continue;
                } else if (Text.toId(wars[i].format) !== Text.toId(format) && Text.toId(wars[i].format) !== 'multitier') {
                    continue;
                }
                if (wars[i].matchups[j].result === 1 && battleLink !== wars[i].matchups[j].battleLink) continue;
                if (wars[i].matchups[j].result > 1) continue;
                if (Text.toId(wars[i].matchups[j].from) === p1 && Text.toId(wars[i].matchups[j].to) === p2) return { tourId: i, matchupId: j };
                if (Text.toId(wars[i].matchups[j].from) === p2 && Text.toId(wars[i].matchups[j].to) === p1) return { tourId: i, matchupId: j };
            }
        }
        return null;
    };

    exports.findMatchup = function (room, user) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return null;
        for (let i in wars[roomId].matchups) {
            if (userId === Text.toId(wars[roomId].matchups[i].from) || userId === Text.toId(wars[roomId].matchups[i].to)) {
                return i;
            }
        }
        return null;
    };

    exports.findClan = function (clan) {
        let clanId = Text.toId(clan);
        if (!wars) return null;
        for (let i in wars) {
            if (Text.toId(wars[i].teamA) === clanId || Text.toId(wars[i].teamB) === clanId) return i;
        }
        return null;
    };

    exports.getTourData = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return null;
        let data = {
            teamA: wars[roomId].teamA,
            teamB: wars[roomId].teamB,
            authA: wars[roomId].authA,
            authB: wars[roomId].authB,
            matchups: wars[roomId].matchups,
            matchupOrder: wars[roomId].matchupOrder,
            byes: wars[roomId].byes,
            teamWithByes: wars[roomId].teamWithByes,
            teamAMembers: wars[roomId].teamAMembers,
            teamBMembers: wars[roomId].teamBMembers,
            format: wars[roomId].format,
            size: wars[roomId].size,
            type: wars[roomId].type,
            tourRound: wars[roomId].tourRound,
            roomType: wars[roomId].roomType,
            room: wars[roomId].room,
            host: wars[roomId].host,
            tierOrder: wars[roomId].tierOrder,
            tiers: wars[roomId].tiers,
            customTour: wars[roomId].custom,
        };
        return data;
    };

    exports.getFreePlaces = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) {
            return 0;
        }
        let membersA = wars[roomId].size;
        let membersB = wars[roomId].size;
        let registeredA = Object.keys(wars[roomId].teamAMembers);
        let registeredB = Object.keys(wars[roomId].teamBMembers);
        if (registeredA) {
            membersA = wars[roomId].size - registeredA.length;
        }
        if (registeredB) {
            membersB = wars[roomId].size - registeredB.length;
        }
        return membersA + membersB;
    };

    exports.getAvailableMembers = function (avaliableMembers) {
        if (!avaliableMembers) return null;
        return Object.keys(avaliableMembers);
    };

    exports.inviteMembers = function (team, room) {
        let roomId = Text.toId(room);
        let len = 9 + (Text.mainRoom(App)).length;
        let Groupchat = 'groupchat-' + Text.mainRoom(App) + '-' + roomId.substr(len);
        team = Text.toId(team);
        let clanMembers = clans.getMembers(team);
        let targetUser;
        for (let i = 0; i < clanMembers.length; ++i) {
            targetUser = App.userdata.getLastSeen(clanMembers[i]);
            let seen = targetUser.lastSeen;
            let time = Math.round((Date.now() - seen.time) / 1000);
            let aux = time % 60;
            time = Math.floor(time / 60);
            aux = time % 60;
            if (targetUser !== null && aux < 3) {
                let ident = Text.toId(targetUser.name);
                App.bot.sendTo(Groupchat, '/invite ' + ident);
            }
        }
    };

    exports.watchWar = function (room) {
        let roomid = 'groupchat-' + Text.mainRoom(App) + '-' + room;
        let roomId = Text.toId('groupchat' + Text.mainRoom(App) + room);
        if (!wars[roomId]) {
            return 0;
        }
        let sala = Object.keys(wars);
        let warroom = Text.toId(roomid);
        if (sala.includes(warroom)) {
            return roomid;
        } else {
            return null;
        }
    };

    exports.resetWars = function () {
        let warsClear = {};
        wars = warsClear;
        exports.writeWarData();
    };

    exports.warNum = function () {
        let num = Object.keys(wars).length;
        if (num === 0) return '0';
        return num;
    };

    exports.warRoomType = function (room) {
        let roomId = Text.toId(room);
        let type = wars[roomId].roomType;
        return type;
    };

    exports.newTeamTour = function (room, type, format, size, teamA, teamB, location, authA, authB, host) {
        let roomId = Text.toId(room);
        wars[roomId] = {
            room: room,
            teamA: teamA,
            teamB: teamB,
            authA: authA,
            authB: authB,
            host: host,
            matchups: {},
            byes: {},
            teamWithByes: null,
            teamAMembers: {},
            teamBMembers: {},
            format: format,
            size: parseInt(size),
            type: Text.toId(type),
            tourRound: 0,
            roomType: location,
        };
        return true;
    };

    exports.newCustomTour = function (room, type, format, size, teamA, teamB, location, authA, authB) {
        let roomId = Text.toId(room);
        wars[roomId] = {
            teamA: teamA,
            teamB: teamB,
            authA: authA,
            authB: authB,
            matchups: {},
            byes: {},
            teamWithByes: null,
            teamAMembers: {},
            teamBMembers: {},
            format: format,
            size: parseInt(size),
            type: Text.toId(type),
            tourRound: 0,
            roomType: location,
            custom: true,
        };
        return true;
    };

    exports.joinable = function (room, user) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (wars[roomId].teamAMembers[userId] || wars[roomId].teamBMembers[userId]) return null;
        return true;
    };

    exports.joinTeamTour = function (room, user, team) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (wars[roomId].tourRound !== 0) return 'La guerra ya ha iniciado. No te puedes unir.';
        if (wars[roomId].type === 'lineups') return 'Las alineaciones deben ser registradas por los capitanes asignados de cada clan en esta guerra.';
        if (!exports.joinable(room, user)) return 'Ya estabas inscrito en esta guerra. Para jugar por otro equipo primero debes salir.';
        let registeredA = Object.keys(wars[roomId].teamAMembers);
        let registeredB = Object.keys(wars[roomId].teamBMembers);
        if (Text.toId(team) === Text.toId(wars[roomId].teamA) && registeredA.length < wars[roomId].size) {
            wars[roomId].teamAMembers[userId] = 1;
            return null;
        }
        if (Text.toId(team) === Text.toId(wars[roomId].teamB) && registeredB.length < wars[roomId].size) {
            wars[roomId].teamBMembers[userId] = 1;
            return null;
        }
        return 'No quedan plazas para el equipo especificado.';
    };

    exports.regParticipants = function (room, user, source) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        let params = source.split(',').map(value => value.trim().replace(/^[\s"',]+|[\s"',]+$/g, ''));
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (wars[roomId].tourRound !== 0) return 'La guerra ya ha empezado. No se pueden registrar alieaciones.';
        if (wars[roomId].type !== 'lineups') return 'Esta guerra no es por alineaciones.';
        let lineup = {};
        let order = [];
        let oldLineup = {};
        if (params.length !== (wars[roomId].size + 1)) return 'Debes especificar la alineación completa.';
        let targetUser;
        let targetClan;
        if (Text.toId(user) === Text.toId(wars[roomId].authA)) {
            oldLineup = wars[roomId].teamBMembers;
            targetClan = Text.toId(wars[roomId].teamA);
        }
        if (Text.toId(user) === Text.toId(wars[roomId].authB)) {
            oldLineup = wars[roomId].teamAMembers;
            targetClan = Text.toId(wars[roomId].teamB);
        }
        if (!targetClan) return 'Solo los capitanes designados pueden registrar la alineación.';
        if (Text.toId(wars[roomId].authA) === Text.toId(wars[roomId].authB)) return 'La guerra debe tener dos capitanes distintos.';
        for (let n = 0; n < wars[roomId].size; ++n) {
            if (!Text.toId(params[n + 1])) return 'Debes especificar la alineación completa.';
            targetUser = App.userdata.getLastSeen(params[n + 1]);
            if (!targetUser || targetUser === null) return Text.toId(params[n + 1]) + ' no existe o no está disponible. Todos los usuarios de la alineacón deben estarlo.';
            if ((targetUser.name).includes('>') || (targetUser.name).includes('<')) return 'No puedes registrar a un usuario con <> en su nombre.';
            if (oldLineup[Text.toId(targetUser.name)] || lineup[Text.toId(targetUser.name)]) return Text.toId(params[n + 1]) + ' ya estaba en otro equipo o lo has escrito 2 veces.';
            if (!clans.findClanFromMember(targetUser.name) || Text.toId(clans.findClanFromMember(targetUser.name)) !== targetClan) return Text.toId(params[n + 1]) + ' no pertenece al clan.';
            lineup[Text.toId(targetUser.name)] = 1;
            order.push(Text.toId(targetUser.name));
        }
        if (userId === Text.toId(wars[roomId].authA)) {
            wars[roomId].teamAMembers = lineup;
            wars[roomId].lineupAOrder = order;
        } else {
            wars[roomId].teamBMembers = lineup;
            wars[roomId].lineupBOrder = order;
        }
        return null;
    };

    exports.sizeTeamTour = function (room, size) {
        let roomId = Text.toId(room);
        size = parseInt(size);
        if (size < 3) return 'El tamaño de la guerra no es válido.';
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (wars[roomId].tourRound !== 0) return 'La guerra ya ha empezado. No es posible cambiar el tamaño.';
        let registeredA = Object.keys(wars[roomId].teamAMembers);
        let registeredB = Object.keys(wars[roomId].teamBMembers);
        if (registeredA.length <= size && registeredB.length <= size) {
            wars[roomId].size = size;
            return null;
        }
        return 'Se han registrado demasiados usuarios como para cambiar el tamaño de la guerra.';
    };

    exports.setAuth = function (room, authA, authB) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (wars[roomId].type !== 'lineups') return 'Esta guerra no es por alineaciones.';
        if (!Text.toId(authA) || !Text.toId(authB) || Text.toId(authA) === Text.toId(authB)) return 'Indica dos capitanes distintos.';
        wars[roomId].authA = authA;
        wars[roomId].authB = authB;
        return null;
    };

    exports.setWarTiers = function (room, tiers) {
        let war = wars[Text.toId(room)];
        if (!war) return null;
        war.tiers = tiers.map(tier => String(tier).trim()).filter(Boolean);
        // Later rounds are tiebreakers, which do not follow the lineup slots
        if (war.type === 'lineups' && war.tourRound === 1) {
            let matchups = war.matchupOrder ? war.matchupOrder.map(id => war.matchups[id]) : Object.values(war.matchups);
            matchups.forEach((matchup, i) => {
                if (matchup && war.tiers[i]) matchup.tier = war.tiers[i];
            });
        }
        exports.writeWarData();
        return true;
    };

    exports.leaveTeamTour = function (room, user) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (!wars[roomId].teamAMembers[userId] && !wars[roomId].teamBMembers[userId]) return 'No estabas inscrito en la guerra.';
        if (wars[roomId].tourRound !== 0) {
            if (!exports.dqTeamTour(room, user, 'cmd')) return 'Ya habías sido descalificado o pasado a la siguiente ronda';
            let disp = clans.nameColor(user) + ' se ha autodescalificado de la guerra.';
            let botId = Text.parseUserIdent(App.bot.getBotNick()).id;
            App.bot.sendTo(room, '/adduhtml ' + botId + 'notice,' + renderWarCard.notice(disp));
            if (exports.isRoundEnded(roomId)) {
                exports.autoEnd(roomId);
            } else {
                App.bot.sendTo(room, '/adduhtml ' + botId + ',' + exports.viewTourStatus(roomId));
            }
            return 'Has salido de la guerra.';
        } else {
            if (wars[roomId].type === 'lineups') return 'Los equipos deben ser registrados por los capitanes de los clanes en esta guerra.';
            if (wars[roomId].teamAMembers[userId]) delete wars[roomId].teamAMembers[userId];
            if (wars[roomId].teamBMembers[userId]) delete wars[roomId].teamBMembers[userId];
        }
        return null;
    };

    exports.startTeamTour = function (room) {
        let roomId = Text.toId(room);
        let teamAMembers;
        let teamBMembers;
        if (!wars[roomId]) return null;
        if (wars[roomId].tourRound !== 0 || exports.getFreePlaces(room) !== 0) return null;
        if (wars[roomId].type === 'lineups') {
            if (Object.keys(wars[roomId].teamAMembers).length !== wars[roomId].size ||
                Object.keys(wars[roomId].teamBMembers).length !== wars[roomId].size) return null;
            teamAMembers = wars[roomId].lineupAOrder || exports.getAvailableMembers(wars[roomId].teamAMembers);
            teamBMembers = wars[roomId].lineupBOrder || exports.getAvailableMembers(wars[roomId].teamBMembers);
        } else {
            teamAMembers = randomize(exports.getAvailableMembers(wars[roomId].teamAMembers));
            teamBMembers = randomize(exports.getAvailableMembers(wars[roomId].teamBMembers));
        }
        let memberCount = Math.min(teamAMembers.length, teamBMembers.length);
        let matchups = {};
        for (let m = 0; m < memberCount; ++m) {
            matchups[Text.toId(teamAMembers[m])] = { from: teamAMembers[m], to: teamBMembers[m], battleLink: '', result: 0 };
            let tier = (wars[roomId].tiers || [])[m] || (wars[roomId].tierOrder || [])[m];
            if (tier) matchups[Text.toId(teamAMembers[m])].tier = tier;
        }
        wars[roomId].matchups = matchups;
        wars[roomId].matchupOrder = teamAMembers.slice(0, memberCount).map(Text.toId);
        wars[roomId].tourRound = 1;
        exports.writeWarData();
        return true;
    };

    exports.newRound = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return null;
        let avaliableMembersA = [];
        let avaliableMembersB = [];
        for (let m in wars[roomId].matchups) {
            if (wars[roomId].matchups[m].result === 2) {
                avaliableMembersA.push(Text.toId(wars[roomId].matchups[m].from));
            } else if (wars[roomId].matchups[m].result === 3) {
                avaliableMembersB.push(Text.toId(wars[roomId].matchups[m].to));
            }
        }
        for (let s in wars[roomId].byes) {
            if (Text.toId(wars[roomId].teamWithByes) === Text.toId(wars[roomId].teamA)) {
                avaliableMembersA.push(Text.toId(s));
            } else {
                avaliableMembersB.push(Text.toId(s));
            }
        }
        if (avaliableMembersA) avaliableMembersA = randomize(avaliableMembersA);
        if (avaliableMembersB) avaliableMembersB = randomize(avaliableMembersB);
        let memberCount = Math.min(avaliableMembersA.length, avaliableMembersB.length);
        let totalMemberCount = Math.max(avaliableMembersA.length, avaliableMembersB.length);
        let matchups = {};
        for (let m = 0; m < memberCount; ++m) {
            matchups[Text.toId(avaliableMembersA[m])] = { from: avaliableMembersA[m], to: avaliableMembersB[m], battleLink: '', result: 0 };
        }
        let byes = {};
        if (avaliableMembersA.length > avaliableMembersB.length) {
            wars[roomId].teamWithByes = wars[roomId].teamA;
        } else if (avaliableMembersA.length < avaliableMembersB.length) {
            wars[roomId].teamWithByes = wars[roomId].teamB;
        } else {
            wars[roomId].teamWithByes = null;
        }
        for (let m = memberCount; m < totalMemberCount; ++m) {
            if (avaliableMembersA.length > avaliableMembersB.length) byes[Text.toId(avaliableMembersA[m])] = 1;
            if (avaliableMembersA.length < avaliableMembersB.length) byes[Text.toId(avaliableMembersB[m])] = 1;
        }
        wars[roomId].matchups = matchups;
        delete wars[roomId].matchupOrder;
        wars[roomId].byes = byes;
        ++wars[roomId].tourRound;
        let disp = exports.viewTourStatus(roomId);
        App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
    };

    exports.autoEnd = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return null;
        let scoreA = 0;
        let scoreB = 0;
        let nMatchups = 0;
        let nByes = 0;
        for (let b in wars[roomId].matchups) {
            ++nMatchups;
            if (wars[roomId].matchups[b].result === 2) {
                ++scoreA;
            } else if (wars[roomId].matchups[b].result === 3) {
                ++scoreB;
            }
        }
        if (wars[roomId].type === 'total') {
            ++nByes;
            if (scoreA === 0 || scoreB === 0) {
                if (scoreA === 0) {
                    if (Text.toId(wars[roomId].teamWithByes) === Text.toId(wars[roomId].teamA)) {
                        exports.newRound(roomId);
                        return;
                    }
                    scoreB = wars[roomId].size;
                    scoreA = wars[roomId].size - nMatchups - nByes;
                } else if (scoreB === 0) {
                    if (Text.toId(wars[roomId].teamWithByes) === Text.toId(wars[roomId].teamB)) {
                        exports.newRound(roomId);
                        return;
                    }
                    scoreA = wars[roomId].size;
                    scoreB = wars[roomId].size - nMatchups - nByes;
                }
            } else {
                exports.newRound(roomId);
                return;
            }
        }
        if (scoreA === scoreB && wars[roomId].type === 'lineups') {
            let matchups = {};
            matchups[Text.toId(wars[roomId].authA)] = { from: wars[roomId].authA, to: wars[roomId].authB, battleLink: '', result: 0 };
            wars[roomId].matchups = matchups;
            delete wars[roomId].matchupOrder;
            wars[roomId].teamAMembers = {};
            wars[roomId].teamAMembers[Text.toId(wars[roomId].authA)] = 1;
            wars[roomId].teamBMembers = {};
            wars[roomId].teamBMembers[Text.toId(wars[roomId].authB)] = 1;
            ++wars[roomId].tourRound;
            let disp = exports.viewTourStatus(roomId);
            App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
            return;
        }
        let custom = wars[roomId].custom;
        let addpoints = custom ? null : clans.setWarResult(wars[roomId].teamA, wars[roomId].teamB,
            scoreA, scoreB, wars[roomId].type, wars[roomId].size);
        if (!custom && !addpoints) throw new Error('No se puede registrar el resultado: falta un clan.');
        let disp = renderWarCard(wars[roomId], { A: scoreA, B: scoreB, points: addpoints }, null, displayName, false, warLogos(wars[roomId]));
        App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
        if (!custom) {
            clans.logWarData(wars[roomId].teamA, wars[roomId].teamB, scoreA, scoreB, wars[roomId].type, wars[roomId].format, addpoints.A, wars[roomId].tourRound);
            clans.logWarData(wars[roomId].teamB, wars[roomId].teamA, scoreB, scoreA, wars[roomId].type, wars[roomId].format, addpoints.B, wars[roomId].tourRound);
        }
        if (wars[roomId].roomType === 'groupchat') App.bot.sendTo(room, '/deletegroupchat');
        exports.endTeamTour(roomId);
        exports.writeWarData();
    };

    exports.isRoundEnded = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return null;

        for (let m in wars[roomId].matchups) {
            if (wars[roomId].matchups[m].result < 2) {
                return null;
            }
        }
        return true;
    };

    exports.setActiveMatchup = function (room, matchup, battlelink) {
        let roomId = Text.toId(room);
        let matchupId = Text.toId(matchup);
        if (!wars[roomId] || !wars[roomId].matchups[matchupId]) return null;
        wars[roomId].matchups[matchupId].result = 1;
        wars[roomId].matchups[matchupId].battleLink = battlelink;
        return true;
    };

    exports.dqTeamTour = function (room, user, forced) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return null;
        for (let i in wars[roomId].matchups) {
            if (userId === Text.toId(wars[roomId].matchups[i].from) || userId === Text.toId(wars[roomId].matchups[i].to)) {
                if (wars[roomId].matchups[i].result < 2) {
                    if (userId === Text.toId(wars[roomId].matchups[i].from)) wars[roomId].matchups[i].result = 3;
                    if (userId === Text.toId(wars[roomId].matchups[i].to)) wars[roomId].matchups[i].result = 2;
                    if (forced !== 'cmd' && exports.isRoundEnded(roomId)) {
                        exports.autoEnd(roomId);
                    }
                    return true;
                }
            }
        }
        return null;
    };

    exports.gwTeamTour = function (room, user, forced) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return null;
        for (let i in wars[roomId].matchups) {
            if (userId === Text.toId(wars[roomId].matchups[i].from) || userId === Text.toId(wars[roomId].matchups[i].to)) {
                if (wars[roomId].matchups[i].result < 2) {
                    if (userId === Text.toId(wars[roomId].matchups[i].to)) wars[roomId].matchups[i].result = 3;
                    if (userId === Text.toId(wars[roomId].matchups[i].from)) wars[roomId].matchups[i].result = 2;
                    if (forced !== 'cmd' && exports.isRoundEnded(roomId)) {
                        exports.autoEnd(roomId);
                    }
                    return true;
                }
            }
        }
        return null;
    };

    exports.invalidate = function (room, matchup) {
        let roomId = Text.toId(room);
        let matchupId = Text.toId(matchup);
        if (!wars[roomId] || !wars[roomId].matchups[matchupId]) return null;
        wars[roomId].matchups[matchupId].result = 0;
        wars[roomId].matchups[matchupId].battleLink = '';
        return true;
    };

    exports.replaceParticipant = function (room, p1, p2) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        p1 = Text.toId(p1);
        p2 = Text.toId(p2);
        if (wars[roomId].tourRound === 0) return 'La guerra no ha empezado.';
        let matchupId = exports.findMatchup(room, p1);
        if (!matchupId) return 'El usuario no participaba en nungún combate de esta guerra.';
        if (wars[roomId].matchups[matchupId].result > 0) return 'No se puede reemplazar si el combate ya ha empezado.';
        let isTeamA = Text.toId(wars[roomId].matchups[matchupId].from) === p1;
        let team = isTeamA ? wars[roomId].teamA : wars[roomId].teamB;
        let members = clans.getMembers(team);
        if (!p2 || (!wars[roomId].custom && (!members || !members.includes(p2)))) {
            return 'El reemplazo debe pertenecer al mismo clan.';
        }
        if (wars[roomId].teamAMembers[p2] || wars[roomId].teamBMembers[p2] ||
            wars[roomId].byes[p2] || exports.findMatchup(room, p2)) {
            return 'El reemplazo ya participa en esta guerra.';
        }
        if (wars[roomId].teamAMembers[p1]) {
            delete wars[roomId].teamAMembers[p1];
            wars[roomId].teamAMembers[p2] = 1;
        }
        if (wars[roomId].teamBMembers[p1]) {
            delete wars[roomId].teamBMembers[p1];
            wars[roomId].teamBMembers[p2] = 1;
        }
        if (Text.toId(wars[roomId].matchups[matchupId].from) === Text.toId(p1)) wars[roomId].matchups[matchupId].from = p2;
        else if (Text.toId(wars[roomId].matchups[matchupId].to) === Text.toId(p1)) wars[roomId].matchups[matchupId].to = p2;
        return null;
    };

    exports.endTeamTour = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return null;
        delete wars[roomId];
        return true;
    };

    exports.viewTourStatus = function (room, linkRoom, plain) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        return renderWarCard(wars[roomId], null, linkRoom, displayName, plain, warLogos(wars[roomId]));
    };
};
