/**
 * Commands File: League System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Text = Tools('text');

const league = require('./league.js');

let openGym = Object.create(null);
const mainroom = 'hispano';

module.exports = {
    medallist: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let disp = "Medallas (ID): " + league.getAllMedals();
            this.send("/pminfobox " + this.byIdent.name + "," + disp, this.room);
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medaldata: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.toLowerCase().trim();
            if (!target) return this.reply("No has especificado ninguna medalla.");
            target = target.trim();
            let medalData = league.getMedalData(target);
            if (!medalData) return this.reply("La medalla especificada no existe.");
            let disp = '<b>' + Text.escapeHTML(medalData.name) + ':</b><br /><img src="' + encodeURI(medalData.image) + '" title="' + Text.escapeHTML(medalData.name) + '" width="' + Text.escapeHTML(medalData.width) + '" height="' + Text.escapeHTML(medalData.height) + '" />&nbsp;';
            this.send("/pminfobox " + this.byIdent.name + "," + disp, this.room);
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    newmedal: 'addmedal',
    addmedal: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply("No has especificado ninguna medalla.");
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 5) return this.reply("Usage: " + this.token + "addmedal [id], [name], [width], [height], [image]");
            if (league.newMedal(params[0], params[1], params[4], params[2], params[3])) return this.reply("Medalla: " + Text.toId(params[0]) + " creada con exito.");
            this.reply("La medalla especificada ya existía.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    deletemedal: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.toLowerCase().trim();
            if (!target) return this.reply("No has especificado ninguna medalla.");
            target = target.trim();
            if (league.deleteMedal(target)) return this.reply("Medalla: " + Text.toId(target) + " eliminada con exito.");
            this.reply("La medalla especificada no existe.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medaledit: 'editmedal',
    editmedal: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply("No has especificado ninguna medalla.");
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.reply("Usage: " + this.token + "editmedal [id], [name/image/width/height], [data]");
            let opc = Text.toId(params[1]).substr(0, 1);
            if (league.editMedal(params[0], opc, params[2])) return this.pmReply("Usa " + this.token + "medaldata " + params[0] + " para ver los cambios.");
            this.reply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    medals: 'medallas',
    vermedallas: 'medallas',
    medallas: function (App) {
        if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let autoData = null;
        let targetUser = Text.toId(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (target) targetUser = Text.toId(target);
        let userT = App.userdata.getLastSeen(targetUser);
        if (userT) {
            userT = userT.name;
        } else {
            userT = targetUser;
        }
        let html = '<div style="background:url(https://encrypted-tbn0.gstatic.com/images?q=tbn%3AANd9GcTwN35FuoR6bKIiunNaLbSF85PXpTAWaTmpwSay_nS6wCgywepc&usqp=CAU); background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><center><font size="4" color="black"><b>Medallas de ' + userT + '</b></font></center>';
        html += league.getMedalRaw(userT);
        html += '</div>';
        this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + html, this.room);
    },

    medallaspm: 'medallasmp',
    medallasmp: function (App) {
        let autoData = null;
        let targetUser = Text.toId(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (target) targetUser = Text.toId(target);
        let userT = App.userdata.getLastSeen(targetUser);
        if (userT) {
            userT = userT.name;
        } else {
            userT = targetUser;
        }
        let html = '<div style="background:url(https://encrypted-tbn0.gstatic.com/images?q=tbn%3AANd9GcTwN35FuoR6bKIiunNaLbSF85PXpTAWaTmpwSay_nS6wCgywepc&usqp=CAU); background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><center><font size="3" color="black"><b>Medallas de ' + userT + '</b></font></center><br>';
        html += league.getMedalRawPM(userT);
        html += '</div>';
        if (this.isPM) {
            this.send("/pminfobox " + this.byIdent.name + "," + html, mainroom);
        } else {
            this.send("/pminfobox " + this.byIdent.name + "," + html, this.room);
        }
    },

    leaguemedal: 'medallaliga',
    medallaliga: function (App) {
        if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let autoData = null;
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
        if (!medalId) return this.reply(userT + " no es miembro de ninguna liga del servidor.");
        let medalData = league.getMedalData(medalId);
        if (!medalData) return this.reply("La medalla especificada no existe.");
        let disp = userT + ' puede hacer entrega de <b>' + Text.escapeHTML(medalData.name) + ':</b><br /><br /><img src="' + encodeURI(medalData.image) + '" title="' + Text.escapeHTML(medalData.name) + '" width="' + Text.escapeHTML(medalData.width) + '" height="' + Text.escapeHTML(medalData.height) + '" />&nbsp;';
        this.send("/addhtmlbox " + disp, this.room);
    },

    qmedals: function (App) {
        //low level commmand
        if (!this.isExcepted()) return;
        this.send('/pmuhtml ' + this.byIdent.name + ', ' + Text.parseUserIdent(App.bot.getBotNick()).id + ', ' + JSON.stringify({
            medals: league.getMedalQuery(this.byIdent.name),
        }));
        return null;
    },

    league: 'liga',
    lideres: 'liga',
    liga: function (App) {
        if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let target = this.arg.toLowerCase().trim();
        let leagueId = league.findLeague(target, this.room);
        if (!leagueId) return this.reply("La liga especificada no está registrada en el servidor.");
        let disp = league.getLeagueTable(leagueId);
        this.send("/adduhtml " + Text.parseUserIdent(App.bot.getBotNick()).id + "," + disp, this.room);
    },

    leaguelist: function (App) {
        if (!this.can('league', this.room)) return this.replyAccessDenied('league');
        let disp = "Ligas (ID): " + league.getAllLeagues();
        this.send("/pminfobox " + this.byIdent.name + "," + disp, this.room);
    },

    newleague: 'addleague',
    addleague: function (App) {
        if (!this.can('league', this.room)) return this.replyAccessDenied('league');
        let target = this.arg.trim();
        if (!target) return this.reply("No has especificado ninguna liga.");
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        if (!params || params.length < 3) return this.reply("Usage: " + this.token + "addleague [id], [name], [owner]");
        if (league.newLeague(params[0], params[1], params[2], params[3])) return this.reply("Liga: " + Text.toId(params[0]) + " creada con exito.");
        this.reply("La liga especificada ya existía.");
    },

    deleteleague: function (App) {
        if (!this.can('league', this.room)) return this.replyAccessDenied('league');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.reply("No has especificado ninguna liga.");
        target = target.trim();
        if (league.deleteLeague(target)) return this.reply("Liga: " + Text.toId(target) + " eliminada con exito.");
        this.reply("La liga especificada no existe.");
    },

    eleague: 'editleague',
    editleague: function (App) {
        if (!this.can('league', this.room)) return this.replyAccessDenied('league');
        let target = this.arg.trim();
        if (!target) return this.reply("No has especificado ninguna liga.");
        let params = target.split(',');
        for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
        if (!params || params.length < 3) return this.reply("Usage: " + this.token + "editleague [id], [name], [data]");
        let opc = Text.toId(params[1]).substr(0, 1);
        if (league.editLeague(params[0], opc, params[2])) return this.send(this.token + "liga " + params[0], this.room);
        this.reply("Alguno de los datos no es correcto.");
    },

    setgymleader: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply('Usage: ' + this.token + 'setgymleader [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.reply("Usage: " + this.token + "setgymleader [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.reply('Warning: ' + Text.toId(params[1]) + ' is offline.');
            if (league.addLeader(params[0], params[1], 'g', params[2])) return this.reply('Usuario ' + Text.toId(params[1]) + ' asignado en el puesto correspondiente.');
            this.reply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    setelite: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply('Usage: ' + this.token + 'setelite [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.reply("Usage: " + this.token + "setelite [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.reply('Warning: ' + Text.toId(params[1]) + ' is offline.');
            if (league.addLeader(params[0], params[1], 'e', params[2])) return this.reply('Usuario ' + Text.toId(params[1]) + ' asignado en el puesto correspondiente.');
            this.reply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    setcampeon: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply('Usage: ' + this.token + 'setcampeon [id-league], [user], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 3) return this.reply("Usage: " + this.token + "setcampeon [id-league], [user], [id-medal]");
            let userstat = App.userdata.getLastSeen(params[1]);
            if (!userstat || userstat === null) this.reply('Warning: ' + Text.toId(params[1]) + ' is offline.');
            if (league.addLeader(params[0], params[1], 'c', params[2])) return this.reply('Usuario ' + Text.toId(params[1]) + ' asignado en el puesto correspondiente.');
            this.reply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    removegymleader: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply('Usage: ' + this.token + 'removegymleader [id-league], [id-medal]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 2) return this.reply("Usage: " + this.token + "removegymleader [id-league], [id-medal]");
            if (league.removeLeader(params[0], params[1])) return this.reply('Puesto de la liga especificada borrado con exito.');
            this.reply("Alguno de los datos no es correcto.");
        } else {
            return this.errorReply("No tienes acceso a este comando.");
        }
    },

    givemedal: 'darmedalla',
    concedemedal: 'darmedalla',
    darmedalla: function (App) {
        let target = this.arg.trim();
        if (!target) return this.reply('Usage: ' + this.token + 'darmedalla [user], (id)');
        let params = target.split(',');
        if (params.length === 1) {
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.reply('El usuario ' + Text.toId(target) + ' no existe o no está disponible.');
            let leagueid = league.findLeagueFromLeader(this.byIdent.name);
            let medalId = league.findMedal(this.byIdent.name, leagueid);
            if (!medalId) return this.reply('No estas registrado como miembro de la liga.');
            let medalData = league.getMedalData(medalId);
            if (!league.giveMedal(medalId, params[0])) return this.reply('El usuario ya poseía la medalla que intentas entregar.');
            this.sendPM(params[0], this.byIdent.name + " te ha entregado la siguiente medalla: " + medalData.name + ". Recuerda que puedes ver tus medallas con el comando " + this.token + "medallaspm");
            let disp = this.byIdent.name + " ha entregado su medalla (" + medalData.name + ") a " + Text.toId(target) + '.';
            this.send("/modnote " + disp, this.room);
            return;
        } else if (params.length > 1) {
            if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.can('league', this.room)) return this.replyAccessDenied('league');
            let userT = App.userdata.getLastSeen(params[0]);
            if (!userT || userT === null) return this.reply('El usuario ' + Text.toId(params[0]) + ' no existe o no está disponible.');
            if (!league.giveMedal(params[1], params[0])) return this.reply('El usuario ya poseía dicha medalla o el Id es incorrecto.');
            return this.reply('Medalla (' + league.getMedalData(params[1]).name + ') entregada a ' + Text.toId(params[0]) + '.');
        }
        return this.reply('Usage: ' + this.token + 'darmedalla [user], (id)');
    },

    removemedal: 'quitarmedalla',
    quitarmedalla: function (App) {
        let target = this.arg.trim();
        if (!target) return this.reply('Usage: ' + this.token + 'quitarmedalla [user], (id)');
        let params = target.split(',');
        if (params.length === 1) {
            let leagueid = league.findLeagueFromLeader(this.byIdent.name);
            let medalId = league.findMedal(this.byIdent.name, leagueid);
            if (!medalId) return this.reply('No estas registrado como miembro de la liga.');
            if (!league.removeMedal(medalId, params[0])) return this.reply('El usuario ya poseía la medalla que intentas entregar.');
            let disp = this.byIdent.name + " ha retirado su medalla a " + Text.toId(target) + '.';
            this.send("/modnote " + disp, this.room);
            return;
        } else if (params.length > 1) {
            if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.can('league', this.room)) return this.replyAccessDenied('league');
            if (!league.removeMedal(params[1], params[0])) return this.reply('El usuario no poseía dicha medalla o el Id es incorrecto.');
            return this.reply('Medalla (' + league.getMedalData(params[1]).name + ') retirada a ' + Text.toId(params[0]) + '.');
        }
        return this.reply('Usage: ' + this.token + 'quitarmedalla [user], (id)');
    },

    removeallmedals: 'quitarmedallaall',
    quitarmedallaall: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) === null && !this.isExcepted()) return;
        let target = this.arg.trim();
        if (!target) return this.reply('Usage: ' + this.token + 'quitarmedallaall [user]');
        league.resetMedals(target);
        this.restrictReply(this.byIdent.name + " ha quitado todas las medallas de " + target + ".");
        let display = "Medallas de " + target + " removidas por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, this.room);
    },

    opengym: function (App) {
        let target = this.arg.trim();
        target = Text.toId(target);
        const userid = this.byIdent.id;
        const curLeague = league.league[target];

        if (target === '') return this.reply('Usage: ' + this.token + 'opengym [league]');
        if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');

        let leaders = [];
        for (let i in curLeague.leaders) {
            leaders.push(Text.toId(curLeague.leaders[i].user));
        }

        if (!leaders.includes(this.byIdent.id)) return this.errorReply('No tienes la autoridad para usar este comando.');
        if (openGym !== undefined && openGym[userid]) return this.errorReply('Ya anunciaste que tu gimnasio está buscando retadores.');

        const medal = league.findMedal(userid, target);
        const medalData = league.getMedalData(medal);

        let html = '<div class="broadcast-green"><center>';
        html += '<p style="font-size: 11pt;">¡El líder de gimnasio <span class="username">' + league.nameColor(this.byIdent.name, true) + '</span> de la liga <b>' + curLeague.name + '</b> está aceptando retos de entrenadores!</p>';
        html += '<img src="' + medalData.image + '" style="border: 1px solid #888; padding: 5px; border-radius: 5px;" height="' + medalData.height + '" width="' + medalData.width + '" /><br>';
        html += '<font size="2">' + medalData.name + '</font></center></div>';
        this.send('/addhtmlbox ' + html, this.room);
        openGym[userid] = true;
    },

    closegym: function (App) {
        let target = this.arg.trim();
        target = Text.toId(target);
        const userid = this.byIdent.id;
        const curLeague = league.league[target];

        if (target === '') return this.reply('Usage: ' + this.token + 'closegym [league]');
        if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');

        let leaders = [];
        for (let i in curLeague.leaders) {
            leaders.push(Text.toId(curLeague.leaders[i].user));
        }

        if (!leaders.includes(userid)) return this.errorReply('No tienes la autoridad para usar este comando.');
        if (openGym === undefined || openGym[userid] === undefined) return this.errorReply('No tienes tu gimnasio abierto ahora mismo.');

        let html = '<div class="broadcast-red"><center>';
        html += '<p style="font-size: 11pt;">El líder de gimnasio <span class="username">' + league.nameColor(this.byIdent.name, true) + '</span> de la liga <b>' + curLeague.name + '</b> ya no está aceptando desafios.</p>';
        html += '</center></div>';
        this.send('/addhtmlbox ' + html, this.room);
        delete openGym[userid];
    },

    forceclosegym: function (App) {
        if (league.findLeagueFromOwner(this.byIdent.name) !== null || this.can('league', this.room)) {
            let target = this.arg.trim();
            if (!target) return this.reply('Usage: ' + this.token + 'forceclosegym [league], [usuario]');
            let params = target.split(',');
            for (let u = 0; u < params.length; u++) params[u] = params[u].trim();
            if (!params || params.length < 2) return this.reply('Usage: ' + this.token + 'forceclosegym [league], [usuario]');
            let member = Text.toId(params[1]);
            params[0] = Text.toId(params[0]);
            let curLeague = league.league[params[0]];
            if (curLeague === undefined) return this.errorReply('La liga especificada no existe.');
            if (openGym === undefined || openGym[member] === undefined) return this.errorReply('El gimnasio especificado no esta abierto ahora mismo.');
            let user = App.userdata.getLastSeen(member);
            if (!user || user === null) return this.reply('El usuario ' + Text.toId(member) + ' no existe o no está disponible.');
            delete openGym[member];
            let html = '<div class="broadcast-red"><center>';
            html += '<p style="font-size: 11pt;">El gimnasio de <span class="username">' + league.nameColor(user.name, true) + '</span> de la liga <b>' + curLeague.name + '</b> ha sido cerrado por <span class="username">' + league.nameColor(this.byIdent.name, true) + '</span>.</p>';
            html += '</center></div>';
            this.send('/addhtmlbox ' + html, this.room);
        } else {
            return this.errorReply('No tienes acceso a este comando.');
        }
    },

    opengymlist: function (App) {
        if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let leaders = [];
        for (let i in openGym) {
            let member = App.userdata.getLastSeen(i);
            leaders.push(league.nameColor(member.name, true));
        }

        if (leaders.length === 0) return this.errorReply('No hay gimnasio abierto ahora mismo.');

        let html = '<div class="broadcast-blue"><center>';
        if (leaders.length === 1) html += '<p style="font-size: 11pt;">El líder de gimnasio: ' + leaders[0] + ' esta aceptando desafios.</p>';
        if (leaders.length === 2) html += '<p style="font-size: 11pt;">Los líderes de gimnasio: ' + leaders[0] + ' y ' + leaders[1] + ' estan aceptando desafios.</p>';
        if (leaders.length >= 3) html += '<p style="font-size: 11pt;">Los líderes de gimnasio: ' + leaders.slice(0, -1).join(", ") + ', y ' + leaders.slice(-1)[0] + ' estan aceptando desafios.</p>';
        html += '</center></div>';
        this.send('/addhtmlbox ' + html, this.room);
    },

    ayudaliga: 'leaguehelp',
    leaguehelp: function (App) {
        if (!this.can('show', this.room)) return this.replyAccessDenied('show');
        let display = "<br><center><b>Comandos para las Ligas</b></center>";
        display += "<details><p><summary><b><font color=green>Generales</font></b><br>Comandos básicos e informativos.</summary><br>";
        display += "<li><b>" + this.token + "medallas</b> <font color=green>usuario</font> - muestra las medallas con las que cuenta un usuario.</li>";
        display += "<li><b>" + this.token + "medallaspm</b> <font color=green>usuario</font> - muestra las medallas con las que cuenta un usuario por mensaje privado.</li>";
        display += "<li><b>" + this.token + "liga</b> <font color=green>nombre</font> - comando para mostrar la informacion más general de una liga.</li>";
        display += "<li><b>" + this.token + "opengym</b> <font color=green>liga</font> - anuncia en la sala que tu gym está aceptando desafios.</li>";
        display += "<li><b>" + this.token + "closegym</b> <font color=green>liga</font> - anuncia en la sala que tu gym ya no está aceptando desafios.</li>";
        display += "<li><b>" + this.token + "opengymlist</b> - anuncia en la sala los lideres que estan aceptando desafios.</li>";
        display += "<li><b>" + this.token + "darmedalla</b> <font color=green>usuario</font> - entrega una medalla como miembro de una liga.</li>";
        display += "<li><b>" + this.token + "quitarmedalla</b> <font color=green>usuario</font> - retira una medalla como miembro de una liga.</li><br></details><br>";
        display += "<details><p><summary><b><font color=green>Administración</font></b><br>Comandos para el staff de la sala y los dueños de las ligas.</summary><br>";
        display += "<li><b>" + this.token + "addleague</b> <font color=green>id-liga, nombre, dueño</font> - comando para registrar una liga. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "deleteleague</b> <font color=green>id-liga</font> - comando para eliminar una liga. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "editleague</b> <font color=green>id-liga, name, data</font> - edita la informacion de la liga. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "leaguelist</b> - muestra la lista de Ids de la base de datos de ligas. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "forceclosegym</b> <font color=green>liga, usuario</font> - cierra el gym de un miembro de la liga. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "darmedalla</b> <font color=green>usuario, id-medalla</font> - entrega una medalla. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "quitarmedalla</b> <font color=green>usuario, id-medalla</font> - retira una medalla. (<b>#</b>, <b>@</b>, <b>%</b>)</li>";
        display += "<li><b>" + this.token + "quitarmedallaall</b> <font color=green>usuario</font> - retira todas las medallas de un usuario. (<b>Expected</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "medallist</b> - muestra la lista de Ids de la base de datos de medallas. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "medaldata</b> <font color=green>id-medalla</font> - muestra una de las medallas por su ID. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "addmedal</b> <font color=green>id-medalla, nombre, width, height, imagen</font> - agrega una medalla al bot. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "deletemedal</b> <font color=green>id-medalla</font> - elimina una medalla. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "editmedal</b> <font color=green>id-medalla, name/image/width/height, data</font> - modifica las propiedades de una medalla. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "setgymleader</b> <font color=green>id-liga, usuario, id-medalla</font> - establece un usuario como miembro de la liga. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "setelite</b> <font color=green>id-liga, usuario, id-medalla</font> - establece un usuario como elite de la liga. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "setcampeon</b> <font color=green>id-liga, usuario, id-medalla</font> - establece un usuario como campeon de la liga. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li>";
        display += "<li><b>" + this.token + "removegymleader</b> <font color=green>id-liga, id-medalla</font> - elimina un puesto de una liga. (<b>#</b>, <b>@</b>, <b>%</b>, <b>Dueño</b>)</li><br></details><br>";
        this.send('/addhtmlbox ' + display, this.room);
    },
};
