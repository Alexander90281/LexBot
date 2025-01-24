/**
 * Bot Module: War System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const FileSystem = require('fs');
const Text = Tools('text');
const randomize = Tools('randomize');

const clans = require('../clan/clan.js');

function capitalizeFirst(str) {
    return str[0].toUpperCase() + str.substring(1);
}

const warDataFile = 'config/wars.json';
if (!FileSystem.existsSync(warDataFile)) {
    FileSystem.writeFileSync(warDataFile, '{}');
}

let wars = JSON.parse(FileSystem.readFileSync(warDataFile).toString());

exports.wars = wars;

exports.setup = function (App) {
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
            if (Text.toId(wars[i].format) !== Text.toId(format) && Text.toId(wars[i].format) !== 'multitier') continue;
            for (let j in wars[i].matchups) {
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
            byes: wars[roomId].byes,
            teamWithByes: wars[roomId].teamWithByes,
            teamAMembers: wars[roomId].teamAMembers,
            teamBMembers: wars[roomId].teamBMembers,
            format: wars[roomId].format,
            size: wars[roomId].size,
            type: wars[roomId].type,
            tourRound: wars[roomId].tourRound,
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

    exports.newTeamTour = function (room, type, format, size, teamA, teamB, location, authA, authB) {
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
        let params = source.split(',');
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (wars[roomId].tourRound !== 0) return 'La guerra ya ha empezado. No se pueden registrar alieaciones.';
        if (wars[roomId].type !== 'lineups') return 'Esta guerra no es por alineaciones.';
        let lineup = {};
        let oldLineup = {};
        if (params.length < (wars[roomId].size + 1)) return 'Debes especificar la alineación completa.';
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
        for (let n = 0; n < wars[roomId].size; ++n) {
            targetUser = App.userdata.getLastSeen(params[n + 1]);
            if (!targetUser || targetUser === null) return Text.toId(params[n + 1]) + ' no existe o no está disponible. Todos los usuarios de la alineacón deben estarlo.';
            if ((targetUser.name).includes('>') || (targetUser.name).includes('<')) return 'No puedes registrar a un usuario con <> en su nombre.';
            if (oldLineup[Text.toId(targetUser.name)] || lineup[Text.toId(targetUser.name)]) return Text.toId(params[n + 1]) + ' ya estaba en otro equipo o lo has escrito 2 veces.';
            if (!clans.findClanFromMember(targetUser.name) || Text.toId(clans.findClanFromMember(targetUser.name)) !== targetClan) return Text.toId(params[n + 1]) + ' no pertenece al clan.';
            lineup[Text.toId(targetUser.name)] = 1;
        }
        if (userId === Text.toId(wars[roomId].authA)) wars[roomId].teamAMembers = lineup;
        if (userId === Text.toId(wars[roomId].authB)) wars[roomId].teamBMembers = lineup;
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
        wars[roomId].authA = authA;
        wars[roomId].authB = authB;
        return null;
    };

    exports.leaveTeamTour = function (room, user) {
        let roomId = Text.toId(room);
        let userId = Text.toId(user);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        if (!wars[roomId].teamAMembers[userId] && !wars[roomId].teamBMembers[userId]) return 'No estabas inscrito en la guerra.';
        if (wars[roomId].tourRound !== 0) {
            if (!exports.dqTeamTour(room, user, 'cmd')) return 'Ya habías sido descalificado o pasado a la siguiente ronda';
            let disp = '<b>' + user + '</b> se ha autodescalificado de la guerra.';
            App.bot.sendTo(room, '/addhtmlbox ' + disp);
            if (exports.isRoundEnded(roomId)) {
                exports.autoEnd(roomId);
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
        if (wars[roomId].type === 'lineups') {
            teamAMembers = exports.getAvailableMembers(wars[roomId].teamAMembers);
            teamBMembers = exports.getAvailableMembers(wars[roomId].teamBMembers);
        } else {
            teamAMembers = randomize(exports.getAvailableMembers(wars[roomId].teamAMembers));
            teamBMembers = randomize(exports.getAvailableMembers(wars[roomId].teamBMembers));
        }
        let memberCount = Math.min(teamAMembers.length, teamBMembers.length);
        let matchups = {};
        for (let m = 0; m < memberCount; ++m) {
            matchups[Text.toId(teamAMembers[m])] = { from: teamAMembers[m], to: teamBMembers[m], battleLink: '', result: 0 };
        }
        wars[roomId].matchups = matchups;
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
        wars[roomId].byes = byes;
        ++wars[roomId].tourRound;
        let disp = exports.viewTourStatus(roomId);
        App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
    };

    exports.isCustomWar = function (room, teamA, teamB, scoreA, scoreB, custom) {
        let roomId = Text.toId(room);
        let disp = '';
        if (custom) {
            if (scoreA > scoreB) {
                disp = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=green>' + capitalizeFirst(wars[roomId].teamA) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; vs &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=red>' + capitalizeFirst(wars[roomId].teamB) + '</font></strong></font></center><hr><br><center><font size=3><strong><font color=green>' + scoreA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=red>' + scoreB + '</font></strong></font></center><br><center><b>¡Felicidades ' + capitalizeFirst(wars[roomId].teamA) + ', han ganado la Guerra ' + wars[roomId].format + ' vs ' + capitalizeFirst(wars[roomId].teamB) + '!</b><br><br></center><hr></div><br><br>';
            } else if (scoreA < scoreB) {
                disp = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=red>' + capitalizeFirst(wars[roomId].teamA) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; vs &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + capitalizeFirst(wars[roomId].teamB) + '</font></strong></font></center><hr><br><center><font size=3><strong><font color=red>' + scoreA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + scoreB + '</font></strong></font></center><br><center><b>¡Felicidades ' + capitalizeFirst(wars[roomId].teamB) + ', han ganado la Guerra ' + wars[roomId].format + ' vs ' + capitalizeFirst(wars[roomId].teamA) + '!</b><br><br></center><hr></div><br><br>';
            }
            let display = exports.viewTourStatus(roomId) + '<br>' + disp;
            App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display);
            if (wars[roomId].roomType === 'groupchat') App.bot.sendTo(room, '/deletegroupchat');
            exports.endTeamTour(roomId);
            return;
        }
        return null;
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
            wars[roomId].teamAMembers = {};
            wars[roomId].teamAMembers[Text.toId(wars[roomId].authA)] = 1;
            wars[roomId].teamBMembers = {};
            wars[roomId].teamBMembers[Text.toId(wars[roomId].authB)] = 1;
            ++wars[roomId].tourRound;
            let disp = exports.viewTourStatus(roomId);
            App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
            return;
        }
        //raw of end
        let addpoints = clans.setWarResult(wars[roomId].teamA, wars[roomId].teamB, scoreA, scoreB, wars[roomId].type, wars[roomId].size);
        let htmlEndTour = '';
        if (scoreA > scoreB) {
            if (wars[roomId].custom === true) return exports.isCustomWar(room, wars[roomId].teamB, wars[roomId].teamA, scoreA, scoreB, true);
            htmlEndTour = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=green>' + wars[roomId].teamA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;vs&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=red>' + wars[roomId].teamB + '</font></strong></font></center><hr><br><center><font size=3><strong><font color=green>' + scoreA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=red>' + scoreB + '</font></strong></font></center><br><center><b>¡Felicidades ' + wars[roomId].teamA + ', han ganado la Guerra ' + wars[roomId].format + ' vs ' + wars[roomId].teamB + '!</b></center><br><center>Prestigio ganado por <b>' + wars[roomId].teamA + '</b>: <font color=green>+<b>' + addpoints['A'] + '</b></font> | Prestigio perdido por <b>' + wars[roomId].teamB + '</b>: <font color=red><b>' + addpoints['B'] + '</b></font></center><br><hr></div><br><strong>La guerra ha terminado!</strong> Usa el comando <b>.war request</b> para solicitar otra.<br><br>';
        } else if (scoreA < scoreB) {
            if (wars[roomId].custom === true) return exports.isCustomWar(room, wars[roomId].teamB, wars[roomId].teamA, scoreA, scoreB, true);
            htmlEndTour = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=red>' + wars[roomId].teamA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;vs&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + wars[roomId].teamB + '</font></strong></font></center><hr><br><center><font size=3><strong><font color=red>' + scoreA + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + scoreB + '</font></strong></font></center><br><center><b>¡Felicidades' + wars[roomId].teamB + ', han ganado la Guerra ' + wars[roomId].format + ' vs ' + wars[roomId].teamA + '!</b></center><br><center>Prestigio ganado por <b>' + wars[roomId].teamB + '</b>: <font color=green>+<b>' + addpoints['B'] + '</b></font> | Prestigio perdido por <b>' + wars[roomId].teamA + '</b>: <font color=red><b>' + addpoints['A'] + '</b></font></center><br><hr></div><br><strong>La guerra ha terminado!</strong> Usa el comando <b>.war request</b> para solicitar otra.<br><br>';
        } else if (scoreA === scoreB) {
            htmlEndTour = '<div class="broadcast-green"><strong>La Guerra ' + wars[roomId].format + ' entre ' + wars[roomId].teamA + ' y ' + wars[roomId].teamB + ' ha terminado en empate!</strong><br>Usa el comando <b>.war request</b> para solicitar otra guerra.</div><br>';
        }
        let disp = exports.viewTourStatus(roomId) + '<br>' + htmlEndTour;
        App.bot.sendTo(room, '/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp);
        clans.logWarData(wars[roomId].teamA, wars[roomId].teamB, scoreA, scoreB, wars[roomId].type, wars[roomId].format, addpoints['A'], wars[roomId].tourRound);
        clans.logWarData(wars[roomId].teamB, wars[roomId].teamA, scoreB, scoreA, wars[roomId].type, wars[roomId].format, addpoints['B'], wars[roomId].tourRound);
        if (wars[roomId].roomType === 'groupchat') App.bot.sendTo(room, '/deletegroupchat');
        exports.endTeamTour(roomId);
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
        if (!wars[roomId].tourRound === 0) return 'La guerra no habia empezado';
        let matchupId = exports.findMatchup(room, p1);
        if (!matchupId) return 'El usuario no participaba en nungún combate de esta guerra.';
        if (wars[roomId].matchups[matchupId].result > 0) return 'No se puede reemplazar si el combate ya ha empezado.';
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

    exports.viewTourStatus = function (room) {
        let roomId = Text.toId(room);
        if (!wars[roomId]) return 'No había ninguna guerra en esta sala.';
        let rawStatus = '';
        if (wars[roomId].tourRound === 0) {
            switch (wars[roomId].type) {
                case 'standard':
                    rawStatus = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>Recordatorio de Guerra entre <font color=green>' + wars[roomId].teamA + '</font> y <font color=green>' + wars[roomId].teamB + '</font></h3></center><hr><ul><li><b>Formato</b>: ' + wars[roomId].format + '<br><li><b>Modo</b>: Standard<br><b><li>Jugadores</b>: ' + wars[roomId].size + ' vs ' + wars[roomId].size + '</li><li><b>Para participar</b>: <code><b>.war join</li></b></code></ul></div><br>';
                    break;
                case 'total':
                    rawStatus = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>Recordatorio de Guerra entre <font color=green>' + wars[roomId].teamA + '</font> y <font color=green>' + wars[roomId].teamB + '</font></h3></center><hr><ul><li><b>Formato</b>: ' + wars[roomId].format + '<br><li><b>Modo</b>: Total<br><b><li>Jugadores</b>: ' + wars[roomId].size + ' vs ' + wars[roomId].size + '</li><li><b>Para participar</b>: <code><b>.war join</li></b></code></ul></div><br>';
                    break;
                case 'lineups':
                    rawStatus = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>Recordatorio de Guerra entre <font color=green>' + wars[roomId].teamA + '</font> y <font color=green>' + wars[roomId].teamB + '</font></h3></center><hr><ul><li><b>Formato</b>: ' + wars[roomId].format + '<br><li><b>Modo</b>: Clásica<br><b><li>Capitanes</b>: ' + wars[roomId].authA + ' y ' + wars[roomId].authB + '</li><b><li>Jugadores</b>: ' + wars[roomId].size + ' vs ' + wars[roomId].size + '</li><li><b>Para registrar alineaciones</b>: <code><b>.war reg, Miembro 1, Miembro2, ...</li></b></code></ul></div><br>';
            }
            return rawStatus;
        } else {
            //round
            let htmlSource = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=green>' + capitalizeFirst(wars[roomId].teamA) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;vs&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + capitalizeFirst(wars[roomId].teamB) + '</font></strong></font></center><hr><center><font style="font-size: 8pt"><font color=red><b>Rojo</b></font> = Perdió | <font color=green><b>Verde</b></font> = Ganó</font></center><center><font style="font-size: 8pt"><b><font color=#728BB3>¡Asegúrate de publicar el link de tu batalla en el chat!</font></b><br>(Haz click sobre el nombre del rival para retarlo directamente)</font></center><br />';
            if (wars[roomId].type === 'total') htmlSource = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=3><strong><font color=green>' + capitalizeFirst(wars[roomId].teamA) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;vs&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green>' + capitalizeFirst(wars[roomId].teamB) + '</font></strong></font></center><hr><center><font style="font-size: 8pt"><font color=red><b>Rojo</b></font> = Perdió | <font color=green><b>Verde</b></font> = Ganó</font></center><center><font style="font-size: 8pt"><b><font color=#728BB3>¡Asegúrate de publicar el link de tu batalla en el chat!</font></b><br>(Haz click sobre el nombre del rival para retarlo directamente)</font></center><br />';
            for (let t in wars[roomId].byes) {
                let userFreeBye = App.userdata.getLastSeen(t);
                if (!userFreeBye) { userFreeBye = t; } else { userFreeBye = userFreeBye.name; }
                htmlSource += '<center><font color=green><b>' + userFreeBye + '</b></font> ha pasado a la siguiente ronda</center>';
            }
            let matchupsTable = '<table  align="center" border="0" cellpadding="0" cellspacing="0"><tr><td align="right">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td><td align="center"><table  align="center" border="0" cellpadding="0" cellspacing="0">';
            for (let i in wars[roomId].matchups) {
                let userk = App.userdata.getLastSeen(wars[roomId].matchups[i].from);
                if (!userk) { userk = wars[roomId].matchups[i].from; } else { userk = userk.name; }
                let userf = App.userdata.getLastSeen(wars[roomId].matchups[i].to);
                if (!userf) { userf = wars[roomId].matchups[i].to; } else { userf = userf.name; }
                switch (wars[roomId].matchups[i].result) {
                    case 0:
                        matchupsTable += '<tr><td  align="right"><b><span class="username">' + userk + '</span></b></td><td>&nbsp; vs &nbsp;</td><td><b><span class="username">' + userf + "</span></b></td></tr>";
                        break;
                    case 1:
                        matchupsTable += '<tr><td  align="right"><a href="/' + wars[roomId].matchups[i].battleLink + '" room ="' + wars[roomId].matchups[i].battleLink + '" class="ilink"><b>' + userk + '</b></a></td><td>&nbsp;<a href="/' + wars[roomId].matchups[i].battleLink + '" room ="' + wars[roomId].matchups[i].battleLink + '" class="ilink"> vs </a>&nbsp;</td><td><a href="/' + wars[roomId].matchups[i].battleLink + '" room ="' + wars[roomId].matchups[i].battleLink + '" class="ilink"><b>' + userf + "</b></a></td></tr>";
                        break;
                    case 2:
                        matchupsTable += '<tr><td  align="right"><font color="green"><b><span class="username">' + userk + '</span></b></font></td><td>&nbsp; vs &nbsp;</td><td><font color="red"><b><span class="username">' + userf + "</span></b></font></td></tr>";
                        break;
                    case 3:
                        matchupsTable += '<tr><td  align="right"><font color="red"><b><span class="username">' + userk + '</span></b></font></td><td>&nbsp; vs &nbsp;</td><td><font color="green"><b><span class="username">' + userf + "</span></b></font></td></tr>";
                        break;
                }
            }
            matchupsTable += '</table></td><td>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td></tr></table><br><hr></div><br>';
            htmlSource += matchupsTable;
            return htmlSource;
        }
    };
};
