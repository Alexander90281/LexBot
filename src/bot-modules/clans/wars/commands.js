/**
 * Commands File: War System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Path = require('path');
const Text = Tools('text');

const wars = require('./war.js');
const clan = require('../clan/clan.js');

module.exports = {
    guerra: 'war',
    war: function (App) {
        let roomId = this.room;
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
                this.send('/addhtmlbox ' + wars.getTours(), this.room);
                break;
            case 'nuevo':
            case 'new':
            case 'create':
                let format;
                if (params.length < 6) return this.errorReply("Usage: " + this.token + "war new, [standard/total/lineups], [tier/multitier], [players], [clanA], [clanB]");
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                if (wars.getTourData(roomId)) return this.reply("Ya había una guerra en esta sala.");
                let size = parseInt(params[3]);
                if (size < 1) return this.errorReply("Mínimo deben ser 1 jugadores por clan.");
                if (App.bot.formats[Text.toId(params[2])] === undefined && Text.toId(params[2]) !== 'multitier') {
                    return this.errorReply("Formato no válido.");
                } else {
                    if (Text.toId(params[2]) === 'multitier') {
                        format = 'Multi-Tier';
                    } else {
                        format = App.bot.formats[Text.toId(params[2])].name;
                    }
                }
                if (format.includes('Random') || format.includes('Challenge Cup')) return this.errorReply('No está permitido jugar un formato aleatorio.');
                if (!clan.getProfile(params[4]) || !clan.getProfile(params[5])) return this.errorReply("Alguno de los clanes no existía.");
                params[4] = clan.getClanName(params[4]);
                params[5] = clan.getClanName(params[5]);
                switch (Text.toId(params[1])) {
                    case 'standard':
                        wars.newTeamTour(this.room, 'standard', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]));
                        wars.writeWarData();
                        App.logCommandAction(this);
                        let display1 = this.byIdent.name + " ha iniciado una Guerra Standard entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " de Tier " + format + ".";
                        this.send("/modnote " + display1, this.room);
                        let display2 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + Text.escapeHTML(params[4]) + "</font> y <font color=#048000>" + Text.escapeHTML(params[5]) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Standard<br><b>- <font color="#048000">Jugadores:</font></b> ' + size + ' vs ' + size + '<br><br><center><button name="send" value="/war join" title="Click para unirse"><i class="fa fa-check-circle " style="color:green"></i> <strong>Join</strong></button> | <button name="send" value="/war rules" title="Click para reglas"><i class="fa fa-wrench " style="color:black"></i> <strong>Rules</strong></button> | <button name="send" value="/war help" title="Click para comandos"><i class="fa fa-gear " style="color:black"></i> <strong>Help </strong></button> | <button name="send" value="/war leave" title="Click para salir"><i class="fa fa-times-circle " style="color:red"></i> <strong>Leave</strong></button></center><hr><br>';
                        this.send("/addhtmlbox " + display2, this.room);
                        break;
                    case 'total':
                        wars.newTeamTour(this.room, 'total', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]));
                        wars.writeWarData();
                        App.logCommandAction(this);
                        let display3 = this.byIdent.name + " ha iniciado una Guerra Total entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                        this.send("/modnote " + display3, this.room);
                        let display4 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + Text.escapeHTML(params[4]) + "</font> y <font color=#048000>" + Text.escapeHTML(params[5]) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Total<br><b>- <font color="#048000">Jugadores:</font></b> ' + size + ' vs ' + size + '<br><br><center><button name="send" value="/war join" title="Click para unirse"><i class="fa fa-check-circle " style="color:green"></i> <strong>Join</strong></button> | <button name="send" value="/war rules" title="Click para reglas"><i class="fa fa-wrench " style="color:black"></i> <strong>Rules</strong></button> | <button name="send" value="/war help" title="Click para comandos"><i class="fa fa-gear " style="color:black"></i> <strong>Help </strong></button> | <button name="send" value="/war leave" title="Click para salir"><i class="fa fa-times-circle " style="color:red"></i> <strong>Leave</strong></button></center><hr><br>';
                        this.send("/addhtmlbox " + display4, this.room);
                        break;
                    case 'lineups':
                        if (params.length < 8) return this.reply("Usage: " + this.token + "war new, lineups, multitier, [tamano], [clanA], [clanB], [capitanA], [capitanB]");
                        let targetClan;
                        let userCapA = App.userdata.getLastSeen(params[6]);
                        if (!userCapA || userCapA === null) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no está disponible.");
                        targetClan = clan.findClanFromMember(userCapA.name);
                        if (Text.toId(targetClan) !== Text.toId(params[4])) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no pertenece al clan del que se le asigna capitan.");
                        let userCapB = App.userdata.getLastSeen(params[7]);
                        if (!userCapB || userCapB === null) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no está disponible.");
                        targetClan = clan.findClanFromMember(userCapB.name);
                        if (Text.toId(targetClan) !== Text.toId(params[5])) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no pertenece al clan del que se le asigna capitan.");
                        wars.newTeamTour(this.room, 'lineups', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), userCapA.name, userCapB.name);
                        wars.writeWarData();
                        App.logCommandAction(this);
                        let display5 = this.byIdent.name + " ha iniciado una Guerra Clásica entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                        this.send("/modnote " + display5, this.room);
                        let display6 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + Text.escapeHTML(params[4]) + "</font> y <font color=#048000>" + Text.escapeHTML(params[5]) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Clásica<br><b>- <font color="#048000">Capitanes:</font></b> <b>(' + Text.escapeHTML(params[4]) + ')</b> ' + userCapA.name + ' y <b>(' + Text.escapeHTML(params[5]) + ')</b> ' + userCapB.name + '<b><br>- <font color="#048000">Jugadores:</font></b> ' + size + ' vs ' + size + '<br>- <b><font color="#048000">Registro de alineaciones:</font></b> /war reg, Miembro 1, Miembro 2, Miembro 3, ...<br><br><center><button name="send" value="/war rules" title="Click para reglas"><i class="fa fa-wrench " style="color:black"></i> <strong>Rules</strong></button> | <button name="send" value="/war help" title="Click para comandos"><i class="fa fa-gear " style="color:black"></i> <strong>Help </strong></button><hr></center><br><b><font color=red><center>Los miembros han de ser registrados según el orden de Tiers a decidir entre capitanes. Ejemplo: Miembro 1 jugara SM OU, Miembro 2 jugara SM UU...</center></font></b><br>';
                        this.send("/addhtmlbox " + display6, this.room);
                        break;
                    default:
                        return this.reply("El modo de guerra ha de ser uno de estos: [standard/total/lineups]");
                }
                break;
            case 'end':
            case 'fin':
            case 'delete':
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                let tourData = wars.getTourData(roomId);
                if (!tourData) return this.reply("No había ninguna guerra en esta sala.");
                let display1 = this.byIdent.name + " ha cancelado la guerra entre " + Text.toId(tourData.teamA) + " y " + Text.toId(tourData.teamB) + ".";
                this.send("/modnote " + display1, this.room);
                let display2 = '<br><hr><center><b><big><font color="green">' + this.byIdent.name + ' ha cancelado la Guerra entre ' + tourData.teamA + " y " + tourData.teamB + '</font></big></b></center><hr><br>';
                this.send("/addhtmlbox " + display2, this.room);
                wars.endTeamTour(roomId);
                wars.writeWarData();
                App.logCommandAction(this);
                break;
            case 'j':
            case 'unirse':
            case 'join':
                let err = wars.joinTeamTour(roomId, this.byIdent.name, clan.findClanFromMember(this.byIdent.name));
                wars.writeWarData();
                App.logCommandAction(this);
                if (err) return this.reply(err);
                let freePlaces = wars.getFreePlaces(roomId);
                if (freePlaces > 0) {
                    let display1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Quedan <b>' + freePlaces + '</b> plazas.';
                    this.send("/addhtmlbox " + display1, this.room);
                } else {
                    let display2 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Comienza la guerra!';
                    this.send("/addhtmlbox " + display2, this.room);
                    wars.startTeamTour(roomId);
                    let view = wars.viewTourStatus(roomId);
                    this.send("/addhtmlbox " + view, this.room);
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
                this.send("/addhtmlbox " + display3, this.room);
                break;
            case 'auth':
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                if (params.length < 3) return this.reply("Usage: " + this.token + "war auth, [Capitan1], [Capitan2]");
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
                this.send("/modnote " + display4, this.room);
                break;
            case 'lineup':
            case 'alineacion':
            case 'registrar':
            case 'reg':
                let disp;
                let tourData2 = wars.getTourData(roomId);
                if (!tourData2) return this.reply("No hay una guerra en curso en esta sala.");
                if (Text.toId(this.byIdent.name) !== Text.toId(tourData2.authA) && Text.toId(this.byIdent.name) !== Text.toId(tourData2.authB)) return this.reply("Debes ser Capitan de uno de los dos clanes para hacer esto.");
                let err3 = wars.regParticipants(roomId, this.byIdent.name, target);
                wars.writeWarData();
                App.logCommandAction(this);
                if (err3) return this.reply(err3);
                if (Text.toId(this.byIdent.name) === Text.toId(tourData2.authA)) disp = ' <b>' + clan.nameColor(this.byIdent.name) + '</b> ha registrado la alineación para el clan <b>' + tourData2.teamA + '</b>.';
                if (Text.toId(this.byIdent.name) === Text.toId(tourData2.authB)) disp = ' <b>' + clan.nameColor(this.byident.name) + '</b> ha registrado la alineación para el clan <b>' + tourData2.teamB + '</b>.';
                this.send("/addhtmlbox " + disp, this.room);
                break;
            case 'empezar':
            case 'begin':
            case 'start':
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                let tourData3 = wars.getTourData(roomId);
                if (!tourData3) return this.reply("No hay una guerra en curso en esta sala.");
                if (tourData3.tourRound !== 0) return this.reply("La guerra ya había empezado.");
                let freePlaces2 = wars.getFreePlaces(roomId);
                if (freePlaces2 > 0) return this.reply("Aún quedan plazas libres.");
                wars.startTeamTour(roomId);
                let view1 = wars.viewTourStatus(roomId);
                this.send("/addhtmlbox " + view1, this.room);
                break;
            case 'size':
                let disp1;
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                if (params.length < 2) return this.reply("Usage: " + this.token + "war size, [size]");
                let err4 = wars.sizeTeamTour(roomId, params[1]);
                if (err4) return this.reply(err4);
                let freePlaces3 = wars.getFreePlaces(roomId);
                if (freePlaces3 > 0) {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Quedan <b>' + freePlaces3 + '</b> plazas.';
                    this.send("/addhtmlbox " + disp1, this.room);
                } else {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Comienza la guerra!';
                    this.send("/addhtmlbox" + disp1, this.room);
                    wars.startTeamTour(roomId);
                    let view2 = wars.viewTourStatus(roomId);
                    this.send("/addhtmlbox " + view2, this.room);
                }
                break;
            case 'disqualify':
            case 'dq':
                if (params.length < 2) return this.reply("Usage: " + this.token + "war dq, [user]");
                let clanUser = clan.findClanFromMember(params[1]);
                let canReplace = null;
                if (clanUser && (clan.authMember(clanUser, this.byIdent.name) === 1 || clan.authMember(clanUser, this.byIdent.name) === 2 || clan.authMember(clanUser, this.byIdent.name) === 3)) canReplace = true;
                if (!canReplace && !this.can('modify', this.room)) return null;
                let tourData4 = wars.getTourData(roomId);
                if (!tourData4) return this.reply("No hay una guerra en curso en esta sala.");
                if (!wars.dqTeamTour(roomId, params[1], 'cmd')) return this.reply("No se pudo descalificar al usuario.");
                let userk = App.userdata.getLastSeen(params[1]);
                if (userk) userk = userk.name; else userk = Text.toId(params[1]);
                let display5 = userk + ' fue descalificado por ' + this.byIdent.name + '.';
                this.send("/modnote " + display5, this.room);
                if (wars.isRoundEnded(roomId)) {
                    wars.autoEnd(roomId);
                    wars.writeWarData();
                    App.logCommandAction(this);
                }
                break;
            case 'replace':
                if (params.length < 3) return this.reply("Usage: " + this.token + "war replace, [userA], [userB]");
                let clanUser1 = clan.findClanFromMember(params[1]);
                let canReplace1 = null;
                if (clanUser1 && (clan.authMember(clanUser1, this.byIdent.name) === 1 || clan.authMember(clanUser1, this.byIdent.name) === 2 || clan.authMember(clanUser1, this.byIdent.name) === 3)) canReplace1 = true;
                if (!canReplace1 && !this.can('modify', this.room)) return null;
                let clanReplace = clan.findClanFromMember(params[2]);
                if (Text.toId(clanUser1) !== Text.toId(clanReplace)) return this.reply("Al reemplazar en una guerra, ambos usuarios deben pertener al mismo clan");
                let usera = App.userdata.getLastSeen(params[1]);
                if (usera) usera = usera.name; else usera = Text.toId(params[1]);
                let userb = App.userdata.getLastSeen(params[2]);
                if (userb) {
                    userb = userb.name;
                } else {
                    return this.reply("El usuario por el que reemplazas debe estar conectado.");
                }
                for (let b in wars.wars[roomId].byes) {
                    if (Text.toId(userb) === b) return this.errorReply("No puedes reemplazar por un usuario que pasó de ronda.");
                }
                let err5 = wars.replaceParticipant(roomId, params[1], params[2]);
                wars.writeWarData();
                App.logCommandAction(this);
                if (err5) return this.reply(err5);
                let display6 = usera + ' ha sido reemplazado por ' + userb + '.';
                this.send("/modnote " + display6, this.room);
                break;
            case 'invalidate':
                if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
                if (params.length < 2) return this.reply("Usage: " + this.token + "war invalidate, [user1]");
                let tourData5 = wars.getTourData(roomId);
                if (!tourData5) return this.reply("No hay una guerra en curso en esta sala.");
                let matchupId = wars.findMatchup(roomId, params[1]);
                if (!wars.invalidate(roomId, matchupId)) return this.reply("No se pudo invalidar el resultado. Puede que aún no se haya establecido ningún resultado.");
                wars.invalidate(roomId, matchupId);
                wars.writeWarData();
                App.logCommandAction(this);
                let display7 = this.byIdent.name + ' ha invalidado la batalla entre ' + tourData5.matchups[matchupId].from + ' y ' + tourData5.matchups[matchupId].to + '.';
                this.send("/modnote " + display7, this.room);
                break;
            case 'ronda':
            case 'round':
                if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
                let display = wars.viewTourStatus(roomId);
                return this.send('/addhtmlbox ' + display, this.room);
            default:
                this.reply("No se reconoce el comando. Quizás te pueda ayudar " + this.token + "warhelp.");
        }
    },
};
