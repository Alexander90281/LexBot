/**
 * Commands File: War System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Text = Tools('text');

const wars = require('./war.js');
const clan = require('../clan/clan.js');
const discord = require('../../discord/main.js');
const warCard = require('./war-card.js');
const warAnnouncement = warCard.announcement;
const stadium = warCard.stadium;
const htmlBox = html => '/addhtmlbox ' + stadium(html);
const clansplay = require('../clan/clansplay.js').clansplay;

function privateReply(context, message) {
    return context.isPM ? context.reply(message) : context.sendPM(context.byIdent.id, message);
}

function openClanPage(App, context) {
    let pageContext = Object.create(context);
    pageContext.arg = 'view, my';
    return clansplay.call(pageContext, App);
}

function sendTotalCard(App, context, room, format, size, teamA, teamB, groupchat, war) {
    try {
        let card = warAnnouncement(context.byIdent.name, format, size, teamA, teamB,
            (clan.getProfile(teamA) || {}).logo, (clan.getProfile(teamB) || {}).logo, groupchat, {
                hostHtml: clan.nameColor(context.byIdent.name),
                botRoom: Text.mainRoom(App),
                botNick: Text.parseUserIdent(App.bot.getBotNick()).id,
                warRoom: room,
                token: context.token,
                type: war && war.type,
                authA: war && war.authA,
                authB: war && war.authB,
                tiers: war && war.tiers,
            });
        context.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + card, room);
    } catch (err) {
        App.reportCrash(err);
    }
}

module.exports = {
    guerra: 'war',
    war: function (App) {
        let roomId = this.room;
        const noticeId = Text.parseUserIdent(App.bot.getBotNick()).id + 'notice';
        const noticeBox = html => '/adduhtml ' + noticeId + ',' + warCard.notice(html);
        let params;
        let target = this.arg.toLowerCase().trim();
        if (!target) {
            params = ['round'];
        } else {
            params = target.split(',');
        }
        switch (Text.toId(params[0])) {
            case 'buscar':
            case 'search':
                if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
                this.send(htmlBox(wars.getTours()), this.room);
                break;
            case 'nuevo':
            case 'new':
            case 'create':
                let format;
                if (params.length < 7) return this.errorReply("Uso: " + this.token + "war new, [total/lineups], [( |!)tier/multitier], [players], [clanA], [clanB], [room/groupchat]");
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (wars.warNum() > 3) return this.errorReply("No se pueden crear mas de 4 guerras al mismo tiempo.");
                let roomType = params[6].trim();
                if (roomType !== 'groupchat' && roomType !== 'room') return this.errorReply("La sala para guerra no esta valida. Debe ser room o groupchat.");
                if (wars.getTourData(roomId) && roomType !== 'groupchat') return this.errorReply("Ya había una guerra en esta sala.");
                let size = parseInt(params[3]);
                if (size < 1) return this.errorReply("Mínimo deben ser 1 jugadores por clan.");
                let allowRandomFormat = params[2].trim().startsWith('!');
                params[2] = params[2].trim().replace(/^!+/, '');
                if (App.bot.formats[Text.toId(params[2])] === undefined && Text.toId(params[2]) !== 'multitier') {
                    return this.errorReply("Formato no válido.");
                } else {
                    if (Text.toId(params[2]) === 'multitier') {
                        format = 'Multi-Tier';
                    } else {
                        format = App.bot.formats[Text.toId(params[2])].name;
                    }
                }
                if (!allowRandomFormat && (format.includes('Random') || format.includes('Challenge Cup'))) return this.errorReply('No está permitido jugar un formato aleatorio.');
                if (!clan.getProfile(params[4]) || !clan.getProfile(params[5])) return this.errorReply("Alguno de los clanes no existía.");
                params[4] = clan.getClanName(params[4]);
                params[5] = clan.getClanName(params[5]);
                let lineupCaptains = [];
                if (Text.toId(params[1]) === 'lineups' && params.length > 7) {
                    if (params.length < 9) return this.reply("Indica ambos capitanes.");
                    for (let i = 7; i <= 8; i++) {
                        let user = App.userdata.getLastSeen(params[i]);
                        if (!user) return this.reply("El usuario " + Text.escapeHTML(params[i]) + " no está disponible.");
                        if (Text.toId(clan.findClanFromMember(user.name)) !== Text.toId(params[i - 3])) {
                            return this.reply("El usuario " + Text.escapeHTML(params[i]) + " no pertenece al clan del que se le asigna capitan.");
                        }
                        lineupCaptains.push(user.name);
                    }
                }
                if (roomType === 'groupchat') {
                    switch (Text.toId(params[1])) {
                        case 'standard':
                            let gcname = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname, this.room);
                            let roomName = 'groupchat-' + Text.mainRoom(App) + '-' + Text.toId(gcname);
                            wars.newTeamTour(roomName, 'standard', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display2 = wars.viewTourStatus(roomName);
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display2, roomName);
                            let announ1 = wars.viewTourStatus(roomName, roomName);
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + announ1, this.room);
                            discord.messageRoom('Una Guerra Standard entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/groupchat-hispano-' + Text.toId(params[4]) + 'vs' + Text.toId(params[5]) + ' <@&750163618217328670>', 'notif');
                            break;
                        case 'total':
                            let gcname1 = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname1, this.room);
                            let roomName1 = 'groupchat-' + Text.mainRoom(App) + '-' + Text.toId(gcname1);
                            wars.newTeamTour(roomName1, 'total', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), undefined, undefined, this.byIdent.name);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            sendTotalCard(App, this, roomName1, format, size, params[4], params[5], true);
                            let announ2 = wars.viewTourStatus(roomName1, roomName1);
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + announ2, this.room);
                            discord.messageRoom('Una Guerra Total entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/groupchat-hispano-' + Text.toId(params[4]) + 'vs' + Text.toId(params[5]) + ' <@&750163618217328670>', 'notif');
                            break;
                        case 'lineups':
                            let gcname2 = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname2, this.room);
                            let roomName2 = 'groupchat-' + Text.mainRoom(App) + '-' + Text.toId(gcname2);
                            wars.newTeamTour(roomName2, 'lineups', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), lineupCaptains[0], lineupCaptains[1], this.byIdent.name);
                            if (this.warTiers) wars.setWarTiers(roomName2, this.warTiers);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            sendTotalCard(App, this, roomName2, format, size, params[4], params[5], true, wars.getTourData(roomName2));
                            let announ3 = wars.viewTourStatus(roomName2, roomName2);
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + announ3, this.room);
                            discord.messageRoom('Una Guerra Clásica entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/groupchat-hispano-' + Text.toId(params[4]) + 'vs' + Text.toId(params[5]) + ' <@&750163618217328670>', 'notif');
                            break;
                        default:
                            return this.reply("El modo de guerra ha de ser uno de estos: [total/lineups]");
                    }
                } else {
                    switch (Text.toId(params[1])) {
                        case 'standard':
                            wars.newTeamTour(this.room, 'standard', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display2 = wars.viewTourStatus(this.room);
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display2, this.room);
                            discord.messageRoom('Una Guerra Standard entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/hispano <@&750163618217328670>', 'notif');
                            break;
                        case 'total':
                            wars.newTeamTour(this.room, 'total', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), undefined, undefined, this.byIdent.name);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            sendTotalCard(App, this, this.room, format, size, params[4], params[5]);
                            discord.messageRoom('Una Guerra Total entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/hispano <@&750163618217328670>', 'notif');
                            break;
                        case 'lineups':
                            wars.newTeamTour(this.room, 'lineups', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), lineupCaptains[0], lineupCaptains[1], this.byIdent.name);
                            if (this.warTiers) wars.setWarTiers(this.room, this.warTiers);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            sendTotalCard(App, this, this.room, format, size, params[4], params[5], false, wars.getTourData(this.room));
                            discord.messageRoom('Una Guerra Clásica entre ' + params[4] + " y " + params[5] + ' de tier ' + format + ' ha comenzado. https://play.pokemonshowdown.com/hispano <@&750163618217328670>', 'notif');
                            break;
                        default:
                            return this.reply("El modo de guerra ha de ser uno de estos: [total/lineups]");
                    }
                }
                break;
            case 'end':
            case 'fin':
            case 'delete':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let tourData = wars.getTourData(roomId);
                if (!tourData) return this.reply("No había ninguna guerra en esta sala.");
                let display2 = '<div class="broadcast-red"><strong>' + this.byIdent.name + ' ha cancelado la Guerra entre ' + tourData.teamA + ' y ' + tourData.teamB + '!</strong><br>Usa el comando <b>' + this.token + 'war request</b> para solicitar otra guerra.</div><br>';
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + stadium(display2), this.room);
                if (wars.warRoomType(roomId) === 'groupchat') this.send('/deletegroupchat', this.room);
                wars.endTeamTour(roomId);
                wars.writeWarData();
                App.logCommandAction(this);
                break;
            case 'j':
            case 'unirse':
            case 'join':
                if ((this.byIdent.name).includes('>') || (this.byIdent.name).includes('<')) return this.reply('No te puedes unir a la guerra porque tu nombre contiene <>.');
                if (params.length > 1) {
                    roomId = Text.toRoomid(params[1]);
                    if (!roomId || !wars.getTourData(roomId)) return this.reply('No había ninguna guerra en la sala indicada.');
                }
                let joinWar = wars.getTourData(roomId);
                if (joinWar && joinWar.type === 'lineups') {
                    if (Text.toId(this.byIdent.name) !== Text.toId(joinWar.authA) &&
                        Text.toId(this.byIdent.name) !== Text.toId(joinWar.authB)) {
                        return privateReply(this, 'Solo los capitanes designados pueden registrar la alineación.');
                    }
                    return openClanPage(App, this);
                }
                let err = wars.joinTeamTour(roomId, this.byIdent.name, clan.findClanFromMember(this.byIdent.name));
                wars.writeWarData();
                App.logCommandAction(this);
                if (err) return this.reply(err);
                let freePlaces = wars.getFreePlaces(roomId);
                if (freePlaces > 0) {
                    let display1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Quedan <b>' + freePlaces + '</b> plazas.';
                    this.send(noticeBox(display1), roomId);
                } else {
                    let display2 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Inicia la guerra!';
                    this.send(noticeBox(display2), roomId);
                    wars.startTeamTour(roomId);
                    let view = wars.viewTourStatus(roomId);
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view, roomId);
                }
                break;
            case 'l':
            case 'salir':
            case 'leave':
                let err1 = wars.leaveTeamTour(roomId, this.byIdent.name);
                wars.writeWarData();
                App.logCommandAction(this);
                if (err1) return this.reply(err1);
                let freePlaces1 = wars.getFreePlaces(roomId);
                let display3 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha salido de la guerra. Quedan <b>' + freePlaces1 + '</b> plazas.';
                this.send(noticeBox(display3), this.room);
                break;
            case 'auth':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (params.length < 3) return this.reply("Uso: " + this.token + "war auth, [Capitan1], [Capitan2]");
                let targetClan;
                let tourData1 = wars.getTourData(roomId);
                let userCapA = App.userdata.getLastSeen(params[1]);
                if (!userCapA || userCapA === null) return this.reply("El usuario " + Text.escapeHTML(params[1]) + " no está disponible.");
                targetClan = clan.findClanFromMember(userCapA.name);
                if (Text.toId(targetClan) !== Text.toId(tourData1.teamA)) return this.reply("El usuario " + Text.escapeHTML(params[1]) + " no pertenece al clan del que se le asigna capitan.");
                let userCapB = App.userdata.getLastSeen(params[2]);
                if (!userCapB || userCapB === null) return this.reply("El usuario " + Text.escapeHTML(params[2]) + " no está disponible.");
                targetClan = clan.findClanFromMember(userCapB.name);
                if (Text.toId(targetClan) !== Text.toId(tourData1.teamB)) return this.reply("El usuario " + Text.escapeHTML(params[2]) + " no pertenece al clan del que se le asigna capitan.");
                let err2 = wars.setAuth(roomId, params[1], params[2]);
                wars.writeWarData();
                App.logCommandAction(this);
                if (err2) return this.reply(err2);
                let display4 = this.byIdent.name + ' ha cambiado los Capitanes para la guerra.';
                this.send(noticeBox(Text.escapeHTML(display4)), this.room);
                break;
            case 'lineup':
            case 'alineacion':
            case 'registrar':
            case 'reg':
                if (this.isPM && params.length > 1 && wars.getTourData(Text.toRoomid(params[1]))) {
                    roomId = Text.toRoomid(params.splice(1, 1)[0]);
                }
                let tourData2 = wars.getTourData(roomId);
                if (!tourData2) return privateReply(this, "No hay una guerra en curso en esta sala.");
                if (Text.toId(this.byIdent.name) !== Text.toId(tourData2.authA) && Text.toId(this.byIdent.name) !== Text.toId(tourData2.authB)) return privateReply(this, "Solo los capitanes designados pueden registrar la alineación.");
                let err3 = wars.regParticipants(roomId, this.byIdent.name, params.join(','));
                if (err3) return privateReply(this, err3);
                wars.writeWarData();
                if (wars.getFreePlaces(roomId) === 0) {
                    if (!wars.startTeamTour(roomId)) return privateReply(this, 'No se pudo iniciar la guerra.');
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(roomId), roomId);
                    privateReply(this, 'Alineación registrada. La guerra ha comenzado.');
                } else {
                    privateReply(this, 'Alineación registrada en secreto. Esperando al otro capitán.');
                }
                if (this.isPM) openClanPage(App, this);
                break;
            case 'empezar':
            case 'begin':
            case 'start':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let tourData3 = wars.getTourData(roomId);
                if (!tourData3) return this.reply("No hay una guerra en curso en esta sala.");
                if (tourData3.tourRound !== 0) return this.reply("La guerra ya había empezado.");
                let freePlaces2 = wars.getFreePlaces(roomId);
                if (freePlaces2 > 0) return this.reply("Aún quedan plazas libres.");
                if (!wars.startTeamTour(roomId)) return this.reply("No se pudo iniciar la guerra.");
                let view1 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view1, this.room);
                break;
            case 'size':
                let disp1;
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (params.length < 2) return this.reply("Uso: " + this.token + "war size, [size]");
                let err4 = wars.sizeTeamTour(roomId, params[1]);
                if (err4) return this.reply(err4);
                let freePlaces3 = wars.getFreePlaces(roomId);
                if (freePlaces3 > 0) {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Quedan <b>' + freePlaces3 + '</b> plazas.';
                    this.send(noticeBox(disp1), this.room);
                } else {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Inicia la guerra!';
                    this.send(noticeBox(disp1), this.room);
                    wars.startTeamTour(roomId);
                    let view2 = wars.viewTourStatus(roomId);
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view2, this.room);
                }
                break;
            case 'disqualify':
            case 'dq':
                if (params.length < 2) return this.reply("Uso: " + this.token + "war dq, [user]");
                if (!this.can('war', this.room)) return null;
                let tourData4 = wars.getTourData(roomId);
                if (!tourData4) return this.reply("No hay una guerra en curso en esta sala.");
                if (!wars.dqTeamTour(roomId, params[1], 'cmd')) return this.reply("No se pudo descalificar al usuario.");
                wars.writeWarData();
                let userk = App.userdata.getLastSeen(params[1]);
                if (userk) userk = userk.name; else userk = Text.toId(params[1]);
                let display5 = '<b>' + clan.nameColor(userk) + '</b> fue descalificado por <b>' + clan.nameColor(this.byIdent.name) + '</b>.';
                this.send(noticeBox(display5), this.room);
                let view3 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view3, this.room);
                if (wars.isRoundEnded(roomId)) {
                    wars.autoEnd(roomId);
                    wars.writeWarData();
                }
                break;
            case 'givevictory':
            case 'givewin':
            case 'gw':
                if (params.length < 2) return this.reply("Uso: " + this.token + "war gw, [user]");
                if (!this.can('war', this.room)) return null;
                let tourDataGW = wars.getTourData(roomId);
                if (!tourDataGW) return this.reply("No hay una guerra en curso en esta sala.");
                if (!wars.gwTeamTour(roomId, params[1], 'cmd')) return this.reply("No se pudo dar la victoria al usuario.");
                let userWinner = App.userdata.getLastSeen(params[1]);
                if (userWinner) userWinner = userWinner.name; else userWinner = Text.toId(params[1]);
                let display10 = `<b>${clan.nameColor(this.byIdent.name)}</b> le ha consedido la victoria a <b>${clan.nameColor(userWinner)}</b>.`;
                this.send(noticeBox(display10), this.room);
                if (wars.isRoundEnded(roomId)) {
                    wars.autoEnd(roomId);
                    wars.writeWarData();
                } else {
                    let view6 = wars.viewTourStatus(roomId);
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view6, this.room);
                }
                break;
            case 'replace':
                if (params.length < 3) return this.reply("Uso: " + this.token + "war replace, [userA], [userB]");
                let clanUser1 = clan.findClanFromMember(params[1]);
                if (!this.can('war', this.room)) return null;
                let clanReplace = clan.findClanFromMember(params[2]);
                if (Text.toId(clanUser1) !== Text.toId(clanReplace)) return this.reply("Al reemplazar en una guerra, ambos usuarios deben pertenecer al mismo clan.");
                let usera = App.userdata.getLastSeen(params[1]);
                if (usera) usera = usera.name; else usera = Text.toId(params[1]);
                let userb = App.userdata.getLastSeen(params[2]);
                if (userb) {
                    userb = userb.name;
                } else {
                    return this.reply("El usuario por el que reemplazas debe estar conectado.");
                }
                if (wars.wars[roomId] !== undefined) {
                    for (let b in wars.wars[roomId].byes) {
                        if (Text.toId(userb) === b) return this.errorReply("No puedes reemplazar por un usuario que pasó de ronda.");
                    }
                }
                let err5 = wars.replaceParticipant(roomId, params[1], params[2]);
                wars.writeWarData();
                if (err5) return this.reply(err5);
                let display6 = '<b>' + clan.nameColor(usera) + '</b> ha sido reemplazado por <b>' + clan.nameColor(userb) + '</b>.';
                this.send(noticeBox(display6), this.room);
                let view4 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view4, this.room);
                break;
            case 'invalidate':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (params.length < 2) return this.reply("Uso: " + this.token + "war invalidate, [user1]");
                let tourData5 = wars.getTourData(roomId);
                if (!tourData5) return this.reply("No hay una guerra en curso en esta sala.");
                let matchupId = wars.findMatchup(roomId, params[1]);
                if (!wars.invalidate(roomId, matchupId)) return this.reply("No se pudo invalidar el resultado. Puede que aún no se haya establecido ningún resultado.");
                wars.invalidate(roomId, matchupId);
                wars.writeWarData();
                App.logCommandAction(this);
                let display7 = clan.nameColor(this.byIdent.name, true) + ' ha invalidado la batalla entre <b>' + clan.nameColor(tourData5.matchups[matchupId].from) + '</b> y <b>' + clan.nameColor(tourData5.matchups[matchupId].to) + '</b>.';
                this.send(noticeBox(display7), this.room);
                let view5 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view5, this.room);
                break;
            case 'ronda':
            case 'round':
                if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
                let waiting = wars.getTourData(roomId);
                if (waiting && ['total', 'lineups'].includes(waiting.type) && !waiting.tourRound &&
                    !Object.keys(waiting.matchups || {}).length) {
                    let hostContext = Object.create(this);
                    hostContext.byIdent = { name: waiting.host || this.byIdent.name };
                    sendTotalCard(App, hostContext, roomId, waiting.format, waiting.size, waiting.teamA, waiting.teamB,
                        waiting.roomType === 'groupchat' || roomId.startsWith('groupchat-'), waiting);
                    break;
                }
                let display8 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display8, this.room);
                break;
            case 'room':
            case 'invite':
                if (params.length < 2) return this.reply("Uso: " + this.token + "war room, [ClanA]vs[ClanB]");
                params[1] = params[1].trim();
                let watch = wars.watchWar(params[1]);
                if (!watch) return this.pmReply("La guerra no existe o la escribiste mal.");
                this.send("/invite " + this.byIdent.id, watch);
                break;
            case 'members':
            case 'invitemembers':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let tourData6 = wars.getTourData(roomId);
                if (!tourData6) return this.reply("No había ninguna guerra en esta sala.");
                if (wars.warRoomType(roomId) === 'room') return this.reply("Este comando solo se puede usar en los groupchats.");
                if (params.length < 2) return this.reply("Uso: " + this.token + "war members, [Clan]");
                params[1] = params[1].trim();
                let group = Text.toId(params[1]);
                wars.inviteMembers(group, this.room);
                let display = 'Los miembros de <b>' + params[1] + '</b> han sido invitados a la sala por <b>' + clan.nameColor(this.byIdent.name) + '</b>.';
                this.send(noticeBox(display), this.room);
                break;
            case 'request':
                if (params.length < 6) return this.restrictReply("Uso: " + this.token + "war request, Total/Lineups, Tier/Multitier, Jugadores, Clan 1, Clan 2, Capitan 1, Capitan 2 (Capitanes y Multitier solo aplica para lineups. Debes enviar este comando por MP a PHBot para hacer efectiva la solicitud).");
                if (params[1] !== undefined) params[1] = params[1].trim();
                if (params[1] !== 'total' && params[1] !== 'lineups') return this.pmReply("El modo de la guerra debe ser Total o Lineups.");
                let format1;
                let size1 = parseInt(params[3]);
                if (App.bot.formats[Text.toId(params[2])] === undefined && Text.toId(params[2]) !== 'multitier') {
                    return this.errorReply("Formato no válido.");
                } else {
                    if (Text.toId(params[2]) === 'multitier') {
                        format1 = 'Multi-Tier';
                    } else {
                        format1 = App.bot.formats[Text.toId(params[2])].name;
                    }
                }
                if (isNaN(size1) || size1 < 3) return this.pmReply("La cantidad de jugadores debe ser un número mayor a 3.");
                if (!clan.getProfile(params[4]) || !clan.getProfile(params[5])) return this.pmReply("Alguno de los clanes no existía.");
                params[4] = clan.getClanName(params[4]);
                params[5] = clan.getClanName(params[5]);
                let nameA, nameB;
                if (params[1] === 'lineups') {
                    let userCapA = App.userdata.getLastSeen(params[6]);
                    if (!userCapA || userCapA === null) return this.pmReply("El usuario " + Text.escapeHTML(params[6]) + " no está disponible.");
                    nameA = userCapA.name;
                    let targetClanA = clan.findClanFromMember(params[6]);
                    if (Text.toId(targetClanA) !== Text.toId(params[4])) return this.pmReply("El usuario " + Text.escapeHTML(params[6]) + " no pertenece al clan del que se le asigna capitan.");
                    let userCapB = App.userdata.getLastSeen(params[7]);
                    if (!userCapB || userCapB === null) return this.pmReply("El usuario " + Text.escapeHTML(params[7]) + " no está disponible.");
                    nameB = userCapB.name;
                    let targetClanB = clan.findClanFromMember(params[7]);
                    if (Text.toId(targetClanB) !== Text.toId(params[5])) return this.pmReply("El usuario " + Text.escapeHTML(params[7]) + " no pertenece al clan del que se le asigna capitan.");
                }
                let req = '<details><summary><b>Solicitud para creación de Guerra</b> <font style="font-size: 8pt">(Click para ver solicitud)</font></summary><br>Esta solicitud de Guerra solo es visible para <b>Driver</b> (<b>%</b>) o superior!<br>Los comandos para la creación de Guerras están disponibles en <b>.clanshelp</b>. <ul><li><b>Solicitante:</b> <b><span class="username">' + clan.nameColor(this.byIdent.name, true) + '</span></b></li>';
                if (params[1] === 'total') req += '<li><b>Modo</b>: Total</li>';
                if (params[1] === 'lineups') req += '<li><b>Modo</b>: Clásica</li>';
                req += '<li><b>Formato</b>: ' + format1 + '</li><li><b>Jugadores</b>: ' + size1 + '</li><li><b>Clanes</b>: <font color=green><b>' + params[4] + '</b></font> y <font color=green><b>' + params[5] + '</b></font></li>';
                if (params[1] === 'lineups') req += '<li><b>Capitanes</b>: [<font color=green><b>' + params[4] + '</b></font>] <b><span class="username">' + clan.nameColor(nameA, true) + '</span></b> y [<font color=green><b>' + params[5] + '</b></font>] <b><span class="username">' + clan.nameColor(nameB, true) + '</span></b></li>';
                req += '</ul></details>';
                this.send("/addrankhtmlbox %," + stadium(req), Text.mainRoom(App));
                if (params[1] === 'total') discord.messageRoom('<@&654192387765305345> Solicitante: ' + this.byIdent.name + ', Modo: Total, Formato: ' + format1 + ', Jugadores: ' + size1 + ', Clanes: ' + params[4] + ' y ' + params[5], 'room');
                if (params[1] === 'lineups') discord.messageRoom('<@&654192387765305345> Solicitante: ' + this.byIdent.name + ', Modo: Clásica, Formato: ' + format1 + ', Jugadores: ' + size1 + ', Clanes: ' + params[4] + ' y ' + params[5] + ', Capitanes: [' + params[4] + '] ' + nameA + ' y [' + params[5] + '] ' + nameB, 'room');
                this.pmReply("Tu solicitud de guerra ha sido enviada al staff.");
                break;
            case 'clear':
            case 'reset':
                if (!this.isExcepted()) return;
                wars.resetWars();
                this.restrictReply(this.byIdent.name + " ha borrado todas la guerras del Bot.");
                let display9 = "Datos de guerras reinicido por " + this.byIdent.name + ".";
                this.send('/modnote ' + display9, this.room);
                break;
            default:
                this.reply("No se reconoce el comando. Verifica que este bien escrito.");
        }
    },
};
