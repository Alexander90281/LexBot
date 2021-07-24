/*
 * Commands File: League System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Text = Tools('text');
const Pkmn = Tools('inexact-pokemon');
const league = require('./league.js');

let openGym = Object.create(null);

const Db = require('origindb')('config/db');
const COOLDOWN = 10 * 60 * 1000;

module.exports = {
    medallist: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let disp = "<strong>~ Ligas de Hispano</strong><br><br><strong>Medallas (ID)</strong>: " + league.getAllMedals();
            this.send("/pmuhtml " + this.byIdent.name + "," + Text.parseUserIdent(App.bot.getBotNick()).id + "," + disp, Text.mainRoom(App));
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medalinfo: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        //if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply("Uso: " + this.token + "medalinfo [leader]");
            if (!league.findLeagueFromLeader(target)) return this.pmReply("El usuario no es miembro de la liga.");
            let medalid = league.medalFromLeader(target);
            let info = league.medalInfo(target, medalid);
            let userT = App.userdata.getLastSeen(Text.toId(target));
            if (!userT || userT === null) return this.pmReply('El usuario ' + target + ' no existe o no está disponible.');
            let disp = 'Los usuarios ' + Text.toListString(info) + ' tienen la medalla de ' + league.nameColor(userT.name, true) + '.<br> Numero de usuarios con la medalla: ' + info.length;
            this.send("/pmuhtml " + this.byIdent.name + "," + Text.parseUserIdent(App.bot.getBotNick()).id + "," + disp, Text.mainRoom(App));
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medaldata: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.toLowerCase().trim();
            if (!target) return this.pmReply("No has especificado ninguna medalla.");
            target = target.trim();
            let medalData = league.getMedalData(target);
            if (!medalData) return this.pmReply("La medalla especificada no existe.");
            let disp = '<strong>~ Ligas de Hispano</strong><br><br><center><img src="' + encodeURI(medalData.image) + '" title="' + Text.escapeHTML(medalData.name) + '" width="' + Text.escapeHTML(medalData.width) + '" height="' + Text.escapeHTML(medalData.height) + '" /><br><br><strong>Medalla ' + Text.escapeHTML(medalData.name) + '</strong></center>';
            this.send("/pmuhtml " + this.byIdent.name + "," + Text.parseUserIdent(App.bot.getBotNick()).id + "," + disp, Text.mainRoom(App));
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    newmedal: 'addmedal',
    addmedal: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply("No has especificado ninguna medalla.");
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 5) return this.pmReply("Uso: " + this.token + "addmedal [id], [name], [width], [height], [image]");
            if (league.newMedal(params[0], params[1], params[4], params[2], params[3])) return this.pmReply("Medalla " + Text.toId(params[0]) + " creada con exito.");
            this.pmReply("La medalla especificada ya existía.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    deletemedal: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.toLowerCase().trim();
            if (!target) return this.pmReply("No has especificado ninguna medalla.");
            target = target.trim();
            if (league.deleteMedal(target)) return this.pmReply("Medalla " + Text.toId(target) + " eliminada con exito.");
            this.pmReply("La medalla especificada no existe.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medaledit: 'editmedal',
    editmedal: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply("No has especificado ninguna medalla.");
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "editmedal [id], [name/image/width/height], [data]");
            let opc = Text.toId(params[1]).substr(0, 1);
            if (league.editMedal(params[0], opc, params[2])) return this.pmReply("Usa " + this.token + "medaldata " + params[0] + " para ver los cambios.");
            this.pmReply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medals: 'medallas',
    medallas: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        //if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let targetUser = Text.toId(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (target) targetUser = Text.toId(target);
        let userT = App.userdata.getLastSeen(targetUser);
        if (userT) {
            userT = userT.name;
        } else {
            userT = targetUser;
        }
        let html = '<br><center><strong>Medallas de ' + league.nameColor(userT) + ' en Hispano</strong></center><center>';
        html += league.getMedalRaw(userT);
        html += '</center>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', League Badges, ' + html, Text.mainRoom(App));
    },

    medallero: function (App) {
        if (!this.can('leagues', this.room)) return this.replyAccessDenied('leagues');
        let targetUser = Text.toId(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (target) targetUser = Text.toId(target);
        let userT = App.userdata.getLastSeen(targetUser);
        if (userT) {
            userT = userT.name;
        } else {
            userT = targetUser;
        }
        let html = '<br><center><strong>Medallas de ' + league.nameColor(userT) + ' en Hispano</strong></center><center>';
        html += league.getMedalRaw(userT);
        html += '</center>';
        this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
    },

    leaguemedal: 'medallaliga',
    medallaliga: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        //if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let targetUser = Text.toId(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (target) targetUser = Text.toId(target);
        let userT = App.userdata.getLastSeen(targetUser);
        if (userT) {
            userT = userT.name;
        } else {
            userT = targetUser;
        }
        let medalId = league.findMedal(userT);
        if (!medalId) return this.pmReply(userT + " no es miembro de ninguna liga de Hispano.");
        let medalData = league.getMedalData(medalId);
        if (!medalData) return this.pmReply("La medalla especificada no existe.");
        let disp = '<strong>~ Ligas de Hispano</strong><br><br><center><img src="' + encodeURI(medalData.image) + '" title="' + Text.escapeHTML(medalData.name) + '" width="' + Text.escapeHTML(medalData.width) + '" height="' + Text.escapeHTML(medalData.height) + '" /><br><br><b>' + league.nameColor(userT) + '</b> puede hacer entrega de la medalla <b>' + Text.escapeHTML(medalData.name) + '</b></center>';
        this.send('/pmuhtml ' + this.byIdent.name + ', ' + Text.parseUserIdent(App.bot.getBotNick()).id + ', ' + disp, Text.mainRoom(App));
    },

    //league page command
    league: 'liga',
    liga: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        //if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let target = this.arg.toLowerCase().trim();
        let leagueId = league.findLeague(target, Text.mainRoom(App));
        if (!leagueId) return this.pmReply("La liga especificada no está registrada en Hispano.");
        let disp = '<br>' + league.getLeagueTable(leagueId) + '';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', ' + leagueId + ' League, ' + disp, Text.mainRoom(App));
    },

    //league chat command
    ligainfo: function (App) {
        if (!this.can('leagues', this.room)) return this.replyAccessDenied('leagues');
        let target = this.arg.toLowerCase().trim();
        let leagueId = league.findLeague(target, Text.mainRoom(App));
        if (!leagueId) return this.pmReply("La liga especificada no está registrada en Hispano.");
        let disp = '<details><summary><b>Liga ' + league.league[leagueId].name + '</b> <font style="font-size: 8pt">(Click para ver detalles)</font></summary><br>' + league.getLeagueTable(leagueId) + '</details>';
        this.send('/addhtmlbox ' + disp, this.room);
    },

    leaguelist: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        //if (!this.can('leagues', this.room)) return this.replyAccessDenied('leagues');
        let disp = "<strong>~ Ligas de Hispano</strong><br><br><strong>Ligas (ID)</strong>: " + league.getAllLeagues();
        this.send("/pmuhtml " + this.byIdent.name + "," + Text.parseUserIdent(App.bot.getBotNick()).id + "," + disp, Text.mainRoom(App));
    },

    addleague: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('league');
        let target = this.arg.trim();
        if (!target) return this.pmReply("No has especificado ninguna liga.");
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "addleague [id], [name], [owner]");
        if (league.newLeague(params[0], params[1], params[2], params[3])) return this.pmReply("Liga " + Text.toId(params[0]) + " creada con exito.");
        this.pmReply("La liga especificada ya existía.");
    },

    deleteleague: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('league');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.pmReply("No has especificado ninguna liga.");
        target = target.trim();
        if (league.deleteLeague(target)) return this.pmReply("Liga " + Text.toId(target) + " eliminada con exito.");
        this.pmReply("La liga especificada no existe.");
    },

    eleague: 'editleague',
    editleague: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('league');
        let target = this.arg.trim();
        if (!target) return this.pmReply("No has especificado ninguna liga.");
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "editleague [id], [name], [data]");
        let opc = Text.toId(params[1]).substr(0, 1);
        if (league.editLeague(params[0], opc, params[2])) return this.pmReply('Usa ' + this.token + "liga " + params[0] + ' para ver los cambios.');
        this.pmReply("Alguno de los datos no es correcto.");
    },

    setgymleader: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'setgymleader [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "setgymleader [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.pmReply('Advertencia: ' + params[1] + ' está desconectado.');
            if (league.addLeader(params[0], params[1], 'g', params[2])) return this.pmReply('Usuario ' + userstat.name + ' asignado en el puesto correspondiente.');
            this.pmReply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    setelite: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'setelite [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "setelite [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.pmReply('Advertencia: ' + params[1] + ' está desconectado.');
            if (league.addLeader(params[0], params[1], 'e', params[2])) return this.pmReply('Usuario ' + userstat.name + ' asignado en el puesto correspondiente.');
            this.pmReply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    setchamp: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'setcampeon [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.pmReply("Uso: " + this.token + "setcampeon [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.pmReply('Advertencia: ' + params[1] + ' está desconectado.');
            if (league.addLeader(params[0], params[1], 'c', params[2])) return this.pmReply('Usuario ' + userstat.name + ' asignado en el puesto correspondiente.');
            this.pmReply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    removeleaguemember: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'removegymleader [id-league], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 2) return this.pmReply("Uso: " + this.token + "removegymleader [id-league], [id-medal]");
            if (league.removeLeader(params[0], params[1])) return this.pmReply('Puesto de la liga especificada borrado con exito.');
            this.pmReply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    givemedal: 'darmedalla',
    concedemedal: 'darmedalla',
    darmedalla: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.pmReply('Uso: ' + this.token + 'darmedalla [user]');
        let params = target.split(',');
        if (params.length === 1) {
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.pmReply('El usuario ' + Text.toId(target) + ' no existe o no está disponible.');
            let leagueid = league.findLeagueFromLeader(this.byIdent.name);
            let medalId = league.findMedal(this.byIdent.name, leagueid);
            if (!medalId) return this.pmReply('No estas registrado como miembro de la liga.');
            let medalData = league.getMedalData(medalId);
            if (!league.giveMedal(medalId, params[0])) return this.pmReply('El usuario ya poseía la medalla que intentas entregar.');
            let disp = '<strong>~ Ligas de Hispano</strong><br><br><b>' + league.nameColor(this.byIdent.name) + '</b> te ha entregado la medalla <b>' + medalData.name + '</b>!<br><br>Recuerda que puedes ver tus medallas con el comando <code><strong>' + this.token + 'medals</strong></code>.';
            this.send('/pmuhtml ' + userT.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
            let disp2 = '<strong>~ Ligas de Hispano</strong><br><br>Has entregado la medalla <b>' + medalData.name + '</b> a <b>' + league.nameColor(userT.name) + '</b>.';
            this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, Text.mainRoom(App));
            let disp3 = this.byIdent.name + " ha entregado su medalla " + medalData.name + " a " + userT.name + '.';
            this.send('/modnote ' + disp3, Text.mainRoom(App));
            return;
        } else if (params.length > 1) {
            if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('league');
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.pmReply('El usuario ' + params[0] + ' no existe o no está disponible.');
            if (!league.giveMedal(params[1], params[0])) return this.pmReply('El usuario ya poseía dicha medalla o el Id es incorrecto.');
            return this.pmReply('Medalla ' + league.getMedalData(params[1]).name + ' entregada a ' + userT.name + '.');
        }
        return this.pmReply('Uso: ' + this.token + 'darmedalla [user], (id)');
    },

    takemedal: 'quitarmedalla',
    quitarmedalla: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        if (!target) return this.pmReply('Uso: ' + this.token + 'quitarmedalla [user], (id)');
        let params = target.split(',');
        if (params.length === 1) {
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.pmReply('El usuario ' + params[0] + ' no existe o no está disponible.');
            let leagueid = league.findLeagueFromLeader(this.byIdent.name);
            let medalId = league.findMedal(this.byIdent.name, leagueid);
            if (!medalId) return this.pmReply('No estas registrado como miembro de la liga.');
            if (!league.removeMedal(medalId, params[0])) return this.pmReply('El usuario no poseía la medalla que intentas remover.');
            let disp = '<strong>~ Ligas de Hispano</strong><br><br><b>' + league.nameColor(this.byIdent.name) + '</b> te ha retirado su medalla.';
            this.send('/pmuhtml ' + userT.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
            let disp2 = '<strong>~ Ligas de Hispano</strong><br><br>Has retirado tu medalla a <b>' + league.nameColor(userT.name) + '</b>.';
            this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, Text.mainRoom(App));
            let disp3 = this.byIdent.name + " ha retirado su medalla a " + userT.name + '.';
            this.send('/modnote ' + disp3, Text.mainRoom(App));
            return;
        } else if (params.length > 1) {
            if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) return this.replyAccessDenied('league');
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.pmReply('El usuario ' + params[0] + ' no existe o no está disponible.');
            if (!league.removeMedal(params[1], params[0])) return this.pmReply('El usuario no poseía dicha medalla o el Id es incorrecto.');
            return this.pmReply('Medalla ' + league.getMedalData(params[1]).name + ' retirada a ' + userT.name + '.');
        }
        return this.pmReply('Uso: ' + this.token + 'quitarmedalla [user], (id)');
    },

    removeallmedals: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.isExcepted()) return;
        let target = this.arg.trim();
        if (!target) return this.pmReply('Uso: ' + this.token + 'removeallmedals [user]');
        league.resetMedals(target);
        this.restrictReply('Has quitado todas las medallas de ' + target + '.');
        let display = "Medallas de " + target + " removidas por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    resetallmedals: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) === null && this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
        league.resetAllMedals();
        this.restrictReply('Has reiniciado todas las medallas de la liga.');
        let display = "Las medallas de la liga se han reiniciado, por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    opengym: function (App) {
        let timer = Db('cooldown').get(this.byIdent.id, {});
        let gymstats = Db('leaguestat').get(this.byIdent.id, {});
        if (Date.now() - timer.opengym < COOLDOWN) return this.errorReply("Solo puedes usar este comando cada 10 minutos.");
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let target = this.arg.trim();
        target = Text.toId(target);
        const userid = this.byIdent.id;
        const curLeague = league.league[target];
        const leaguename = league.findLeagueFromLeader(this.byIdent.name);
        if (target === '') return this.pmReply('Uso: ' + this.token + 'opengym [league]');
        if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');
        let leaders = [];
        for (let i in curLeague.leaders) {
            leaders.push(Text.toId(curLeague.leaders[i].user));
        }
        if (!leaders.includes(this.byIdent.id)) return this.errorReply('No tienes la autoridad para usar este comando.');
        if (openGym !== undefined && openGym[userid]) return this.errorReply('Ya anunciaste que tu gimnasio está buscando retadores.');
        let html = '<div style="border: 1px solid rgb(22 , 27 , 27) ; border-radius: 5px ; padding-left: 50px ; padding-right: 50px ; padding-top: 7px ; padding-bottom: 7px ; background: linear-gradient(to top , rgba(224 , 41 , 110 , 0.8) 0% , rgba(224 , 41 , 110 , 0.8) 5% , rgba(224 , 41 , 110 , 0.6) 45% , rgba(156 , 7 , 87 , 0.5) 50% , rgba(156 , 7 , 87 , 0.8) 90%) ; font-size: 10pt"><center><br><p style="font-size: 11pt">[<b>Liga ' + leaguename.toUpperCase() + '</b>] ';
        html += '<span class="username">' + this.byIdent.name + '</span> está aceptando retos de entrenadores!</p><br></center></div>';
        this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
        openGym[userid] = true;
        gymstats.stat = Date.now();
        gymstats.close = null;
        timer.opengym = Date.now();
        Db('leaguestat').set(this.byIdent.id, gymstats);
        Db('cooldown').set(this.byIdent.id, timer);
    },

    closegym: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        let gymstats = Db('leaguestat').get(this.byIdent.id, {});
        let target = this.arg.trim();
        target = Text.toId(target);
        const userid = this.byIdent.id;
        const curLeague = league.league[target];
        const leaguename = league.findLeagueFromLeader(this.byIdent.name);
        if (target === '') return this.pmReply('Uso: ' + this.token + 'closegym [league]');
        if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');
        let leaders = [];
        for (let i in curLeague.leaders) {
            leaders.push(Text.toId(curLeague.leaders[i].user));
        }
        if (!leaders.includes(userid)) return this.errorReply('No tienes la autoridad para usar este comando.');
        if (openGym === undefined || openGym[userid] === undefined) return this.errorReply('No tienes tu gimnasio abierto ahora mismo.');
        let html = '<div style="border: 1px solid rgb(22 , 27 , 27) ; border-radius: 5px ; padding-left: 50px ; padding-right: 50px ; padding-top: 7px ; padding-bottom: 7px ; background: linear-gradient(to top , rgba(224 , 41 , 110 , 0.8) 0% , rgba(224 , 41 , 110 , 0.8) 5% , rgba(224 , 41 , 110 , 0.6) 45% , rgba(156 , 7 , 87 , 0.5) 50% , rgba(156 , 7 , 87 , 0.8) 90%) ; font-size: 10pt"><center><br><p style="font-size: 11pt">[<b>Liga ' + leaguename.toUpperCase() + '</b>] ';
        html += '<span class="username">' + this.byIdent.name + '</span> ya no está aceptando desafios.</p><br></center></div>';
        this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
        delete openGym[userid];
        gymstats.close = true;
        Db('leaguestat').set(this.byIdent.id, gymstats);
    },

    forceclosegym: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'forceclosegym [league], [usuario]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 2) return this.pmReply('Uso: ' + this.token + 'forceclosegym [league], [usuario]');
            let member = Text.toId(params[1]);
            let gymstats = Db('leaguestat').get(member, {});
            params[0] = Text.toId(params[0]);
            let curLeague = league.league[params[0]];
            if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');
            if (openGym === undefined || openGym[member] === undefined) return this.errorReply('El gimnasio especificado no esta abierto ahora mismo.');
            let user = App.userdata.getLastSeen(member);
            if (!user || user === null) return this.pmReply('El usuario ' + Text.toId(member) + ' no existe o no está disponible.');
            delete openGym[member];
            let html = '<div style="border: 1px solid rgb(22 , 27 , 27) ; border-radius: 5px ; padding-left: 50px ; padding-right: 50px ; padding-top: 7px ; padding-bottom: 7px ; background: linear-gradient(to top , rgba(224 , 41 , 110 , 0.8) 0% , rgba(224 , 41 , 110 , 0.8) 5% , rgba(224 , 41 , 110 , 0.6) 45% , rgba(156 , 7 , 87 , 0.5) 50% , rgba(156 , 7 , 87 , 0.8) 90%) ; font-size: 10pt"><center><br><p style="font-size: 11pt">[<b>Staff</b>] El gimnasio de <span class="username">' + user.name + '</span> ha sido cerrado por ';
            html += '<span class="username">' + this.byIdent.name + '</span>.</p><br></center></div>';
            this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
            gymstats.close = true;
            Db('leaguestat').set(this.byIdent.id, gymstats);
        } else {
            return this.errorReply('No tienes acceso a este comando.');
        }
    },

    opengymlist: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        //if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let leaders = [];
        for (let i in openGym) {
            let member = App.userdata.getLastSeen(i);
            leaders.push(league.nameColor(member.name, true));
        }
        if (leaders.length === 0) return this.errorReply('No hay ningún gimnasio abierto ahora mismo.');
        let html = '<strong>~ Ligas de Hispano</strong><br><br>';
        if (leaders.length === 1) html += '- El líder de gimnasio ' + leaders[0] + ' está aceptando desafios.<br>';
        if (leaders.length === 2) html += '- Los líderes de gimnasio ' + leaders[0] + ' y ' + leaders[1] + ' están aceptando desafios.<br>';
        if (leaders.length >= 3) html += '- Los líderes de gimnasio ' + leaders.slice(0, -1).join(", ") + ', y ' + leaders.slice(-1)[0] + ' están aceptando desafios.<br>';
        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + html, Text.mainRoom(App));
    },

    lastopen: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'driver')) {
            let target = this.arg.trim();
            if (!target) return this.pmReply('Uso: ' + this.token + 'lastopen [leader]');
            if (!league.findLeagueFromLeader(target)) return this.pmReply("El usuario no es leader de liga.");
            let gymstats = Db('leaguestat').get(Text.toId(target), {});
            let lastOpen = gymstats.stat;
            let time = Math.round((Date.now() - lastOpen) / 1000);
            let times = [];
            let aux;
            aux = time % 60; // Seconds
            if (aux > 0 || time === 0) times.unshift(aux + ' ' + (aux === 1 ? 'segundo' : 'segundos'));
            time = Math.floor(time / 60);
            aux = time % 60; // Minutes
            if (aux > 0) times.unshift(aux + ' ' + (aux === 1 ? 'minuto' : 'minutos'));
            time = Math.floor(time / 60);
            aux = time % 24; // Hours
            if (aux > 0) times.unshift(aux + ' ' + (aux === 1 ? 'hora' : 'horas'));
            time = Math.floor(time / 24); // Days
            if (time > 0) times.unshift(time + ' ' + (time === 1 ? 'día' : 'días'));
            let reply = times.join(', ');
            if (gymstats.close === null) return this.pmReply('El gimnasio esta abierto');
            this.pmReply('El gym fue abierto hace: ' + reply);
        } else {
            return this.errorReply('No tienes acceso a este comando.');
        }
    },

    leaguehelp: function (App) {
        let display = "<br><center><b>Ligas de Hispano</b></center>";
        display += "<br>&nbsp;&nbsp;<b>Comandos</b>";
        display += "<br><small>";
        display += "&nbsp;&nbsp;Como recordatorio, los comandos deben usarse directamente desde el mensaje privado de " + Text.parseUserIdent(App.bot.getBotNick()).name + ".<br>&nbsp;&nbsp;También es importante recordar que deben obviarse los corchetes a la hora de usar los comandos.";
        display += "<ul><li><details><summary><b>Comandos Generales</b> <font style='font-size: 8pt'>(click para ver información)</font></summary><br><strong>&nbsp;&nbsp;Comandos Generales para el Plugin de Ligas</strong><br><br>";
        display += "(<b>*</b>) Pueden requerir permisos de <b>Líder</b>, <b>Elite</b> o <b>Campeón</b> de Liga.<br><br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "medals</strong> [usuario] - muestra las medallas con las que cuenta un usuario.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "medallero</strong> [usuario] - muestra las medallas con las que cuenta un usuario en la sala. (solo staff)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "leaguelist</strong> - muestra la lista de IDs de ligas registradas. .<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "leaguemedal</strong> [usuario] - muestra la medalla de la que un usuario puede hacer entrega.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "league</strong> [liga] - muestra información general de una liga.<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "ligainfo</strong> [liga] - muestra información general de una liga en la sala. (solo staff)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "opengym</strong> [liga] - anuncia en la sala que tu gimnasio está aceptando desafios. (*)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "closegym</strong> [liga] - anuncia en la sala que tu gimnasio no está aceptando desafios. (*)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "givemedal</strong> [usuario] - entrega una medalla como miembro de liga. (*)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "takemedal</strong> [usuario] - retira una medalla como miembro de liga. (*)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "opengymlist</strong> - muestra los líderes que tienen sus gimnasios abiertos.<br><br></details></li>";
        display += "<li><details><summary><b>Comandos Administrativos</b> <font style='font-size: 8pt'>(click para ver información)</font></summary><br><strong>&nbsp;&nbsp;Comandos de Administración para el Plugin de Ligas</strong><br><br>";
        display += "(<b>~</b>) Pueden requerir permisos de <b>Owner</b> (<b>#</b>), <b>Mod</b> (<b>@</b>) o <b>Driver</b> (<b>%</b>) de Sala.<br>";
        display += "(<b>&</b>) Pueden requerir permisos de <b>Dueño de Liga</b>.<br>";
        display += "(<b>@</b>) Pueden requerir permisos de <b>Expected User</b>.<br><br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "addleague</strong> [id-liga, nombre, dueño] - registra una liga. (~)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "deleteleague</strong> [id-liga] - elimina una liga. (~)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "editleague</strong> [id-liga, nombre, data] - edita información de una liga. (~)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "addmedal</strong> [id-medalla, nombre, ancho, altura, link de imagen] - crea una medalla. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "editmedal</strong> [id-medalla, nombre/link de imagen/ancho/altura, data] - modifica las propiedades de una medalla. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "deletemedal</strong> [id-medalla] - elimina una medalla. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "medallist</strong> -  muestra la lista de IDs de medallas registradas. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "medaldata</strong> [id-medalla] - muestra información de una medalla. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "medalinfo</strong> [miembro de liga] - muestra cuales usuarios tienen la medalla. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "setgymleader</strong> [id-liga, usuario, id-medalla] - agrega un usuario como líder de liga. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "setelite</strong> [id-liga, usuario, id-medalla] - agrega un usuario como alto mando de liga. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "setchamp</strong> [id-liga, usuario, id-medalla] - agrega un usuario como campeón de liga. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "removeleaguemember</strong> [id-liga, id-medalla] - elimina un puesto de liga. (~, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "removeallmedals</strong> [usuario] - retira todas las medallas de un usuario. (@, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "lastopen</strong> [miembro de liga] - muestra la ultima vez que el gimnasio fue abierto. (@, &)<br>";
        display += "<strong style='color: #8097ba;'>" + this.token + "forceclosegym</strong> [miembro de liga, medalla] - cierra el gimnasio de una liga. (~, &)<br><br>";
        display += "<b>NOTAS:</b><br><br>";
        display += "<li><b>id-liga</b> es la abreviatura con la que se identifica la liga a registrar o administrar.</li>";
        display += "<li><b>id-medalla</b> es la abreviatura con la que se identifica la medalla dentro de una liga.</li>";
        display += "<li><b>ancho, altura</b> es el tamaño de la imagen que tendrá la medalla, se recomienda 32x32.</li><br>";
        display += "<b>EJEMPLOS:</b><br><br>";
        display += "<li>" + this.token + "addleague PH, Pokémon Hispano, Usuario</li>";
        display += "<li>" + this.token + "deleteleague PH</li>";
        display += "<li>" + this.token + "addmedal PHDR, Monotype Dragon, 32, 32, linkdeimagen.jpg</li>";
        display += "<li>" + this.token + "deletemedal PHDR</li>";
        display += "<li>" + this.token + "medaldata PHDR</li>";
        display += "<li>" + this.token + "setgymleader PH, Usuario, PHDR</li>";
        display += "<li>" + this.token + "removeleaguemember PH, PHDR</li>";
        display += "<li>" + this.token + "forceclosegym Liga, Usuario</li>";
        display += "</details></li></ul>";
        display += '</small>';
        display += "&nbsp;&nbsp;<b>Créditos</b>";
        display += "<small>";
        display += "<ul><li><b><font color=#a631ba>AlfaStorm</font></b> – Desarrollo (código original para bot)</li>";
        display += "<li><b><font color=#b24a58>Neon</font></b> – Contribuidor (github)</li></ul>";
        display += "</small><br>";
        this.send('/sendhtmlpage ' + this.byIdent.id + ', League Help, ' + display, Text.mainRoom(App));
    },

    hispanops: 'hispanop',
    hispanop: function (App) {
        let params;
        let target = this.arg.toLowerCase().trim();
        if (!target) {
            params = ['help'];
        } else {
            params = target.split(',');
        }

        switch (Text.toId(params[0])) {
            case 'help':
                let display = '<div>';
                display += '<p><b>' + this.token + 'hispanops apply</b><i>, [pokémon 1], [pokémon 2], [pokémon 3]... [pokémon 9]</i> - Envía tu solicitud a la liga.</p>';
                display += '<p><b>' + this.token + 'hispanops pokemons</b><i>, [usuario]</i> - Visualiza la lista de pokémons de un usuario aplicando a la liga.</p>';
                display += '</div>';
                this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispanops Help, ' + display, Text.mainRoom(App));
                break;
            case 'admin':
                let display1 = '<div>';
                display1 += '<p><b>' + this.token + 'hispanops requests, view</b> - Visualiza las solicitudes para la liga.</p>';
                display1 += '<p><b>' + this.token + 'hispanops requests, accept</b><i>, [user]</i> - Acepta a un candidato en la liga.</p>';
                display1 += '<p><b>' + this.token + 'hispanops requests, reject</b><i>, [user]</i> - Rechaza a un candidato para la liga.</p>';
                display1 += '<p><b>' + this.token + 'hispanops requests, remove</b><i>, [user]</i> - Elimina a un usuario de la base de datos de la liga.</p>';
                display1 += '<p><b>' + this.token + 'hispanops lock</b><i>, [user], [pokemon]</i> - Bloquea al pokémon de un retador.</p>';
                display1 += '<p><b>' + this.token + 'hispanops unlock</b><i>, [user], [pokemon]</i> - Desbloquea al pokémon de un retador.</p>';
                display1 += '<p><b>' + this.token + 'hispanops randlock</b><i>, [user]</i> - Bloquea aleatoriamente 3 pokemons de un retador.</p>';
                display1 += '<p><b>' + this.token + 'hispanops replace</b><i>, [user], [pokémon 1], [pokémon 2]</i> - Reemplaza [pokémon 1] por [pokémon 2] en la solicitud a la liga.</p>';
                display1 += '<p><b>' + this.token + 'hispanops members</b> - Muestra la lista de todos los que tienen solicitud en la liga.</p>';
                display1 += '</div>';
                this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispanops Admin, ' + display1, Text.mainRoom(App));
                break;
            case 'apply':
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                const userid = this.byIdent.id;
                if (league.hispanops[userid] !== undefined) return this.errorReply('Ya enviaste tu solicitud o ya fuiste aceptado dentro de la liga.');
                params.shift();
                let targets = params;
                for (let u in targets) {
                    targets[u] = Text.toId(targets[u].trim());
                    if (targets[u] === '') return this.errorReply('No puedes ingresar un pokémon sin definir. Rellena el pokemon faltante.');
                    let pkmn = Pkmn.safeResolve(App, targets[u], { pokemon: 1, others: 0 });
                    if (pkmn === null) return this.errorReply(targets[u] + ' no es un Pokémon. Comprueba tu ortografía?');
                    let pokedex = App.data.getPokedex();
                    if (pokedex[targets[u]] === undefined) return this.errorReply('El Pokémon "' + targets[u] + '" esta escrito incorrectamente.');
                    if (targets.includes(pokedex[targets[u]].name)) return this.errorReply('Repetiste algún pokémon o ingresaste uno inexistente.');
                    targets[u] = pokedex[targets[u]].name;
                }

                const pokemons = targets;
                if (pokemons.length < 9) return this.errorReply('Debes ingresar 9 pokemons que usarás en el reto de la liga Hispanops. Uso: ' + this.token + 'hispanops apply, [pokemon 1], [pokemon 2]... , [pokemon 9]');
                if (pokemons.length > 9) return this.errorReply('No puedes ingresar más de 9 pokemons.');

                league.hispanops[userid] = {
                    id: userid,
                    name: this.byIdent.name,
                    pokemons: pokemons,
                    locked: [], // guarda los pokemons bloqueados para la liga
                    status: false // el usuario está o no aprobado para la liga
                };

                league.writeHispanoData();
                this.restrictReply('Acabas de enviar correctamente tu solicitud para la liga Hispanops.');
                break;
            case 'pokes':
            case 'pokemons':
                if (!this.can('show', this.room) && !this.isPM) return this.replyAccessDenied('show');
                params.shift();
                let targetUser = Text.toId(params);
                if (!targetUser || targetUser === '') targetUser = this.byIdent.id;

                if (league.hispanops[targetUser] === undefined) return this.errorReply('El usuario no está registrado para la liga.');

                const pokemons1 = league.hispanops[targetUser].pokemons;
                let url = `https://play.pokemonshowdown.com/sprites/gen5/`;
                let list = `<center><h2>Pokemons de ${league.nameColor(league.hispanops[targetUser].name, true)}</h2>`;
                const pokeList = pokemons1.map(p => p);
                const pokeIdList = pokeList.map(vp => {
                    let poke;
                    if (vp === 'Kommo-o') {
                        poke = 'kommoo';
                    } else if (vp === 'Porygon-Z') {
                        poke = 'porygonz';
                    } else if (vp === 'Urshifu-Rapid-Strike') {
                        poke = 'urshifu-rapidstrike';
                    } else {
                        if (vp.includes('-')) {
                            let $ = vp.split('-');
                            poke = Text.toId($[0]) + '-' + Text.toId($[1]);
                        } else {
                            poke = Text.toId(vp);
                        }
                    }

                    return poke;
                });
                pokeIdList.forEach(poke => {
                    let locked = league.hispanops[targetUser].locked.slice();
                    for (let u = 0; u < locked.length; u++) locked[u] = locked[u].toLowerCase();
                    if (locked.includes(poke)) {
                        list += `<div style="display: inline; text-align: center; margin: auto;"><img src="${url + poke + '.png'}" style="padding: 2px; border: 2px solid red; border-radius: 5px;" title="${poke}" width="96" height="96"></div> `;
                    } else {
                        list += `<div style="display: inline; text-align: center; margin: auto;"><img src="${url + poke + '.png'}" style="padding: 2px; border: 2px solid green; border-radius: 5px;" title="${poke}" width="96" height="96"></div> `;
                    }
                });
                list += '</center>';

                if (this.isPM) {
                    this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispanops Pokemons, ' + list, Text.mainRoom(App));
                } else {
                    this.send('/adduhtml ' + 'Hispano Pokemon, ' + list, Text.mainRoom(App));
                }
                break;
            case 'lockpoke':
            case 'lock':
                let roomData = App.bot.rooms[Text.mainRoom(App)];
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                params.shift();
                let targets1 = params;
                for (let u in targets1) targets1[u] = targets1[u].trim();
                if (targets1.length < 2) return this.errorReply('Completa todos los campos. Uso: ' + this.token + 'hispanops lock, [usuario], [pokemon]');
                if (!targets1[0] || targets1[0] === '') return this.errorReply('Especifica un usuario.');
                if (!targets1[1] || targets1[1] === '') return this.errorReply('Especifica un pokemon.');
                let pkmn1 = Pkmn.safeResolve(App, targets1[1], { pokemon: 1, others: 0 });
                if (pkmn1 === null) return this.errorReply(targets1[1] + ' no es un Pokémon. Comprueba tu ortografía?');
                let pokedex1 = App.data.getPokedex();
                if (pokedex1[targets1[1]] === undefined) return this.errorReply('El Pokémon "' + targets1[1] + '" esta escrito incorrectamente.');
                const userid1 = Text.toId(targets1[0]);
                let poken = Text.toId(targets1[1]);
                const pokemon = pokedex1[poken].name;

                if (league.hispanops[userid1] === undefined) return this.errorReply('El usuario no está registrado para la liga.');

                if (league.hispanops[userid1].locked.length === 3) return this.errorReply('No puedes bloquear más de 3 pokemons.');
                if (league.hispanops[userid1].locked.includes(pokemon)) return this.errorReply('El pokémon ya estaba bloqueado.');
                if (!league.hispanops[userid1].pokemons.includes(pokemon)) return this.errorReply('No puedes bloquear a un pokémon que no esté en tu lista.');
                league.hispanops[userid1].locked.push(pokemon);

                league.writeHispanoData();
                league.logHispanops(`${this.byIdent.name} bloqueó a ${pokemon} de la lista de pokemons disponibles para ${league.hispanops[userid1].name}`);

                let mes = 'Bloqueaste a <b>' + pokemon + '</b> de la lista de pokemons de ' + league.nameColor(league.hispanops[userid1].name, true) + '.';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + mes, Text.mainRoom(App));
                break;
            case 'randlock':
                let roomData1 = App.bot.rooms[Text.mainRoom(App)];
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                if (!this.parser.equalOrHigherGroup({ group: roomData1.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                params.shift();
                let target2 = Text.toId(params);
                if (!target2 || target2 === '') return this.errorReply('Especifica un usuario.');
                if (league.hispanops[target2] === undefined) return this.errorReply('El usuario no tiene una solicitud para la liga.');

                const targetUser2 = league.hispanops[target2];
                const pokemons2 = targetUser2.pokemons;
                let len = targetUser2.locked.length;

                if (len === 3) return this.errorReply(`'${targetUser2.name}' ya tiene 3 pokemons bloqueados.`);

                let random;
                for (let i = len; i < 3; i++) {
                    random = Math.trunc(Math.random() * pokemons2.length);
                    if (!targetUser2.locked.includes(pokemons2[random])) {
                        targetUser2.locked.push(pokemons2[random]);
                    } else {
                        i -= 1;
                    }
                }

                league.writeHispanoData();
                league.logHispanops(`${this.byIdent.name} bloqueó aleatoriamente 3 pokemons de ${targetUser2.name}`);

                let mes2 = 'Se bloquearon aleatoriamente pokemons de ' + league.nameColor(targetUser2.name, true) + '.';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + mes2, Text.mainRoom(App));
                break;
            case 'unlockpoke':
            case 'unlock':
                let roomData2 = App.bot.rooms[Text.mainRoom(App)];
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                if (!this.parser.equalOrHigherGroup({ group: roomData2.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                params.shift();
                let targets3 = params;
                for (let u in targets3) targets3[u] = targets3[u].trim();
                if (targets3.length < 2) return this.errorReply('Completa todos los campos. Uso: ' + this.token + 'hispanops unlock, [usuario], [pokemon]');
                if (!targets3[0] || targets3[0] === '') return this.errorReply('Especifica un usuario.');
                if (!targets3[1] || targets3[1] === '') return this.errorReply('Especifica un pokemon.');
                let pkmn2 = Pkmn.safeResolve(App, targets3[1], { pokemon: 1, others: 0 });
                if (pkmn2 === null) return this.errorReply(targets3[1] + ' no es un Pokémon. Comprueba tu ortografía?');
                let pokedex2 = App.data.getPokedex();
                if (pokedex2[Text.toId(targets3[1])] === undefined) return this.errorReply('El Pokémon "' + targets3[1] + '" esta escrito incorrectamente.');
                const userid3 = Text.toId(targets3[0]);
                let pokeun = Text.toId(targets3[1]);
                const pokemon3 = pokedex2[pokeun].name;

                if (league.hispanops[userid3] === undefined) return this.errorReply('El usuario no está registrado para la liga.');

                if (league.hispanops[userid3].locked.length === 0) return this.errorReply('No hay pokemons para desbloquear.');
                if (!league.hispanops[userid3].locked.includes(pokemon3)) return this.errorReply('El pokémon no estaba bloqueado.');
                let i = league.hispanops[userid3].locked.indexOf(pokemon3);
                league.hispanops[userid3].locked.splice(i, 1);

                league.writeHispanoData();

                let mes3 = 'Desbloqueaste a <b>' + pokemon3 + '</b> de la lista de pokemons de ' + league.nameColor(league.hispanops[userid3].name, true) + '.';
                this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + mes3, Text.mainRoom(App));
                break;
            case 'memberlist':
            case 'members':
            case 'trainers':
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                let display2 = '<b>Retadores de la liga</b>: ';
                for (let u in league.hispanops) {
                    display2 += `${league.nameColor(league.hispanops[u].name, true)} `;
                }

                this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
                break;
            case 'requests':
                switch (Text.toId(params[1])) {
                    case 'view':
                        let roomData3 = App.bot.rooms[Text.mainRoom(App)];
                        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                        if (!this.parser.equalOrHigherGroup({ group: roomData3.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                        if (Object.keys(league.hispanops).length < 1) return this.errorReply('No hay solicitudes pendientes.');

                        let requests = '<center><table border="1">';
                        requests += '<thead><tr><th style="padding: 2px;">User</th> <th style="padding: 2px;">Pokemons</th><th style="padding: 2px;">Response</th></tr></thead>';
                        for (let apply in league.hispanops) {
                            let req = league.hispanops[apply];
                            if (req.status) continue;
                            requests += '<tr>';
                            requests += '<td style="padding: 4px;">' + league.nameColor(req.name, true) + '</td>';
                            requests += '<td style="padding: 4px;"><button name="send" value="/msg ' + Text.parseUserIdent(App.bot.getBotNick()).id + ', ' + this.token + 'hispanops pokemons, ' + req.id + '" class="button">View list</button></td>';
                            requests += '<td style="padding: 4px;">';
                            requests += '<button name="send" value="/msg ' + Text.parseUserIdent(App.bot.getBotNick()).id + ', ' + this.token + 'hispanops requests, accept, ' + req.id + '" class="button" style="color: green; border-radius: 5px 0 0 5px;">Accept</button>';
                            requests += '<button name="send" value="/msg ' + Text.parseUserIdent(App.bot.getBotNick()).id + ', ' + this.token + 'hispanops requests, reject, ' + req.id + '" class="button" style="color: red; border-radius: 0 5px 5px 0; border-left: none;">Reject</button></td>';
                            requests += '</tr>';
                        }
                        requests += '</table></center>';

                        this.send('/sendhtmlpage ' + this.byIdent.id + ', Hispanops View, ' + requests, Text.mainRoom(App));
                        break;
                    case 'accept':
                        let roomData4 = App.bot.rooms[Text.mainRoom(App)];
                        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                        if (!this.parser.equalOrHigherGroup({ group: roomData4.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                        params.splice(0, 2);
                        let target3 = Text.toId(params);
                        if (!target3 || target3 === '') return this.errorReply('Especifica un usuario para aceptarlo.');
                        if (league.hispanops[target3] === undefined) return this.errorReply('El usuario no tiene una solicitud para la liga.');
                        if (league.hispanops[target3].locked.length === 0) return this.errorReply('El usuario no tiene pokemons bloqueados.');
                        if (league.hispanops[target3].status) return this.errorReply('El usuario ya está aceptado en la liga.');

                        league.hispanops[target3].status = true;
                        league.writeHispanoData();
                        league.logHispanops(`${this.byIdent.name} aceptó la solicitud de ${league.hispanops[target3].name}`);
                        let disp = `Aceptaste a ${league.nameColor(league.hispanops[target3].name, true)} en la liga.`;
                        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp, Text.mainRoom(App));
                        let disp1 = `<strong>~ Administración de Hispanops</strong><br><br>¡Felicidades! Fuiste aceptado para la liga Hispanops.`;
                        this.send('/pmuhtml ' + target3 + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp1, Text.mainRoom(App));
                        break;
                    case 'reject':
                        let roomData5 = App.bot.rooms[Text.mainRoom(App)];
                        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                        if (!this.parser.equalOrHigherGroup({ group: roomData5.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                        params.splice(0, 2);
                        let target4 = Text.toId(params);
                        if (!target4 || target4 === '') return this.errorReply('Especifica un usuario para rechazarlo.');
                        if (league.hispanops[target4] === undefined) return this.errorReply('El usuario no tiene una solicitud para la liga.');
                        if (league.hispanops[target4].status) return this.errorReply('No puedes rechazar a un usuario que ya está aceptado en la liga.');

                        league.logHispanops(`${this.byIdent.name} rechazó la solicitud de ${league.hispanops[target4].name}`);
                        let disp2 = `Rechazaste la inscripción de ${league.nameColor(league.hispanops[target4].name, true)} para la liga.`;
                        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp2, Text.mainRoom(App));
                        delete league.hispanops[target4];
                        league.writeHispanoData();
                        let disp3 = `<strong>~ Administración de Hispanops</strong><br><br>Fuiste rechazado para la liga Hispanops. Contacta con su owner para obtener más información.`;
                        this.send('/pmuhtml ' + target4 + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp3, Text.mainRoom(App));
                        break;
                    case 'delete':
                    case 'remove':
                        let roomData6 = App.bot.rooms[Text.mainRoom(App)];
                        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                        if (!this.parser.equalOrHigherGroup({ group: roomData6.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                        params.splice(0, 2);
                        let target5 = Text.toId(params);
                        if (!target5 || target5 === '') return this.errorReply('Especifica un usuario.');
                        if (league.hispanops[target5] === undefined) return this.errorReply('El usuario no tiene una solicitud para la liga.');
                        league.logHispanops(`${this.byIdent.name} eliminó a ${league.hispanops[target5].name} de la base de datos de la liga`);
                        let disp4 = `Eliminaste de la base de datos al retador ${league.nameColor(league.hispanops[target5].name, true)}.`;
                        this.send('/pmuhtml ' + this.byIdent.name + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + disp4, Text.mainRoom(App));
                        delete league.hispanops[target5];
                        league.writeHispanoData();
                        break;
                    default:
                        this.restrictReply('No se reconoce el comando. Verifica que este bien escrito. Usa: ' + this.token + 'hispanops admin');
                }
                break;
            case 'replace':
                let roomData5 = App.bot.rooms[Text.mainRoom(App)];
                if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de ' + Text.parseUserIdent(App.bot.getBotNick()).name + '.');
                if (!this.parser.equalOrHigherGroup({ group: roomData5.users[this.byIdent.id] }, 'mod')) return this.errorReply('Acceso denegado.');
                let pokedex4 = App.data.getPokedex();
                params.shift();
                if (params.length === 0) return this.errorReply('Uso: ' + this.token + 'hispanops replace, [user], [pokemon 1], [pokemon 2]');
                let targets4 = params;
                const userid4 = Text.toId(targets4[0]);
                if (league.hispanops[userid4] === undefined) return this.errorReply('El usuario no tiene solicitud para la liga.');
                targets4[1] = Text.toId(targets4[1].trim());
                targets4[2] = Text.toId(targets4[2].trim());
                if (pokedex4[targets4[1]] === undefined) return this.errorReply('El Pokémon "' + targets4[1] + '" esta escrito incorrectamente.');
                if (pokedex4[targets4[2]] === undefined) return this.errorReply('El Pokémon "' + targets4[0] + '" esta escrito incorrectamente.');
                if (targets4[1] === '' || targets4[2] === '') return this.errorReply('No puedes ingresar un pokémon sin definir. Rellena el pokemon faltante.');
                let pkmn = Pkmn.safeResolve(App, targets4[2], { pokemon: 1, others: 0 });
                if (pkmn === null) return this.errorReply(targets4[2] + ' no es un Pokémon. Comprueba tu ortografía?');
                let mons = league.hispanops[userid4].pokemons;
                let num = mons.indexOf(targets4[1].replace(/^\w/, c => c.toUpperCase()));
                if (mons.includes(pokedex4[targets4[2]].name)) return this.errorReply('Repetiste algún pokémon o ingresaste uno inexistente.');
                mons[num] = pokedex4[targets4[2]].name;
                league.writeHispanoData();
                let userT = App.userdata.getLastSeen(userid4);
                if (userT) {
                    userT = userT.name;
                } else {
                    userT = userid4;
                }
                this.restrictReply('Has reemplazado el pokemon "' + pokedex4[targets4[1]].name + '" por "' + pokedex4[targets4[2]].name + '" en la solicitud de ' + userT + '.');
                break;
            default:
                this.restrictReply('No se reconoce el comando. Verifica que este bien escrito. Usa: ' + this.token + 'hispanops admin o ' + this.token + 'hispanops help');
        }
    },
};
