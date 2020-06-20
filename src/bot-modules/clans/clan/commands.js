/**
 * Commands File: Clans System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const Hastebin = Tools('hastebin');
const botname = 'phbot';
const mainroom = 'hispano';

const clanes = require('./clan.js');
const wars = require('../wars/war.js');

module.exports = {
    clans: function (App) {
        let clansTableTitle = "Liga de Clanes de Pokémon Hispano";
        let target = this.arg.toLowerCase().trim();
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        if (Text.toId(target) === 'rank' || Text.toId(target) === 'points' || Text.toId(target) === 'prestigio' || Text.toId(target) === 'puntuacion') {
            target = "rank";
            clansTableTitle = "Lista de Clanes por Prestigio";
        }
        if (Text.toId(target) === 'miembros' || Text.toId(target) === 'members') {
            target = "members";
            clansTableTitle = "Lista de Clanes por Miembros";
        }
        let clansTable = '<br><center><b>' + clansTableTitle + '</b><br></center><table class="clanstable" style=" border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="1" cellpadding="3" target="_blank"><tr style="background: #D82D2D; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong>Clan</strong></center></td><td><center><strong>Nombre</strong></center></td><td><center><strong>Miembros</strong></center></td><td><center><strong>Guerras</strong></center></td><td><center><strong>Prestigio</strong></center></td></tr>';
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
            clansTable += '<tr style="background: #ffffff"><td><center><b><font color=red>' + Text.escapeHTML(clanes.getClanName(m)) + '</font></b></center></td><td><center><font color=black>' + Text.escapeHTML(auxRating.compname) + '</font></center></td><td><center><font color=black>' + nMembers + '</font></center></td><td><center><font color=black>' + (auxRating.wins + auxRating.losses + auxRating.draws) + '</font></center></td><td><center><font color=green><b>' + auxRating.rating + '</b></font></center></td></tr>';
        }
        clansTable += '<br></table><br>';
        this.send('/adduhtml ' + botname + ', ' + clansTable, this.room);
    },

    clan: function (App) {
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
        let display = '<details><summary><b>Ficha de ' + Text.escapeHTML(clanTitle) + '</b><br><small>(Click para ver ficha)</small></summary><br><div class="fichaclan"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #68a ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(102 , 136 , 170 , 0.45)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 14px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; background-color: #D82D2D ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Logo</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 14px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; background-color: #D82D2D ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">' + Text.escapeHTML(clanTitle) + '</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 14px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; background-color: #D82D2D; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Información</th></tr><tr style="border: 1px solid #aaa ; text-align: center ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center ; padding: 0px ; width: 100px ; background: #ffffff"><br><img src="' + encodeURI(clan.logo) + '" width="80" height="80" style="border-radius: 80px"><br><br></td><td style="border: 1px solid #aaa ; text-align: left ; padding: 7px 8px 8px 6px ; color: black ; background: #ffffff"><b>Record</b><ul><li>Prestigio:<b><font color=green> ' + clan.rating + '</font></b></li><li>Guerras:<b> ' + (clan.wins + clan.losses + clan.draws) + '</b></li><li>Victorias:<b><font color=green> ' + clan.wins + '</font></b></li><li>Empates:<b> ' + clan.draws + '</b></li><li>Derrotas:<font color=red><b> ' + clan.losses + '</b></font></li></ul></td><td style="border: 1px solid #68a ; text-align: center ; padding: 4px ; width: 100px ; background: #ffffff"><br><font color=black><i class="fa fa-users fa-lg" title="Autoridades y Miembros" color=" black"></i><br><br><b>' + numMembers + '</b> Miembros<br><br><hr><br><i class="fa fa-trophy fa-lg" title="Medallas y Trofeos" color=" black"></i><br><br><b>' + Text.escapeHTML(clanes.getMedalNumber(target)) + '</b> Trofeos</font></td></tr><td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 14px ; font-weight: normal ; border: 1px solid #68a ; text-align: center ; padding: 4px ; text-align: left ; background-color: #D82D2D; color: #fff" colspan="3"><center><i><b>"' + Text.escapeHTML(clan.lema) + '"</b></i></center></td></tbody></table><br></div></details>';
        this.send('/addhtmlbox ' + display, this.room);
    },

    clanmembers: function (App) {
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
            this.reply("El clan especificado no existe o no está disponible.");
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

        let display = "<small>~ <b>Autoridades y Miembros de " + Text.escapeHTML(clanes.getClanName(target)) + "</b></small><br><br>" + leaderClanSource + subLeaderClanSource + oficialClanSource + memberClanSource + '<br>';

        if (this.isPM) {
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, mainroom);
        } else {
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
        }
    },

    clanmedals: function (App) {
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.reply("Debes especificar un clan.");
        let clan = clanes.getProfile(target);
        if (!clan) return this.reply("El clan especificado no existe.");
        let display = "<small>~ <b>Medallas y Trofeos de " + Text.escapeHTML(clanes.getClanName(target)) + "</b></small><br><br>" + clanes.getAllMedals(target);
        this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
    },

    claninvite: function (App) {
        let permisionClan = null;
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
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
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido invitado a unirte al clan <b>" + clanUser + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>. Usa el siguiente comando en caso de querer unirte a él: <b>" + this.token + "clanaccept " + clanUser + "</b>";
            this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display1, this.room);
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br>El usuario <b>" + clanes.nameColor(userData.name, true) + "</b> ha sido invitado a unirse al clan.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display2, this.room);
        }
    },

    clanaccept: function (App) {
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            return this.restrictReply("Ya perteneces a un clan. No te puedes unirte a otro.");
        }
        let params = this.arg.split(',');
        if (!params) return this.restrictReply("Usage: " + this.token + "clanaccept clan");
        let clanpropio = clanes.getClanName(params[0]);
        if (!clanpropio) return this.restrictReply("El clan no existe o no está disponible.");

        if (!clanes.aceptInvite(params[0], this.byIdent.name)) {
            this.restrictReply("El clan no existe o no has sido invitado a este.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.restrictReply("Invitación aceptada. Ahora eres miembro del clan " + clanpropio + ".");
            let display = "<small>~ <b>Clan <b>" + clanpropio + "</b></b></small><br><br>Invitación aceptada, ahora eres miembro de <b>" + clanpropio + "</b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
        }
    },

    clanleave: function (App) {
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        if (!clanUser) {
            return this.restrictReply("No perteneces a ningún clan.");
        }
        let currentWar = wars.findClan(clanUser);
        if (currentWar) {
            let currentWarParticipants = wars.getTourData(currentWar);
            if (currentWarParticipants.teamAMembers[Text.toId(this.byIdent.name)] || currentWarParticipants.teamBMembers[Text.toId(this.byIdent.name)]) return this.reply("No puedes salir del clan si estabas participando en una war.");
        }
        if (!clanes.removeMember(clanUser, this.byIdent.name)) {
            this.restrictReply("Error al intentar salir del clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display = "<small>~ <b>Clan <b>" + clanUser + "</b></b></small><br><br>Has abandonado el clan <b><b>" + clanUser + "</b></b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
        }
    },

    clankick: function (App) {
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "clankick member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if (perminsionValue >= 2 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.can('modify', this.room)) return;
        let currentWar = wars.findClan(clanTarget);
        if (currentWar) {
            let currentWarParticipants = wars.getTourData(currentWar);
            if (currentWarParticipants.teamAMembers[Text.toId(params[0])] || currentWarParticipants.teamBMembers[Text.toId(params[0])]) return this.reply("No puedes expulsar del clan si el miembro estaba participando en una guerra.");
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
            if ((clanes.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!clanes.removeMember(clanTarget, params[0])) {
            this.restrictReply("El usuario no pudo ser expulsado del clan.");
        } else {
            let userData = App.userdata.getLastSeen(userk);
            if (userData === null) {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display1 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido expulsado del clan.";
                this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display1, this.room);
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display2 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido expulsado del clan.";
                this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display2, this.room);
                let display3 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido expulsado del clan <b>" + clanTarget + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
                this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display3, this.room);
            }
        }
    },

    claninvites: function (App) {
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
        this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
    },

    clanclearinvites: function (App) {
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
            if (!this.can('modify', this.room)) return;
            clanUser = target;
        }
        if (!clanes.clearInvitations(clanUser)) {
            this.restrictReply("El clan no existe o no está disponible.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display = "<small>~ <b>Administración del Clan</b></small><br><br>Todos las invitaciones pendientes del clan han sido eliminadas.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display, this.room);
        }
    },

    lider: 'leader',
    leader: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let target = this.arg.toLowerCase().trim();
        let targetU = Text.toId(target);
        if (!targetU || targetU === '') return this.restrictReply("Usage: " + this.token + "leader member");

        let userData = App.userdata.getLastSeen(targetU);
        if (userData === null) return this.restrictReply("El usuario " + targetU + " no existe o no está disponible.");

        let clanUser = clanes.findClanFromMember(targetU);
        let clanId = Text.toId(clanUser);
        if (!clanUser || clanUser === '' || clanUser === undefined) return this.restrictReply("El usuario no pertenece a ningún clan.");
        if (clanes.authMember(clanUser, targetU) === 3) return this.restrictReply("El usuario ya era lider de su clan.");
        clanes.clanleader(clanUser, targetU);
        clanes.writeClanData();
        App.logCommandAction(this);
        let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Líder de Clan</b>.";
        this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display1, this.room);
        let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido ascendido a rango de <b>Líder de Clan</b> en <b>" + clanUser + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
        this.send('/pmuhtml ' + targetU + ',' + botname + ',' + display2, this.room);
    },

    sublider: 'subleader',
    subleader: function (App) {
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "subleader member");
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
        if (!permisionClan && !this.can('modify', this.room)) return;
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
            if ((clanes.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!clanes.addSubLeader(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era sub-lider de su clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Sub-Líder de Clan</b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display1, this.room);
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido ascendido a rango de <b>Sub-Líder de Clan</b> en <b>" + clanUser + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
            this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display2, this.room);
        }
    },

    oficial: 'officer',
    officer: function (App) {
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "officer member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((perminsionValue === 2 || perminsionValue === 3) && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.can('modify', this.room)) return;
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (userData === null) return this.restrictReply("El usuario " + params[0] + " no existe o no está disponible.");
        if (clanTarget) {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if ((clanes.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!clanes.addOficial(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era oficial de su clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            let display1 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido ascendido a rango de <b>Oficial de Clan</b>.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display1, this.room);
            let display2 = "<small>~ <b>Administración de " + clanUser + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido ascendido a rango de <b>Oficial de Clan</b> en <b>" + clanUser + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
            this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display2, this.room);
        }
    },

    deauth: function (App) {
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "deauth member");
        }
        let clanUser = clanes.findClanFromMember(this.byIdent.name);
        let clanTarget = clanes.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = clanes.authMember(clanUserid, iduserwrit);
            if (perminsionValue >= 2 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.can('modify', this.room)) return;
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
            if ((clanes.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (clanes.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!clanes.deleteLeader(params[0])) {
            if (!clanes.deleteOficial(params[0])) {
                this.restrictReply("El usuario no poseía ninguna autoridad dentro del clan.");
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                let display1 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido degradado de rango dentro del clan.";
                this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display1, this.room);
                if (userData !== null) {
                    let display2 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido degradado de tu rango de clan en <b>" + clanTarget + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
                    this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display2, this.room);
                }
            }
        } else {
            let oficialDemote = clanes.deleteOficial(params[0]);
            clanes.writeClanData();
            App.logCommandAction(this);
            let display3 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b> ha sido degradado de rango dentro del clan.";
            this.send('/pmuhtml ' + this.byIdent.id + ',' + botname + ',' + display3, this.room);
            if (userData !== null) {
                let display4 = "<small>~ <b>Administración de " + clanTarget + "</b></small><br><br><b>" + clanes.nameColor(userData.name, true) + "</b>, has sido degradado de tu rango de clan en <b>" + clanTarget + "</b> por <b>" + clanes.nameColor(this.byIdent.name) + "</b>.";
                this.send('/pmuhtml ' + params[0] + ',' + botname + ',' + display4, this.room);
            }
        }
    },

    call: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.reply("Usage: " + this.token + "call clan, mensaje");
        let clanMembers = clanes.getMembers(params[0]);
        let targetUser;
        for (let i = 0; i < clanMembers.length; ++i) {
            targetUser = App.userdata.getLastSeen(clanMembers[i]);
            if (targetUser !== null) {
                let ident = Text.toId(targetUser.name);
                let display = "<b>Mensaje a Miembros de " + params[0] + "</b><br><br>" + params[1] + "<br><br>—<b>" + clanes.nameColor(this.byIdent.name) + "</b> <small>Staff de Hispano</small>";
                this.send('/pmuhtml ' + ident + ',' + botname + ',' + display, this.room);
            }
        }
        this.restrictReply("Has enviado un mensaje a todos los miembros del clan.");
        let display = this.byIdent.name + " ha enviado un mensaje a todos los miembros de " + params[0] + ".";
        this.send('/modnote ' + display, this.room);
    },

    createclan: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let target = this.arg.trim();
        if (target.length < 2) {
            this.reply("El nombre asignado para el clan es demasiado corto.");
        } else {
            if (!clanes.clancreate(target)) {
                this.reply("No se pudo crear el clan. Es posible que ya exista otro con el mismo nombre.");
            } else {
                clanes.writeClanData();
                App.logCommandAction(this);
                this.reply("Clan " + target + " creado con éxito.");
                let display = "Clan " + target + " creado por " + this.byIdent.name + ".";
                this.send('/modnote ' + display, this.room);
            }
        }
    },

    clandelete: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('modify');
        let target = this.arg.toLowerCase().trim();
        if (!clanes.clandelete(target)) {
            this.reply("No se pudo eliminar el clan. Es posible que no exista.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("Clan " + target + " eliminado con éxito.");
            let display = "Clan " + target + " eliminado por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    addmember: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.reply("Usage: " + this.token + "addmember clan, member");

        let user = params[1].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(user);
        if (userData === null) return this.reply("El usuario " + params[1] + " no está conectado.");

        if (!clanes.addMember(params[0], params[1])) {
            this.reply("No se pudo añadir al usuario. Es posible que no se encuentre disponible o haya sido añadido a otro clan.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El usuario " + userData.name + " ha sido añadido correctamente al clan.");
        }
    },

    removemember: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (params.length !== 2) return this.reply("Usage: " + this.token + "removemember clan, member");
        let user = params[1].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(user);
        if (!clanes.removeMember(params[0], params[1])) {
            this.reply("No se pudo remover al usuario. Es posible que no se encuentre disponible o haya sido removido del clan anteriormente.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El usuario " + userData.name + " ha sido removido correctamente del clan.");
        }
    },

    setname: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "setname clan, titulo");
        params[1] = params[1].trim();

        if (!clanes.setCompname(params[0], params[1])) {
            this.reply("El clan no existe o el título es mayor de 80 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El nuevo nombre para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlema: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('alter');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "setlema clan, lema");
        params[1] = params[1].trim();

        if (!clanes.setLema(params[0], params[1])) {
            this.reply("El clan no existe o el lema es mayor de 80 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El nuevo lema para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlogo: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('alter');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "setlogo clan, imagen");
        params[1] = params[1].trim();

        if (!clanes.setLogo(params[0], params[1])) {
            this.reply("El clan no existe o el link del logo es mayor de 120 caracteres.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El nuevo logo para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setgxe: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.reply("Usage: " + this.token + "setgxe clan, wins, losses, ties");

        if (!clanes.setGxe(params[0], params[1], params[2], params[3])) {
            this.reply("El clan no existe o el valor no es válido.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("El nuevo GXE para " + params[0] + " ha sido establecido con éxito.");
            let display = "Nuevo GXE para " + params[0] + " establecido por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    setpoints: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "setpoints clan, puntos");

        if (!clanes.setRanking(params[0], params[1])) {
            this.reply("El clan no existe o el valor no es válido.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("La nueva puntación para " + params[0] + " ha sido establecida con éxito.");
            let display = "Nueva puntación para " + params[0] + " establecido por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    setmedal: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.reply("Usage: " + this.token + "setmedal clan, id, imagen, descripción");
        params[1] = params[1].trim();
        params[2] = params[2].trim();
        params[3] = params[3].trim();

        if (!clanes.addMedal(params[0], params[1], params[2], params[3])) {
            this.reply("El clan no existe o alguno de los datos suministrados no es correcto.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("Has entregado una medalla a " + params[0] + ".");
            let display = "Medalla para " + params[0] + " entregada por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    removemedal: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "removemedal clan, id");

        if (!clanes.deleteMedal(params[0], params[1])) {
            this.reply("El clan no existe o no poseía dicha medalla.");
        } else {
            clanes.writeClanData();
            App.logCommandAction(this);
            this.reply("Has removido una medalla a " + params[0] + ".");
            let display = "Medalla para " + params[0] + " removida por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    resetclanranking: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('alter');
        clanes.resetClansRank();
        clanes.writeClanData();
        App.logCommandAction(this);
        this.restrictReply(this.byIdent.name + " ha reiniciado el Ranking de Clanes.");
        let display = "Ranking de Clanes reiniciado por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, this.room);
    },

    clansdatahastebin: function (App) {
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
        if (!this.isExcepted()) return;
        clanes.resetWarLog();
        this.restrictReply(this.byIdent.name + " ha reiniciado el Warlog.");
        let display = "Warlog reiniciado por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, this.room);
    },

    clanwarlog: 'warlog',
    warlog: function (App) {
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
            this.reply("El clan especificado no existe o no está disponible.");
            return;
        }
        let f = new Date();
        let dateWar = f.getDate() + '/' + (f.getMonth() + 1) + '/' + f.getFullYear();
        let display = "<details><summary><b>Historial de " + Text.escapeHTML(clanes.getClanName(target)) + "</b><br><small>(Click para ver historial)</small><br></summary><center><b><big>Historial de Guerras de " + Text.escapeHTML(clanes.getClanName(target)) + "</big></b><br><br>" + clanes.getWarLogTable(target) + '<br> Fecha del servidor: ' + dateWar + '</center></details>';
        this.send("/addhtmlbox " + display, this.room);
    },

    datawarlog: 'warlogdata',
    warlogdata: function (App) {
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.restrictReply("Usage: " + this.token + "warlogdata clan");
        let warlogdata = clanes.warLog;
        let warlog = clanes.getWarLogTable(target);
        if (!warlogdata || warlogdata[target] === undefined) {
            return this.pmReply("No hay datos de warlog para " + clanes.getClanName(target) + " en este momento.");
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
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 8) return this.reply("Usage: " + this.token + "setwarresult [clanA], [clanB], [scoreA], [scoreB], [standard/total/lineups], [format], [players], [rounds]");
        params[4] = params[4].trim().toLowerCase();
        if (isNaN(params[2]) || isNaN(params[3])) return this.reply("Los scores deben ser numeros.");
        if (params[4] !== 'standard' && params[4] !== 'total' && params[4] !== 'lineups') return this.reply("Tipo de guerra no valido.");
        if (isNaN(params[6]) || isNaN(params[7])) return this.reply("Los numero de jugadores por clan y ronda debe ser un numero.");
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
        this.reply("Los resultados de guerra establecidos con éxito.");
        let display = "Resultados de guerra entre " + params[0] + " y " + params[1] + " establecido por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, this.room);
    },

    clanshelp: function (App) {
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let display = "<hr><center><b>Sistema de Clanes & Guerras de Pokémon Hispano</b></center><hr>";
        display += "<br>El Sistema de Clanes y Guerras de Pokémon Hispano tiene como objetivo fomentar el juego competitivo y al mismo tiempo promover el juego en equipo entre los usuarios de la comunidad. El sistema se encuentra en desarrollo y por tanto es posible que existan bugs. Se recomienda contactar al Staff de Sala para cualquier duda, sugerencia o reporte.";
        display += "<ul><li><details><p><summary><b>Clanes</b><br>Comandos para la creación y administración de clanes.</summary>";
        display += "<details><p><summary><b><font color=green>Comandos Generales</font></b><br>Básicos e informativos.</summary>";
        display += "<ul><li>" + this.token + "clans <font color=green>rank</font> - muestra el ranking de clanes. <small>(<b>Solo para Staff</b>)</small></li>";
        display += "<li>" + this.token + "clan <font color=green>usuario</font> / <font color=green>clan</font> - muestra información de un clan o usuario especifico.</li>";
        display += "<li>" + this.token + "claninvites <font color=green>clan</font> - muestra la lista de invitaciones pendientes de un clan.</li>";
        display += "<li>" + this.token + "clanaccept <font color=green>clan</font> - acepta la invitación de un clan.</li>";
        display += "<li>" + this.token + "clanleave - abandona el clan actual.</li>";
        display += "<li>" + this.token + "clanmembers <font color=green>clan</font> - muestra la lista de miembros de un clan.</li>";
        display += "<li>" + this.token + "clanwarlog <font color=green>clan</font> - muestra el historial de guerras de un clan.</li>";
        display += "<li>" + this.token + "clanmedals <font color=green>clan</font> - muestra la lista de medallas y trofeos de un clan.</li>";
        display += "<li>" + this.token + "warlogdata <font color=green>clan</font> - obtiene los datos del registro de guerras.</li></ul></details><br>";
        display += "<details><p><summary><b><font color=green>Comandos Administrativos</font></b><br>Asignados a Staff y Autoridades de Clanes.<br>(<b>~</b>) Requieren permisos de <b>Owner</b> (<b>#</b>) o <b>Mod</b> (<b>@</b>) de Sala.<br>(<b>&</b>) Requieren permisos de <b>Líder</b> o <b>Sub-Líder</b> de Clan.<br>(<b>*</b>) Requieren permisos de <b>Oficial</b> de Clan.</summary>";
        display += "<ul><li>" + this.token + "createclan <font color=green>abreviatura</font> - crea un clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "clandelete <font color=green>clan</font> - borra un clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "addmember <font color=green>clan, usuario</font> - añade un usuario al clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "removemember <font color=green>clan, usuario</font> - remueve un usuario del clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "setlogo <font color=green>clan, imagen</font> - añade un logo al clan. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "setname <font color=green>clan, nombre completo</font> - añade el nombre completo al clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "setlema <font color=green>clan, lema</font> - añade un lema al clan. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "setmedal <font color=green>clan, id, imagen, descripción</font> - añade una medalla al clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "removemedal <font color=green>clan, id</font> - remueve una medalla del clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "claninvite <font color=green>usuario</font> - invita un usuario al clan. (<b>&</b>, <b>*</b>)</li>";
        display += "<li>" + this.token + "clanclearinvites - borra la lista de invitaciones del clan. (<b>&</b>)</li>";
        display += "<li>" + this.token + "leader <font color=green>miembro</font> - asciende a un miembro de clan a líder. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "subleader <font color=green>miembro</font> - asciende a un miembro a sub-líder. (<b>~</b>, <b>&</b>, solo <b>Líder</b>)</li>";
        display += "<li>" + this.token + "officer <font color=green>miembro</font> - asciende a un miembro a oficial. (<b>~</b>, <b>&</b>, solo <b>Líder</b>)</li>";
        display += "<li>" + this.token + "deauth <font color=green>miembro</font> - degrada a un miembro de autoridad. (<b>~</b>, <b>&</b>, solo <b>Líder</b>)</li>";
        display += "<li>" + this.token + "clankick <font color=green>usuario</font> - expulsa a un usuario del clan. (<b>&</b>)</li></ul></details><br>";
        display += "<details><p><summary><b><font color=green>Comandos Administrativos Secundarios</font></b><br>Asignados a Staff de Sala.<br>(<b>~</b>) Requieren permisos de <b>Owner</b> (<b>#</b>) o <b>Mod</b> (<b>@</b>) de Sala.</summary>";
        display += "<ul><li>" + this.token + "call <font color=green>clan</font> - anuncia un mensaje a un clan en especifico. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "setgxe <font color=green>clan, wins, losses, ties</font> - establece el gxe de un clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "setpoints <font color=green>clan, puntos</font> - establece la puntuación de un clan. (<b>~</b>)</li>";
        display += "<li>" + this.token + "resetclanranking - restablece el ranking de clanes. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "resetwarlog - restablece el historial de guerras. (<b>~</b>, solo <b>#</b>)</li>";
        display += "<li>" + this.token + "clansdatahastebin - obtiene los datos del registro de clanes. (<b>~</b>, solo <b>#</b>)</li></ul></details></details></ul>";
        display += "<ul><li><details><p><summary><b>Guerras</b><br>Comandos para la creación y administración de guerras.</summary>";
        display += "<details><p><summary><b><font color=green>Comandos Generales</font></b><br>Básicos e informativos.</summary>";
        display += "<ul><li>" + this.token + "war - muestra el estado de la guerra en curso.</li>";
        display += "<li>" + this.token + "war join - permite unirse a una guerra sin alineaciones fijas.</li>";
        display += "<li>" + this.token + "war leave - permite abandonar la guerra en curso.</li>";
        display += "<li>" + this.token + "war search - muestra las guerras en curso de otras salas.</li>";
        display += "<li>" + this.token + "war room, <font color=green>ClanAvsClanB</font> - permite acceder a una guerra entre dos clanes como espectador.</li>";
        display += "<li>" + this.token + "war request, <font color=green>total/lineups, tier, jugadores, clan 1, clan 2, capitan 1, capitan 2</font> - solicita una guerra.</li></ul></details><br>";
        display += "<details><p><summary><b><font color=green>Comandos Administrativos</font></b><br>Asignados a Staff y Autoridades de Clanes.<br>(<b>~</b>) Requieren permisos de <b>Owner</b> (<b>#</b>), <b>Mod</b> (<b>@</b>) o <b>Driver</b> (<b>%</b>) de Sala.<br>(<b>&</b>) Requieren permisos de <b>Líder</b> o <b>Sub-Líder</b> de Clan.<br>(<b>*</b>) Requieren permisos de <b>Oficial</b> de Clan.<br>(<b>Room</b>) Guerra en la sala principal, limitado a <b>1</b> Guerra.<br>(<b>Groupchat</b>) Guerra en groupchats, limitado a <b>2</b> Guerras.</summary>";
        display += "<ul><li>" + this.token + "war new, <font color=green>lineups, multitier, jugadores, clan 1, clan 2, room/groupchat, capitán 1, capitán 2</font> - crea una guerra clásica. (<b>~</b>)</li>";        
        display += "<li>" + this.token + "war new, <font color=green>total, tier, jugadores, clan 1, clan 2, room/groupchat</font> - crea una guerra total. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war members, <font color=green>clan</font> - invita miembros del clan a la sala de guerra. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war dq, <font color=green>jugador</font> - descalifica a un usuario de la guerra. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war replace, <font color=green>jugador 1, jugador 2</font> - reemplaza un usuario de la guerra. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war invalidate, <font color=green>jugador</font> - invalida una batalla o resultado de la guerra. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war size, <font color=green>jugadores</font> - establece la cantidad de jugadores de la guerra. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war auth, <font color=green>capitán 1, capitán 2</font> - establece capitanes de guerra clásica. (<b>~</b>)</li>";
        display += "<li>" + this.token + "war reg, <font color=green>miembro 1, miembro 2, miembro3, miembro4, ...</font> - registra alineaciones para una guerra clásica. (<b>&</b>, <b>*</b>)</li></ul></details></details></ul>";
        display += "<ul><li><details><p><summary><b>Reglas</b><br>Reglamento actualizado el 18/06/20.</summary>";
        display += "<b>Reglas a seguir durante las Guerras de Clanes</b><br>Es importante destacar que así como las reglas expuestas en este apartado son de estricto y debido cumplimiento, todo usuario habrá de seguir y respetar a su vez las Reglas Generales de Pokémon Showdown para lograr la mejor convivencia posible dentro de guerras y clanes.<br><br>";
        display += "<b>1</b>. Las Guerras pueden jugarse en modo Clásica o Total entre dos clanes que habrán de presentar una alineación con un mínimo de 3 jugadores.<br>";
        display += "<b>2</b>. Formatos como Random Battle, Metronome, 1v1, 2v2, Other Metagames y similar, se encuentran prohibidos de guerras oficiales.<br>";
        display += "<b>3</b>. Los Clanes tienen permitido realizar 3 modificaciones a su alineación por guerra.<br>";
        display += "<b>4</b>. Una vez pactados los encuentros los jugadores tendrán un tiempo límite de 10 minutos para comenzar sus batallas. El tiempo de espera puede extenderse en caso de que ambos jugadores así lo decidan. Si un jugador no muestra actividad hasta el tiempo límite, este sera descalificado.<br>";
        display += "<b>5</b>. En caso de que una guerra clásica llegue a match de desempate, la tier de dicho encuentro sera SS OU. Se podrá jugar otro formato en caso de que ambos capitanes así lo decidan.<br>";
        display += "<b>6</b>. Los jugadores que ya perdieron en una guerra en curso no pueden entrar como reemplazo en esta misma.<br>";
        display += "<b>7</b>. Las guerras serán supervisadas por miembros del Staff. Estas estarán a dirección de un <b>Owner (#)</b>, <b>Mod (@)</b> o <b>Driver (#)</b>.<br>";
        display += "<b>8</b>. El Ghosting está terminantemente prohibido en guerras de clanes. Como tal conducta antideportiva, esta sera sancionada con un mayor castigo, pudiendo ser un ban del registro de clanes durante 1 temporada. Cabe resaltar que esta regla aplica a todos los involucrados por igual.<br>";
        display += "<b>9</b>. Aquellos usuarios que formen parte de un clan y se encuentren mute/lock/permalock, no podrán competir en guerras hasta finalizar su castigo. Si se llegase a descubrir su participacion mientras sirven algún castigo, serán dados de baja de participar en clanes y guerras.<br>";
        display += "<b>10</b>. Clanes que no muestren actividad alguna en guerras durante un periodo no máximo de 7 días, se le aplicará una baja porcentual de su prestigio, pudiendo a su vez correr el riesgo de ser eliminados del registro de clanes.</li></details></ul>";
        display += "<ul><li><details><p><summary><b>Créditos</b><br>Usuarios que han contribuido al código.</summary>";
        display += "Estos usuarios han contribuido de alguna u otra forma al desarrollo del código.<br>";
        display += "<br><ul><li><b><font color=#c63c63>Ecuacion</font></b> - Desarollo (Código original para Servidor).</li>";
        display += "<li><b><font color=#a631ba>AlfaStorm</font></b> - Desarrollo (Código original para Bot).</li>";
        display += "<li><b><font color=#168be3>n128</font></b> - Contribuidor.</li>";
        display += "<li><b><font color=#b24a58>Neon</font></b> - Contribuidor.</li></ul></details></li></ul><hr>";
        this.send('/addhtmlbox ' + display, this.room);
    },
};
