/**	
 * Commands File: Custom War System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Text = Tools('text');

const wars = require('./war.js');
const clan = require('../clan/clan.js');

function capitalizeFirst(str) {
    return str[0].toUpperCase() + str.substring(1);
}

module.exports = {
    customwar: 'cwars',
    customwars: 'cwars',
    cwar: 'cwars',
    cwars: function (App) {
        let roomId = this.room;
        let params;
        let target = this.arg.toLowerCase().trim();
        if (!target) {
            params = ['round'];
        } else {
            params = target.split(',');
        }
        switch (Text.toId(params[0])) {
            case 'create':
            case 'new':
                let format;
                if (params.length < 7) return this.errorReply('Uso: ' + this.token + 'customwar new, [standard/total], [tier], [players], [teamA], [teamB], [room/groupchat]');
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let roomType = params[6].trim();
                if (roomType !== 'groupchat' && roomType !== 'room') return this.errorReply("La sala para guerra no esta valida. Debe ser room o groupchat.");
                if (wars.getTourData(roomId) && roomType !== 'groupchat') return this.errorReply("Ya había una guerra en esta sala.");
                for (let u in params) params[u] = params[u].trim();
                if (App.bot.formats[Text.toId(params[2])] === undefined && Text.toId(params[2]) !== 'multitier') {
                    return this.errorReply("Formato no válido.");
                } else {
                    if (Text.toId(params[2]) === 'multitier') {
                        format = 'Multi-Tier';
                    } else {
                        format = App.bot.formats[Text.toId(params[2])].name;
                    }
                }
                let players = parseInt(params[3]);
                if (isNaN(players)) return this.errorReply("Debes especificar un numero.");
                let teamA = params[4];
                let teamB = params[5];
                if (players < 1) return this.errorReply('Es necesario contar con mínimo 2 jugadores por equipo.');
                if (roomType === 'groupchat') {
                    switch (Text.toId(params[1])) {
                        case 'standard':
                            if (format === 'multitier') return this.errorReply('Las guerras multitier no están permitidas.');
                            let gcname = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname, this.room);
                            let roomName = 'groupchat-' + Text.mainRoom(App) + '-' + Text.toId(gcname);
                            wars.newCustomTour(roomName, 'standard', format, players, Text.toId(teamA), Text.toId(teamB), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display1 = this.byIdent.name + " ha iniciado una Guerra Standard entre " + Text.toId(teamA) + " y " + Text.toId(teamB) + " de Tier " + format + ".";
                            this.send('/modnote ' + display1, this.room);
                            let display2 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + capitalizeFirst(teamA) + "</font> y <font color=#048000>" + capitalizeFirst(teamB) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Standard<br><b>- <font color="#048000">Jugadores:</font></b> ' + players + ' vs ' + players + '<br><center><button name="send" value="/customwar join ' + Text.toId(teamA) + '">Join ' + Text.toId(teamA) + '</button> | <button name="send" value="/customwar join ' + Text.toId(teamB) + '">Join ' + Text.toId(teamB) + '</button></center><hr><br>';
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display2, this.room);
                            break;
                        case 'total':
                            if (format === 'multitier') return this.errorReply('Las guerras multitier no están permitidas.');
                            let gcname1 = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname1, this.room);
                            let roomName1 = 'groupchat-' + Text.mainRoom(App) + '-' + Text.toId(gcname1);
                            wars.newCustomTour(roomName1, 'total', format, players, Text.toId(teamA), Text.toId(teamB), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display3 = this.byIdent.name + " ha iniciado una Guerra Total entre " + Text.toId(teamA) + " y " + Text.toId(teamB) + " de Tier " + format + ".";
                            this.send('/modnote ' + display3, this.room);
                            let display4 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + capitalizeFirst(teamA) + "</font> y <font color=#048000>" + capitalizeFirst(teamB) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Total<br><b>- <font color="#048000">Jugadores:</font></b> ' + players + ' vs ' + players + '<br><center><button name="send" value="/customwar join ' + Text.toId(teamA) + '">Join ' + Text.toId(teamA) + '</button> | <button name="send" value="/customwar join ' + Text.toId(teamB) + '">Join ' + Text.toId(teamB) + '</button></center><hr><br>';
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display4, this.room);
                            break;
                        default:
                            return this.reply('El modo de guerra ha de ser uno de estos: [standard/total]');
                    }
                } else {
                    switch (Text.toId(params[1])) {
                        case 'standard':
                            if (format === 'multitier') return this.errorReply('Las guerras multitier no están permitidas.');
                            wars.newCustomTour(roomId, 'standard', format, players, Text.toId(teamA), Text.toId(teamB), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display1 = this.byIdent.name + " ha iniciado una Guerra Standard entre " + Text.toId(teamA) + " y " + Text.toId(teamB) + " de Tier " + format + ".";
                            this.send('/modnote ' + display1, this.room);
                            let display2 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + capitalizeFirst(teamA) + "</font> y <font color=#048000>" + capitalizeFirst(teamB) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Standard<br><b>- <font color="#048000">Jugadores:</font></b> ' + players + ' vs ' + players + '<br><center><button name="send" value="/customwar join ' + Text.toId(teamA) + '">Join ' + Text.toId(teamA) + '</button> | <button name="send" value="/customwar join ' + Text.toId(teamB) + '">Join ' + Text.toId(teamB) + '</button></center><hr><br>';
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display2, this.room);
                            break;
                        case 'total':
                            if (format === 'multitier') return this.errorReply('Las guerras multitier no están permitidas.');
                            wars.newCustomTour(roomId, 'total', format, players, Text.toId(teamA), Text.toId(teamB), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display3 = this.byIdent.name + " ha iniciado una Guerra Total entre " + Text.toId(teamA) + " y " + Text.toId(teamB) + " de Tier " + format + ".";
                            this.send('/modnote ' + display3, this.room);
                            let display4 = '<br><hr><center><font size=3><b>¡Ha iniciado una Guerra entre <font color=#048000>' + capitalizeFirst(teamA) + "</font> y <font color=#048000>" + capitalizeFirst(teamB) + '</font>!</b></font><br><br></center><b>- <font color="#048000">Host:</font></b> ' + this.byIdent.name + '<br><b>- <font color="#048000">Formato:</font></b> ' + format + '<br><b>- <font color="#048000">Modo:</font></b> Total<br><b>- <font color="#048000">Jugadores:</font></b> ' + players + ' vs ' + players + '<br><center><button name="send" value="/customwar join ' + Text.toId(teamA) + '">Join ' + Text.toId(teamA) + '</button> | <button name="send" value="/customwar join ' + Text.toId(teamB) + '">Join ' + Text.toId(teamB) + '</button></center><hr><br>';
                            this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + display4, this.room);
                            break;
                        default:
                            return this.reply('El modo de guerra ha de ser uno de estos: [standard/total]');
                    }
                }
                break;
            case 'fin':
            case 'end':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let tourData = wars.getTourData(roomId);
                if (!tourData || tourData === undefined) return this.errorReply('No había una guerra en esta sala.');
                let display1 = this.byIdent.name + " ha cancelado la guerra entre " + Text.toId(tourData.teamA) + " y " + Text.toId(tourData.teamB) + ".";
                this.send("/modnote " + display1, this.room);
                let display2 = '<div class="broadcast-red"><strong>' + this.byIdent.name + ' ha cancelado la Guerra entre ' + tourData.teamA + ' y ' + tourData.teamB + '!</strong><br>Usa el comando <b>,war request</b> para solicitar otra guerra.</div><br>';
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, this.room);
                wars.endTeamTour(roomId);
                wars.writeWarData();
                App.logCommandAction(this);
                break;
            case 'j':
            case 'unirse':
            case 'join':
                if ((this.byIdent.name).includes('>') || (this.byIdent.name).includes('<')) return this.reply('No te puedes unir a la guerra porque tu nombre contiene <>.');
                let tourData1 = wars.getTourData(roomId);
                let team = Text.toId(params[1]);
                if (!team.includes(tourData1.teamA) && !team.includes(tourData1.teamB)) return this.errorReply('Debes ingresar a un equipo válido.');
                let err = wars.joinTeamTour(roomId, this.byIdent.name, Text.toId(team));
                wars.writeWarData();
                App.logCommandAction(this);
                if (err) return this.errorReply(err);

                let freePlaces = wars.getFreePlaces(roomId);
                if (freePlaces > 0) {
                    let display1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Quedan <b>' + freePlaces + '</b> plazas.';
                    this.send("/addhtmlbox " + display1, this.room);
                } else {
                    let display2 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> se ha unido a la guerra. Inicia la guerra!';
                    this.send("/addhtmlbox " + display2, this.room);
                    wars.startTeamTour(roomId);
                    let view1 = wars.viewTourStatus(roomId);
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view1, this.room);
                }
                break;
            case 'l':
            case 'salir':
            case ' leave':
                let err1 = wars.leaveTeamTour(roomId, this.byIdent.name);
                wars.writeWarData();
                App.logCommandAction(this);
                if (err1) return this.errorReply(err1);
                let freePlaces1 = wars.getFreePlaces(roomId);
                let display3 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha salido de la guerra. Quedan <b>' + freePlaces1 + '</b> plazas.';
                this.send("/addhtmlbox " + display3, this.room);
                break;
            case 'size':
                let disp1;
                if (params.length < 2) return this.reply("Uso: " + this.token + "customwar size, [size]");
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let err2 = wars.sizeTeamTour(roomId, params[1]);
                if (err2) return this.errorReply(err);
                let freePlaces2 = wars.getFreePlaces(roomId);
                if (freePlaces2 > 0) {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Quedan <b>' + freePlaces2 + '</b> plazas.';
                    this.send("/addhtmlbox " + disp1, this.room);
                } else {
                    disp1 = '<b>' + clan.nameColor(this.byIdent.name) + '</b> ha cambiado la cantidad de jugadores a <b>' + parseInt(params[1]) + '</b>. Inicia la guerra!';
                    this.send("/addhtmlbox" + disp1, this.room);
                    wars.startTeamTour(roomId);
                    let view2 = wars.viewTourStatus(roomId);
                    this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view2, this.room);
                }
                break;
            case 'dq':
            case 'disqualify':
                if (params.length < 2) return this.reply("Uso: " + this.token + "customwar dq, [user]");
                if (!this.can('war', this.room)) return null;
                let tourData2 = wars.getTourData(roomId);
                if (!tourData2) return this.errorReply("No hay una guerra en curso en esta sala.");
                if (!wars.dqTeamTour(roomId, target, 'cmd')) return this.errorReply("No se pudo descalificar al usuario.");
                let userk = App.userdata.getLastSeen(params[1]);
                if (userk) userk = userk.name; else userk = Text.toId(params[1]);
                let display5 = '<b>' + clan.nameColor(userk) + '</b> fue descalificado por <b>' + clan.nameColor(this.byIdent.name) + '</b>.';
                this.send("/addhtmlbox " + display5, this.room);
                let view3 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view3, this.room);
                if (wars.isRoundEnded(roomId)) {
                    wars.autoEnd(roomId);
                    wars.writeWarData();
                }
                break;
            case 'replace':
                if (params.length < 3) return this.reply("Uso: " + this.token + "customwar replace, [userA], [userB]");
                if (!this.can('war', this.room)) return null;
                let usera = App.userdata.getLastSeen(params[1]);
                if (usera) usera = usera.name; else usera = Text.toId(params[1]);
                let userb = App.userdata.getLastSeen(params[2]);
                if (userb) {
                    userb = userb.name;
                } else {
                    return this.errorReply("El usuario por el que reemplazas debe estar conectado.");
                }
                if (wars.wars[roomId] !== undefined) {
                    for (let b in wars.wars[roomId].byes) {
                        if (Text.toId(userb) === b) return this.errorReply("No puedes reemplazar por un usuario que pasó de ronda.");
                    }
                }
                let err3 = wars.replaceParticipant(roomId, params[1], params[2]);
                wars.writeWarData();
                if (err3) return this.errorReply(err);
                let display6 = '<b>' + clan.nameColor(usera) + '</b> ha sido reemplazado por <b>' + clan.nameColor(userb) + '</b>.';
                this.send("/addhtmlbox " + display6, this.room);
                let view4 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + view4, this.room);
                break;
            case 'round':
            case 'ronda':
                if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
                let display7 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display7, this.room);
                break;
            default:
                this.reply("No se reconoce el comando. Verifica que este bien escrito.");
        }
    },
};
