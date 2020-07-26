/**
 * Commands File: Clans System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const Hastebin = Tools('hastebin');

const clanes = require('./clan.js');
const wars = require('../wars/war.js');

const Db = require('origindb')('config/db');
const COOLDOWN = 10 * 60 * 1000;

module.exports = {
    //clans page command
    clans: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let clansTableTitle = "Liga de Clanes de Pokémon Hispano";
        let target = this.arg.toLowerCase().trim();
        //if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        if (Text.toId(target) === 'rank' || Text.toId(target) === 'points' || Text.toId(target) === 'prestigio' || Text.toId(target) === 'puntuacion') {
            target = "rank";
            clansTableTitle = "Ranking de Clanes por Prestigio";
        }
        if (Text.toId(target) === 'miembros' || Text.toId(target) === 'members') {
            target = "members";
            clansTableTitle = "Ranking de Clanes por Miembros";
        }
        let clansTable = '<br><center><strong>' + clansTableTitle + '</strong></center><br><table class="clanstable" style=" border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="2" cellpadding="1" target="_blank"><tr style="background-color: rgba(238, 58, 58, .95) ; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong><font style="font-size: 9pt">Clan</font></strong></center></td><td><center><strong><font style="font-size: 9pt">Nombre</font></strong></center></td><td><center><strong><font style="font-size: 9pt">Miembros</font></strong></center></td><td><center><strong><font style="font-size: 9pt">Guerras</font></strong></center></td><td><center><strong><font style="font-size: 9pt">Prestigio</font></strong></center></td></tr>';
        let clansList = clanes.getClansList(Text.toId(target));
        let auxRating = {};
        let nMembers = 0;
        let membersClan = {};
        for (let m in clansList) {
            auxRating = clanes.getElementalData(m);
            membersClan = clanes.getMembers(m);
            if (!membersClan) {
                nMembers = 0;
            } else {
                nMembers = membersClan.length;
            }
            clansTable += '<tr style="background-color: rgba(242,247,250,.98)"><td><center><font style="font-size: 9pt"><b><font color=red>' + Text.escapeHTML(clanes.getClanName(m)) + '</font></b></font></center></td><td><center><font color=black><font style="font-size: 9pt">' + Text.escapeHTML(auxRating.compname) + '</font></font></center></td><td><center><font color=black><font style="font-size: 9pt">' + nMembers + '</font></font></center></td><td><font style="font-size: 9pt"><center><font color=black>' + (auxRating.wins + auxRating.losses + auxRating.draws) + '</font></center></font></td><td><center><font color=green><b><font style="font-size: 9pt">' + auxRating.rating + '</font></b></font></center></td></tr>';
        }
        clansTable += '</table><br><br>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Clans Ranking, ' + clansTable, Text.mainRoom(App));
    },

    //clans chat command
    clansranking: function (App) {
        let timer = Db('cooldown').get(this.byIdent.id, {});
        if (Date.now() - timer.clansranking < COOLDOWN) return this.errorReply("Solo puedes usar este comando cada 10 minutos.");
        let clansTableTitle = "Liga de Clanes de Pokémon Hispano";
        let target = this.arg.toLowerCase().trim();
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        if (Text.toId(target) === 'rank' || Text.toId(target) === 'points' || Text.toId(target) === 'prestigio' || Text.toId(target) === 'puntuacion') {
            target = "rank";
            clansTableTitle = "Ranking de Clanes por Prestigio";
        }
        if (Text.toId(target) === 'miembros' || Text.toId(target) === 'members') {
            target = "members";
            clansTableTitle = "Ranking de Clanes por Miembros";
        }
        let clansTable = '<details><summary><b>' + clansTableTitle + '</b> <font style="font-size: 8pt">(Click para ver ranking)</font></summary><table class="clanstable" style=" border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="3" cellpadding="2" target="_blank"><tr style="background-color: rgba(238, 58, 58, .95) ; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong>Clan</strong></center></td><td><center><strong>Nombre</strong></center></td><td><center><strong>Miembros</strong></center></td><td><center><strong>Guerras</strong></center></td><td><center><strong>Prestigio</strong></center></td></tr>';
        let clansList = clanes.getClansList(Text.toId(target));
        let auxRating = {};
        let nMembers = 0;
        let membersClan = {};
        for (let m in clansList) {
            auxRating = clanes.getElementalData(m);
            membersClan = clanes.getMembers(m);
            if (!membersClan) {
                nMembers = 0;
            } else {
                nMembers = membersClan.length;
            }
            clansTable += '<tr style="background-color: rgba(242,247,250,.98)"><td><center><b><font color=red>' + Text.escapeHTML(clanes.getClanName(m)) + '</font></b></center></td><td><center><font color=black>' + Text.escapeHTML(auxRating.compname) + '</font></center></td><td><center><font color=black>' + nMembers + '</font></center></td><td><center><font color=black>' + (auxRating.wins + auxRating.losses + auxRating.draws) + '</font></center></td><td><center><font color=green><b>' + auxRating.rating + '</b></font></center></td></tr>';
        }
        clansTable += '<br></table><br></details>';
        this.send('/addhtmlbox ' + clansTable, this.room);
        timer.clansranking = Date.now();
        Db('cooldown').set(this.byIdent.id, timer);
    },

    //clan page command
    clan: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let autoClan = null;
        let memberClanProfile = null;
        let clanMember = "";
        let target = this.arg.toLowerCase().trim();
        if (!target) autoClan = true;
        //if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let clan = clanes.getProfile(target);
        if (!clan || clan === null) {
            clanMember = target;
            target = clanes.findClanFromMember(target);
            memberClanProfile = true;
            if (target) {
                clan = clanes.getProfile(target);
            }
        }
        if (!clan && autoClan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getProfile(target);
            }
            memberClanProfile = true;
            clanMember = this.byIdent.name;
        }
        if (!clan) {
            this.pmReply("El clan especificado no existe o no está disponible.");
            return;
        }
        let clanTitle = "";
        if (memberClanProfile) {
            let authValue = clanes.authMember(target, clanMember);
            if (authValue === 3) {
                clanTitle = clanMember + " - Líder de " + clan.compname;
            } else if (authValue === 2) {
                clanTitle = clanMember + " - Sub-Líder de " + clan.compname;
            } else if (authValue === 1) {
                clanTitle = clanMember + " - Oficial de " + clan.compname;
            } else {
                clanTitle = clanMember + " - Miembro de " + clan.compname;
            }
        } else {
            clanTitle = clan.compname;
        }
        let medalsClan = '';
        if (clan.medals) {
            for (let u in clan.medals) {
                medalsClan += '<img id="' + u + '" src="' + encodeURI(clan.medals[u].logo) + '" width="16" title="' + Text.escapeHTML(clan.medals[u].desc) + '" />&nbsp;&nbsp;';
            }
        }
        let numMembers = Object.keys(clanes.getMembers(target)).length;
        let display = '<br><center><strong>Ficha de ' + Text.escapeHTML(clanTitle) + '</strong></center><div class="fichaclan"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #A30000   ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(238, 58, 58, .95)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Logo</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">' + clan.compname + '</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Información</th></tr><tr style="border: 1px solid #aaa ; text-align: center ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center ; padding: 0px ; width: 100px ; background-color: rgba(242,247,250,.98)"><br><img src="' + encodeURI(clan.logo) + '" width="80" height="80" style="border-radius: 10px"><br><br></td><br><td style="border: 1px solid #aaa ; text-align: left ; padding: 7px 8px 8px 6px ; color: black ; background-color: rgba(242,247,250,.98)"><font style="font-size: 9pt"><b>Puntuación:</b><ul><li><b><font color=green> ' + clan.rating + '</font></b> Pr.</li></ul><b>Récord:</b><ul><li>Victorias:<b><font color=green> ' + clan.wins + '</font></b></li><li>Empates:<b> <font color=darkblue>' + clan.draws + '</font></b></li><li>Derrotas:<font color=red><b> ' + clan.losses + '</b></font></li><li>Medallas: <b>' + Text.escapeHTML(clanes.getMedalNumber(target)) + '</b></li></ul><center>' + clanes.getAllMedals(target) + '</center></font></td><td style="border: 1px solid #aaa ; text-align: center ; padding: 4px ; width: 100px ; background-color: rgba(242,247,250,.98)"><font style="font-size: 9pt"><font color=black><i class="fa fa-users fa-lg" title="Autoridades y Miembros" color=" black"></i><br><br><b>' + numMembers + '</b> Miembros<br><br><hr><br><i class="fa fa-shield fa-lg" title="Medallas y Trofeos" color=" black"></i><br><br><b>' + (clan.wins + clan.losses + clan.draws) + '</b> Guerras</font></font></td></tr><td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #A30000   ; background-color: rgba(238, 58, 58, .95) ; text-align: center ; padding: 4px ; text-align: left; color: #fff" colspan="3"><center><i><b>"' + Text.escapeHTML(clan.lema) + '"</b></i></center></td></tbody></table><br></div>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', ' + clan.compname + ' Clan, ' + display, Text.mainRoom(App));
    },

    //clan chat command
    claninfo: function (App) {
        let timer = Db('cooldown').get(this.byIdent.id, {});
        if (Date.now() - timer.claninfo < COOLDOWN) return this.errorReply("Solo puedes usar este comando cada 10 minutos.");
        let autoClan = null;
        let memberClanProfile = null;
        let clanMember = "";
        let target = this.arg.toLowerCase().trim();
        if (!target) autoClan = true;
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let clan = clanes.getProfile(target);
        if (!clan || clan === null) {
            clanMember = target;
            target = clanes.findClanFromMember(target);
            memberClanProfile = true;
            if (target) {
                clan = clanes.getProfile(target);
            }
        }
        if (!clan && autoClan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getProfile(target);
            }
            memberClanProfile = true;
            clanMember = this.byIdent.name;
        }
        if (!clan) {
            this.reply("El clan especificado no existe o no está disponible.");
            return;
        }
        let clanTitle = "";
        if (memberClanProfile) {
            let authValue = clanes.authMember(target, clanMember);
            if (authValue === 3) {
                clanTitle = clanMember + " - Líder de " + clan.compname;
            } else if (authValue === 2) {
                clanTitle = clanMember + " - Sub-Líder de " + clan.compname;
            } else if (authValue === 1) {
                clanTitle = clanMember + " - Oficial de " + clan.compname;
            } else {
                clanTitle = clanMember + " - Miembro de " + clan.compname;
            }
        } else {
            clanTitle = clan.compname;
        }
        let medalsClan = '';
        if (clan.medals) {
            for (let u in clan.medals) {
                medalsClan += '<img id="' + u + '" src="' + encodeURI(clan.medals[u].logo) + '" width="16" title="' + Text.escapeHTML(clan.medals[u].desc) + '" />&nbsp;&nbsp;';
            }
        }
        let numMembers = Object.keys(clanes.getMembers(target)).length;
        let display = '<details><summary><b>Ficha de ' + Text.escapeHTML(clanTitle) + '</b> <font style="font-size: 8pt">(Click para ver ficha)</font></summary><div class="fichaclan"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #A30000   ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(238, 58, 58, .95)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Logo</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">' + clan.compname + '</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Información</th></tr><tr style="border: 1px solid #aaa ; text-align: center ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center ; padding: 0px ; width: 100px ; background-color: rgba(242,247,250,.98)"><br><img src="' + encodeURI(clan.logo) + '" width="80" height="80" style="border-radius: 10px"><br><br></td><br><td style="border: 1px solid #aaa ; text-align: left ; padding: 7px 8px 8px 6px ; color: black ; background-color: rgba(242,247,250,.98)"><b>Puntuación:</b><ul><li><b><font color=green> ' + clan.rating + '</font></b> Pr.</li></ul><b>Récord:</b><ul><li>Victorias:<b><font color=green> ' + clan.wins + '</font></b></li><li>Empates:<b> <font color=darkblue>' + clan.draws + '</font></b></li><li>Derrotas:<font color=red><b> ' + clan.losses + '</b></font></li><li>Medallas: <b>' + Text.escapeHTML(clanes.getMedalNumber(target)) + '</b></li></ul><center>' + clanes.getAllMedals(target) + '</center></td><td style="border: 1px solid #aaa ; text-align: center ; padding: 4px ; width: 100px ; background-color: rgba(242,247,250,.98)"><font color=black><i class="fa fa-users fa-lg" title="Autoridades y Miembros" color=" black"></i><br><br><b>' + numMembers + '</b> Miembros<br><br><hr><br><i class="fa fa-shield fa-lg" title="Medallas y Trofeos" color=" black"></i><br><br><b>' + (clan.wins + clan.losses + clan.draws) + '</b> Guerras</font></td></tr><td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #A30000   ; background-color: rgba(238, 58, 58, .95) ; text-align: center ; padding: 4px ; text-align: left; color: #fff" colspan="3"><center><i><b>"' + Text.escapeHTML(clan.lema) + '"</b></i></center></td></tbody></table><br></div></details>';
        this.send('/addhtmlbox ' + display, this.room);
        timer.claninfo = Date.now();
        Db('cooldown').set(this.byIdent.id, timer);
    },

    clanmembers: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        let clan = clanes.getRating(target);
        if (!clan) {
            target = clanes.findClanFromMember(target);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan) {
            this.pmReply("El clan especificado no existe o no está disponible.");
            return;
        }
        //html codes for clan ranks
        let leaderClanSource = clanes.getAuthMembers(target, 3);
        if (leaderClanSource !== "") {
            leaderClanSource = "<center><b>Líderes</b><br><small>" + leaderClanSource + "</small></center><br>";
        }
        let subLeaderClanSource = clanes.getAuthMembers(target, 2);
        if (subLeaderClanSource !== "") {
            subLeaderClanSource = "<center><b>Sub-Líderes</b><br><small>" + subLeaderClanSource + "</small></center><br>";
        }
        let oficialClanSource = clanes.getAuthMembers(target, 1);
        if (oficialClanSource !== "") {
            oficialClanSource = "<center><b>Oficiales</b><br><small>" + oficialClanSource + "</small></center><br>";
        }
        let memberClanSource = clanes.getAuthMembers(target, 0);
        if (memberClanSource !== "") {
            memberClanSource = "<center><b>Miembros</b><br><small>" + memberClanSource + "</small></center>";
        }

        let display = "<br><center><b>Autoridades y Miembros de " + Text.escapeHTML(clanes.getClanName(target)) + "</b></center><br>" + leaderClanSource + subLeaderClanSource + oficialClanSource + memberClanSource + '<br>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Miembros ' + Text.escapeHTML(clanes.getClanName(target)) + ', ' + display, Text.mainRoom(App));
    },

    claninvite: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let permisionClan = null;
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let permisionValue = clanes.authMember(clanUserid, iduserwrit);
            if (permisionValue > 0) permisionClan = true;
        }
        if (!permisionClan) return this.restrictReply(this.token + "claninvite - Acceso denegado");
        let params = this.arg.split(',');
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (userData === null) return this.restrictReply("El usuario " + params[0] + " no existe o no está disponible.");
        if (!clanes.addInvite(clanUser, params[0])) {
            this.restrictReply("No se pudo invitar al usuario. Es posible que haya sido invitado anteriormente, no se encuentre disponible o se encuentre en otro clan.");
        } else {
            clanUser = clanes.findClanFromMember(this.byIdent.name);
            clanes.writeClanData();
            App.logCommandAction(this);
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha invitado a unirte al clan <b>" + clanUser + "</b>. Si deseas unirte a él, usa el siguiente comando: <code><b>" + this.token + "clanaccept " + clanUser + "</b></code>";
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido invitado a unirse al clan.";
            this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, Text.mainRoom(App));
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
        }
    },

    clanaccept: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            return this.restrictReply("Ya perteneces a un clan. No te puedes unirte a otro.");
        }
        let params = this.arg.split(',');
        if (!params) return this.restrictReply("Uso: " + this.token + "clanaccept clan");
        let clanpropio = clanes.getClanName(params[0]);
        if (!clanpropio) return this.restrictReply("El clan no existe o no está disponible.");

        if (!clanes.aceptInvite(params[0], this.byIdent.name)) {
            this.restrictReply("El clan no existe o no has sido invitado a este.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display = "<small>~ <b>Clan <b>" + clanpropio + "</b></b></small><br><br>Invitación aceptada! Ahora eres miembro de <b>" + clanpropio + "</b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
        }
    },

    clanleave: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        if (!clanUser) {
            return this.restrictReply("No perteneces a ningún clan.");
        }
        let currentWar = wars.findClan(clanUser);
        if (currentWar) {
            let currentWarParticipants = wars.getTourData(currentWar);
            if (currentWarParticipants.teamAMembers[Text.toId(this.byIdent.name)] || currentWarParticipants.teamBMembers[Text.toId(this.byIdent.name)]) return this.pmReply("No puedes salir del clan si estabas participando en una war.");
        }
        if (!clanes.removeMember(clanUser, this.byIdent.name)) {
            this.restrictReply("Error al intentar salir del clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display = "<small>~ <b>Clan <b>" + clanUser + "</b></b></small><br><br>Has abandonado el clan <b>" + clanUser + "</b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
        }
    },

    clankick: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Uso: " + this.token + "clankick member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if (perminsionValue >= 2 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
        let currentWar = wars.findClan(clanTarget);
        if (currentWar) {
            let currentWarParticipants = wars.getTourData(currentWar);
            if (currentWarParticipants.teamAMembers[Text.toId(params[0])] || currentWarParticipants.teamBMembers[Text.toId(params[0])]) return this.pmReply("No puedes expulsar del clan si el miembro estaba participando en una guerra.");
        }
        let userk = params[0].toLowerCase().trim();
        if (!clanTarget) {
            return this.restrictReply("El usuario no existe o no pertenece a ningún clan.");
        } else {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((clanes.authMember(clanId, userId) > 2 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod'))) return null;
        }
        if (!clanes.removeMember(clanTarget, params[0])) {
            this.restrictReply("El usuario no pudo ser expulsado del clan.");
        } else {
            let userData = App.userdata.getLastSeen(userk);
            if (userData === null) {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display1 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido expulsado del clan.";
                this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, this.room);
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display2 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido expulsado del clan.";
                let display3 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha expulsado de <b>" + clanTarget + "</b>.";
                this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display3, Text.mainRoom(App));
                this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
            }
        }
    },

    claninvites: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        let clan = clanes.getRating(target);
        if (!clan) {
            target = clanes.findClanFromMember(target);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan) {
            this.restrictReply("El clan especificado no existe o no está disponible.");
            return;
        }
        let display = "<small>~ <b>Invitaciones pendientes de " + Text.escapeHTML(clanes.getClanName(target)) + "</b></small><br><br>" + Text.escapeHTML(clanes.getInvitations(target).sort().join(", "));
        this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
    },

    clanclearinvites: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let permisionClan = null;
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (!target) {
            if (clanUser) {
                let clanUserid = Text.toId(clanUser);
                let iduserwrit = Text.toId(this.byIdent.name);
                let perminsionvalue = clanes.authMember(clanUserid, iduserwrit);
                if (perminsionvalue === 3) permisionClan = true;
            }
            if (!permisionClan) return null;
        } else {
            if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
            clanUser = target;
        }
        if (!clanes.clearInvitations(clanUser)) {
            this.restrictReply("El clan no existe o no está disponible.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display = "<small>~ <b>Administración del Clan</b></small><br><br>Todos las invitaciones pendientes han sido eliminadas.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
        }
    },

    lider: 'leader',
    leader: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let target = this.arg.toLowerCase().trim();
        let targetU = Text.toId(target);
        if (!targetU || targetU === '') return this.restrictReply("Uso: " + this.token + "leader member");

        let userData = App.userdata.getLastSeen(targetU);
        if (userData === null) return this.restrictReply("El usuario " + targetU + " no existe o no está disponible.");

        let clanUser = clanes.findClanFromMember(targetU);
        let clanId = Text.toId(clanUser);
        if (!clanUser || clanUser === '' || clanUser === undefined) return this.restrictReply("El usuario no pertenece a ningún clan.");
        if (clanes.authMember(clanUser, targetU) === 3) return this.restrictReply("El usuario ya era lider de su clan.");
        clanes.clanleader(clanUser, targetU);
        clanes.writeClanData();
        App.logCommandAction(this);
        let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha ascendido a rango de <b>Líder</b> en <b>" + clanUser + "</b>.";
        let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Líder</b>.";
        this.send('/pmuhtml ' + targetU + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, Text.mainRoom(App));
        this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
    },

    sublider: 'subleader',
    subleader: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Uso: " + this.token + "subleader member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if (perminsionValue === 3 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (userData === null) return this.restrictReply("El usuario " + params[0] + " no existe o no está disponible.");
        if (clanTarget) {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((clanes.authMember(clanId, userId) > 2 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod'))) return null;
        }
        if (!clanes.addSubLeader(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era sub-lider de su clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha ascendido a rango de <b>Sub-Líder</b> en <b>" + clanUser + "</b>.";
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Sub-Líder</b>.";
            this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, Text.mainRoom(App));
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
        }
    },

    oficial: 'officer',
    officer: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Uso: " + this.token + "officer member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((perminsionValue === 2 || perminsionValue === 3) && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (userData === null) return this.restrictReply("El usuario " + params[0] + " no existe o no está disponible.");
        if (clanTarget) {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((clanes.authMember(clanId, userId) > 2 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod'))) return null;
        }
        if (!clanes.addOficial(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era oficial de su clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha ascendido a rango de <b>Oficial</b> en <b>" + clanUser + "</b>.";
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Oficial</b>.";
            this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, Text.mainRoom(App));
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
        }
    },

    deauth: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Uso: " + this.token + "deauth member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if (perminsionValue >= 2 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return;
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (!clanTarget) {
            return this.restrictReply("El usuario no existe o no pertenece a ningún clan.");
        } else {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((clanes.authMember(clanId, userId) > 2 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod'))) return null;
        }
        if (!clanes.deleteLeader(params[0])) {
            if (!clanes.deleteOficial(params[0])) {
                this.restrictReply("El usuario no poseía ninguna autoridad dentro del clan.");
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display1 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido degradado de rango.";
                this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display1, Text.mainRoom(App));
                if (userData !== null) {
                    let display2 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha degradado de rango en <b>" + clanTarget + "</b>.";
                    this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display2, Text.mainRoom(App));
                }
            }
        } else {
            let oficialDemote = clanes.deleteOficial(params[0]);
            clanes.writeClanData();
            App.logCommandAction(this);
            let display3 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido degradado de rango.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display3, Text.mainRoom(App));
            if (userData !== null) {
                let display4 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(this.byIdent.name) + "</b> te ha degradado de rango en <b>" + clanTarget + "</b>.";
                this.send('/pmuhtml ' + params[0] + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display4, Text.mainRoom(App));
            }
        }
    },

    call: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.pmReply("Uso: " + this.token + "call clan, mensaje");
        let clanMembers = clanes.getMembers(params[0]);
        let targetUser;
        for (let i = 0; i < clanMembers.length; ++i) {
            targetUser = App.userdata.getLastSeen(clanMembers[i]);
            if (targetUser !== null) {
                let ident = Text.toId(targetUser.name);
                let display = "<b>Mensaje a Miembros de " + params[0] + "</b><br><br>" + params[1] + "<br><br>—<b>" + clanes.nameColor(this.byIdent.name) + "</b> <small>Staff de Hispano</small>";
                this.send('/pmuhtml ' + ident + ',' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + display, Text.mainRoom(App));
            }
        }
        this.restrictReply("Has enviado un mensaje a todos los miembros del clan.");
        let display = this.byIdent.name + " ha enviado un mensaje a todos los miembros del clan " + params[0] + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    clancreate: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let target = this.arg.trim();
        if (target.length < 2) {
            this.pmReply("El nombre asignado para el clan es demasiado corto.");
        } else {
            if (!clanes.clancreate(target)) {
                this.pmReply("No se pudo crear el clan. Es posible que ya exista otro con el mismo nombre.");
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                this.pmReply("Clan " + target + " creado con éxito.");
                let display = "Clan " + target + " creado por " + this.byIdent.name + ".";
                this.send('/modnote ' + display, Text.mainRoom(App));
            }
        }
    },

    clandelete: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('modify');
        let target = this.arg.toLowerCase().trim();
        if (!clanes.clandelete(target)) {
            this.pmReply("No se pudo eliminar el clan. Es posible que no exista.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("Clan " + target + " eliminado con éxito.");
            let display = "Clan " + target + " eliminado por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, Text.mainRoom(App));
        }
    },

    addmember: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.pmReply("Uso: " + this.token + "addmember clan, member");

        let user = params[1].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(user);
        if (userData === null) return this.pmReply("El usuario " + params[1] + " no está conectado.");

        if (!clanes.addMember(params[0], params[1])) {
            this.pmReply("No se pudo añadir al usuario. Es posible que no se encuentre disponible o haya sido añadido a otro clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El usuario " + userData.name + " ha sido añadido correctamente al clan.");
        }
    },

    removemember: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.pmReply("Uso: " + this.token + "removemember clan, member");
        let user = params[1].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(user);
        if (!clanes.removeMember(params[0], params[1])) {
            this.pmReply("No se pudo remover al usuario. Es posible que no se encuentre disponible o haya sido removido del clan anteriormente.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El usuario " + userData.name + " ha sido removido correctamente del clan.");
        }
    },

    setname: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.pmReply("Uso: " + this.token + "setname clan, titulo");
        params[1] = params[1].trim();

        if (!clanes.setCompname(params[0], params[1])) {
            this.pmReply("El clan no existe o el título es mayor de 80 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El nuevo nombre para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlema: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('alter');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.pmReply("Uso: " + this.token + "setlema clan, lema");
        params[1] = params[1].trim();

        if (!clanes.setLema(params[0], params[1])) {
            this.pmReply("El clan no existe o el lema es mayor de 80 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El nuevo lema para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlogo: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('alter');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.pmReply("Uso: " + this.token + "setlogo clan, imagen");
        params[1] = params[1].trim();

        if (!clanes.setLogo(params[0], params[1])) {
            this.pmReply("El clan no existe o el link del logo es mayor de 120 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El nuevo logo para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setgxe: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.pmReply("Uso: " + this.token + "setgxe clan, wins, losses, ties");

        if (!clanes.setGxe(params[0], params[1], params[2], params[3])) {
            this.pmReply("El clan no existe o el valor no es válido.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("El nuevo GXE para " + params[0] + " ha sido establecido con éxito.");
            let display = "Nuevo GXE para " + params[0] + " establecido por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, Text.mainRoom(App));
        }
    },

    setpoints: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.pmReply("Uso: " + this.token + "setpoints clan, puntos");

        if (!clanes.setRanking(params[0], params[1])) {
            this.pmReply("El clan no existe o el valor no es válido.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("La nueva puntación para " + params[0] + " ha sido establecida con éxito.");
            let display = "Nueva puntación para " + params[0] + " establecido por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, Text.mainRoom(App));
        }
    },

    setmedal: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.pmReply("Uso: " + this.token + "setmedal clan, id, imagen, descripción");
        params[1] = params[1].trim();
        params[2] = params[2].trim();
        params[3] = params[3].trim();

        if (!clanes.addMedal(params[0], params[1], params[2], params[3])) {
            this.pmReply("El clan no existe o alguno de los datos suministrados no es correcto.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("Has entregado una medalla a " + params[0] + ".");
            let display = "Medalla para " + params[0] + " entregada por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, Text.mainRoom(App));
        }
    },

    removemedal: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.pmReply("Uso: " + this.token + "removemedal clan, id");

        if (!clanes.deleteMedal(params[0], params[1])) {
            this.pmReply("El clan no existe o no poseía dicha medalla.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.pmReply("Has removido una medalla a " + params[0] + ".");
            let display = "Medalla para " + params[0] + " removida por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, Text.mainRoom(App));
        }
    },

    resetclanranking: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado del bot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'owner')) return this.replyAccessDenied('alter');
        clanes.resetClansRank();
        clanes.writeClanData();
        App.logCommandAction(this);
        this.restrictReply(this.byIdent.name + " ha reiniciado el Ranking de Clanes.");
        let display = "Ranking de Clanes reiniciado por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    clansdatahastebin: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.isExcepted()) return;
        let clandata = clanes.clans;
        let clans = clanes.getClansList();
        let names = Object.keys(clans);
        if (!clandata || Object.keys(clandata).length === 0) {
            return this.pmReply("No hay datos de clanes en este momento.");
        }
        let text = '';
        text += 'Datos de clanes:\n\n';
        let ClanData = Object.keys(clans).sort();
        for (let i = 0; i < names.length; i++) {
            text += JSON.stringify(clanes.clans[ClanData[i]]) + '\n';
        }

        Hastebin.upload(text, function (link, err) {
            if (err) {
                this.pmReply("Error de subida. Inténtalo de nuevo más tarde.");
            } else {
                this.pmReply(link);
            }
        }.bind(this));
    },

    resetwarlog: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.isExcepted()) return;
        clanes.resetWarLog();
        this.restrictReply(this.byIdent.name + " ha reiniciado el Warlog.");
        let display = "Warlog reiniciado por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    //warlog page command
    warlog: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        //if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let clan = clanes.getRating(target);
        if (!clan) {
            target = clanes.findClanFromMember(target);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan) {
            this.pmReply("El clan especificado no existe o no está disponible.");
            return;
        }
        let f = new Date();
        let dateWar = f.getDate() + '/' + (f.getMonth() + 1) + '/' + f.getFullYear();
        let display = '<br><center><b>Historial de Guerras de ' + Text.escapeHTML(clanes.getClanName(target)) + '</b></center><br><center>' + clanes.getWarLogTable(target) + '</center><br><center><small>Fecha del Servidor: ' + dateWar + '</small></center>';
        this.send('/sendhtmlpage ' + this.byIdent.id + ', ' + Text.escapeHTML(clanes.getClanName(target)) + ' Warlog, ' + display, Text.mainRoom(App));
    },

    //warlog chat command
    clanwarlog: function (App) {
        let timer = Db('cooldown').get(this.byIdent.id, {});
        if (Date.now() - timer.clanwarlog < COOLDOWN) return this.errorReply("Solo puedes usar este comando cada 10 minutos.");
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let clan = clanes.getRating(target);
        if (!clan) {
            target = clanes.findClanFromMember(target);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = clanes.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = clanes.getRating(target);
            }
        }
        if (!clan) {
            this.reply("El clan especificado no existe o no está disponible.");
            return;
        }
        let f = new Date();
        let dateWar = f.getDate() + '/' + (f.getMonth() + 1) + '/' + f.getFullYear();
        let display = '<details><summary><b>Historial de ' + Text.escapeHTML(clanes.getClanName(target)) + '</b> <font style="font-size: 8pt">(Click para ver historial)</font><br></summary><br><center><b><big>Historial de Guerras de ' + Text.escapeHTML(clanes.getClanName(target)) + '</big></b><br><br>' + clanes.getWarLogTable(target) + '<br> Fecha del servidor: ' + dateWar + '</center></details>';
        this.send("/addhtmlbox " + display, this.room);
        timer.clanwarlog = Date.now();
        Db('cooldown').set(this.byIdent.id, timer);
    },

    datawarlog: 'warlogdata',
    warlogdata: function (App) {
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.restrictReply("Uso: " + this.token + "warlogdata clan");
        let warlogdata = clanes.warLog;
        let warlog = clanes.getWarLogTable(target);
        if (!warlogdata || warlogdata[target] === undefined) {
            return this.pmReply("No existen datos de guerra de " + clanes.getClanName(target) + " en la base de datos del bot.");
        }
        let text = '';
        let nWars = clanes.warLog[target].nWarsRegistered;
        let resultName = '';
        let styleName = '';
        text += 'Historial de Guerras de ' + clanes.getClanName(target) + ':\n';
        text += '______________________________________________________________________________________________\n';
        text += '|   Fecha   |    Tier    | Rival |  Modo  |  Resultado  |  Matchups  |  Puntos  |  Rondas  |\n';
        for (let t = 0; t < nWars; ++t) {
            resultName = 'Victoria';
            if (clanes.warLog[target].warData[nWars - t - 1].scoreB > clanes.warLog[target].warData[nWars - t - 1].scoreA) resultName = 'Derrota ';
            if (clanes.warLog[target].warData[nWars - t - 1].scoreB === clanes.warLog[target].warData[nWars - t - 1].scoreA) resultName = 'Empate';
            styleName = Text.toId(clanes.warLog[target].warData[nWars - t - 1].warStyle);
            if (styleName === "standard") styleName = "STAND";
            if (styleName === "total") styleName = "TOTAL";
            if (styleName === "lineups") styleName = "Cl&aacute;sica";
            text += '| ' + clanes.warLog[target].warData[nWars - t - 1].dateWar + ' | ' + clanes.warLog[target].warData[nWars - t - 1].warFormat + ' |   ';
            text += clanes.warLog[target].warData[nWars - t - 1].against + '  |  ' + styleName + ' |  ' + resultName + '   |    ';
            text += clanes.warLog[target].warData[nWars - t - 1].scoreA + ' - ' + clanes.warLog[target].warData[nWars - t - 1].scoreB + '   |    ';
            text += clanes.warLog[target].warData[nWars - t - 1].addPoints + '    | Ronda ' + clanes.warLog[target].warData[nWars - t - 1].warRound + '  |\n';
        }

        Hastebin.upload(text, function (link, err) {
            if (err) {
                this.pmReply("Error de subida. Inténtalo de nuevo más tarde.");
            } else {
                this.pmReply(link);
            }
        }.bind(this));
    },

    setwarresults: 'setwarresult',
    setwarresult: function (App) {
        let roomData = App.bot.rooms[Text.mainRoom(App)];
        if (!this.isPM) return this.pmReply('Este comando solo funciona desde el mensaje privado de PHBot.');
        if (!this.parser.equalOrHigherGroup({ group: roomData.users[this.byIdent.id] }, 'mod')) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 8) return this.pmReply("Uso: " + this.token + "setwarresult [clanA], [clanB], [puntuaciónA], [puntuaciónB], [total/lineups], [formato], [jugadores], [rondas]");
        params[4] = params[4].trim().toLowerCase();
        if (isNaN(params[2]) || isNaN(params[3])) return this.pmReply("Los scores deben ser numeros.");
        if (params[4] !== 'standard' && params[4] !== 'total' && params[4] !== 'lineups') return this.pmReply("Tipo de guerra no valido.");
        if (isNaN(params[6]) || isNaN(params[7])) return this.pmReply("Los numero de jugadores por clan y ronda debe ser un numero.");
        if (App.bot.formats[Text.toId(params[5])] === undefined && Text.toId(params[5]) !== 'multitier') {
            return this.errorReply("Formato no válido.");
        } else {
            if (Text.toId(params[5]) === 'multitier') {
                params[5] = 'Multi-Tier';
            } else {
                params[5] = App.bot.formats[Text.toId(params[5])].name;
            }
        }
        let clanA = clanes.getProfile(params[0]);
        let clanB = clanes.getProfile(params[1]);
        let round = params[7];
        let addpoints = clanes.setWarResult(params[0], params[1], params[2], params[3], params[4], params[6]);
        clanes.logWarData(params[0], params[1], params[2], params[3], params[4], params[5], addpoints['A'], round);
        clanes.logWarData(params[1], params[0], params[3], params[2], params[4], params[5], addpoints['B'], round);
        clanes.writeClanData();
        App.logCommandAction(this);
        this.pmReply("Los resultados de guerra han sido establecidos con éxito.");
        let display = "Resultados de guerra entre " + params[0] + " y " + params[1] + " establecido por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, Text.mainRoom(App));
    },

    clanshelp: function (App) {
        let display = "<br><center><b>Sistema de Clanes & Guerras de Hispano</b></center>";
        display += "<small><ul><li><a href='https://www.pokemonhispano.com/foro/index.php?pages/PHBot/#clans'>Comandos de Clanes</a></li>";
        display += "<li><a href='https://www.pokemonhispano.com/foro/index.php?pages/PHBot/#wars'>Comandos de Guerras</a></li></ul></small>";
        display += "<center><hr width='96%'></center>";
        display += "    &nbsp;  &nbsp;<b>Créditos</b>";
        display += "<small><ul><li><b><font color=#a631ba>AlfaStorm</font></b> – Desarrollo (código original para bot)</li>";
        display += "<li><b><font color=#168be3>n128</font></b> – Contribuidor (github)</li>";
        display += "<li><b><font color=#b24a58>Neon</font></b> – Contribuidor (github)</li>";
        display += "<li><b><font color=#c53827>SM Agosto</font></b> – Contribuidor (fórmula de prestigio para guerras)</li></ul></small>";
        this.send('/sendhtmlpage ' + this.byIdent.id + ', Clans Help, ' + display, Text.mainRoom(App));
    },
};
