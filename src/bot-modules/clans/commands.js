/**
 * Commands File: Clans System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const CLAN_COOLDOWN = 3 * 60 * 1000;
let currenttime = [0, 0, 0];

module.exports = {
    clans: function (App) {
        if (Date.now() - currenttime[0] < CLAN_COOLDOWN) return this.errorReply("Solo usar este comando cada 3 minutos.");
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
        let clansTable = '<br><center><span><b><font size=4>' + clansTableTitle + '</font></b></span><br></center><table class="clanstable" style="border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="0" cellpadding="3" target="_blank"><tr style="background: #D11D1D; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong>Clan</strong></center></td><td><center><strong>Nombre</strong></center></td><td><center><strong>Miembros</strong></center></td><td><center><strong>Guerras</strong></center></td><td><center><strong>Prestigio</strong></center></td></tr>';
        let clansList = App.modules.clans.system.getClansList(Text.toId(target));
        let auxRating = {};
        let nMembers = 0;
        let membersClan = {};
        for (let m in clansList) {
            auxRating = App.modules.clans.system.getElementalData(m);
            membersClan = App.modules.clans.system.getMembers(m);
            if (!membersClan) {
                nMembers = 0;
            } else {
                nMembers = membersClan.length;
            }
            clansTable += '<tr style="background: radial-gradient(white , aliceblue);"><td><center><b><font color=#d52920>' + Text.escapeHTML(App.modules.clans.system.getClanName(m)) + '</font></b></center></td><td><center><font color=black>' + Text.escapeHTML(auxRating.compname) + '</font></center></td><td><center><font color=black>' + nMembers + '</font></center></td><td><center><font color=black>' + (auxRating.wins + auxRating.losses + auxRating.draws) + '</font></center></td><td><center><font color=green><b>' + auxRating.rating + '</b></font></span></center></td></tr>';
        }
        clansTable += '<br></table><br><br>';
        currenttime[0] = Date.now();
        this.send('/addhtmlbox ' + clansTable, this.room);
    },

    clan: function (App) {
        let autoClan = null;
        let memberClanProfile = null;
        if (Date.now() - currenttime[1] < CLAN_COOLDOWN) return this.errorReply("Solo usar este comando cada 3 minutos.");
        let clanMember = "";
        let target = this.arg.toLowerCase().trim();
        if (!target) autoClan = true;
        if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
        let clan = App.modules.clans.system.getProfile(target);
        if (!clan || clan === null) {
            clanMember = target;
            target = App.modules.clans.system.findClanFromMember(target);
            memberClanProfile = true;
            if (target) {
                clan = App.modules.clans.system.getProfile(target);
            }
        }
        if (!clan && autoClan) {
            target = App.modules.clans.system.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = App.modules.clans.system.getProfile(target);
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
            let authValue = App.modules.clans.system.authMember(target, clanMember);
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
        let display = '<div class="fichaclan"> <hr> <center><big><big><b><font size="3"><font color="#EE3131">' + Text.escapeHTML(clanTitle) + '</font></font></b></big></big> </center> <hr> <center> <br><img src="' + encodeURI(clan.logo) + '" width="128" height="128"></center> <br> <center> <button name="send" value="' + this.token + 'clans points" title="Ranking"><i class="fa fa-list-ol"></i> <strong>Ranking</strong></button> | <button name="send" value="' + this.token + 'clanmembers ' + Text.escapeHTML(App.modules.clans.system.getClanName(target)) + '" title="Miembros y Autoridades"><i class="fa fa-users"></i> <strong>Miembros</strong></button> | <button name="send" value="' + this.token + 'clanmedals ' + Text.escapeHTML(App.modules.clans.system.getClanName(target)) + '" title="Trofeos y Medallas"><i class="fa fa-trophy"></i> <strong>Logros</strong></button> </center> <hr> <center><b>Prestigio</b>: <font color="green"><b>' + clan.rating + '</b></font> <br>(<b>' + (clan.wins + clan.losses + clan.draws) + '</b> Guerras, <font color="green"><b>' + clan.wins + '</b></font> Triunfos, <b>' + clan.draws + '</b> Empates, <font color="red"><b>' + clan.losses + '</b></font> Derrotas)</center> <hr> <center><i>"' + Text.escapeHTML(clan.lema) + '."</i></center> <hr> </div>';
        currenttime[1] = Date.now();
        this.send('/addhtmlbox ' + display, this.room);
    },

    clanmembers: function (App) {
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        let clan = App.modules.clans.system.getRating(target);
        if (!clan) {
            target = App.modules.clans.system.findClanFromMember(target);
            if (target) {
                clan = App.modules.clans.system.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = App.modules.clans.system.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = App.modules.clans.system.getRating(target);
            }
        }
        if (!clan) {
            this.reply("El clan especificado no existe o no está disponible.");
            return;
        }
        //html codes for clan ranks
        let leaderClanSource = App.modules.clans.system.getAuthMembers(target, 3);
        if (leaderClanSource !== "") {
            leaderClanSource = "<b>Líderes</b> <br>" + leaderClanSource + "<br><br>";
        }
        let subLeaderClanSource = App.modules.clans.system.getAuthMembers(target, 2);
        if (subLeaderClanSource !== "") {
            subLeaderClanSource = "<b>Sub-Líderes</b> <br>" + subLeaderClanSource + "<br><br>";
        }
        let oficialClanSource = App.modules.clans.system.getAuthMembers(target, 1);
        if (oficialClanSource !== "") {
            oficialClanSource = "<b>Oficiales</b> <br>" + oficialClanSource + "<br><br>";
        }
        let memberClanSource = App.modules.clans.system.getAuthMembers(target, 0);
        if (memberClanSource !== "") {
            memberClanSource = "<b>Miembros</b> <br>" + memberClanSource + "<br><br>";
        }

        let display = "<center><b>Lista de Autoridades y Miembros de " + Text.escapeHTML(App.modules.clans.system.getClanName(target)) + "</b><br><br>" + leaderClanSource + subLeaderClanSource + oficialClanSource + memberClanSource + '</center>';
        this.send('/pminfobox ' + this.byIdent.id + ',' + display, this.room);
    },

    clanmedals: function (App) {
        let target = this.arg.toLowerCase().trim();
        if (!target) return this.reply("Debes especificar un clan.");
        let clan = App.modules.clans.system.getProfile(target);
        if (!clan) return this.reply("El clan especificado no existe.");
        let display = "<center><b>Trofeos y Medallas de " + Text.escapeHTML(App.modules.clans.system.getClanName(target)) + "</b></center><br><br>" + App.modules.clans.system.getAllMedals(target);
        this.send('/pminfobox ' + this.byIdent.id + ',' + display, this.room);
    },

    claninvite: function (App) {
        let permisionClan = null;
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let permisionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if (permisionValue > 0) permisionClan = true;
        }
        if (!permisionClan) return this.restrictReply(this.token + "claninvite - Acceso denegado");
        let params = this.arg.split(',');
        let userk = params[0].toLowerCase().trim();
        let userData = App.userdata.getLastSeen(userk);
        if (userData === null) return this.restrictReply("El usuario " + params[0] + " no existe o no está disponible.");
        if (!App.modules.clans.system.addInvite(clanUser, params[0])) {
            this.restrictReply("No se pudo invitar al usuario. Es posible que haya sido invitado anteriormente, no este disponible o este en otro clan.");
        } else {
            clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display1 = App.modules.clans.system.nameColor(this.byIdent.name, true) + " te ha invitado a unirte al clan <b>" + clanUser + "</b>.<br>Utiliza el comando " + this.token + "clanshelp para obtener más información.<br><center><button name=\"send\" value=\"/msg obsidianbot," + this.token + "clanaccept " + clanUser + "\"><strong>Aceptar Clan</strong></button><br></center>";
            this.send('/pminfobox ' + params[0] + ',' + display1, this.room);
            let display2 = "<center><font color=#1E8517><b>Has invitado a " + App.modules.clans.system.nameColor(userData.name) + " a unirse al clan.</b></font></center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display2, this.room);
        }
    },

    clanaccept: function (App) {
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            return this.restrictReply("Ya perteneces a un clan. No te puedes unir a otro.");
        }
        let params = this.arg.split(',');
        if (!params) return this.restrictReply("Usage: " + this.token + "clanaccept clan");
        let clanpropio = App.modules.clans.system.getClanName(params[0]);
        if (!clanpropio) return this.restrictReply("El clan no existe o no está disponible.");

        if (!App.modules.clans.system.aceptInvite(params[0], this.byIdent.name)) {
            this.restrictReply("El clan no existe o no has sido invitado a este.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.restrictReply("Invitación aceptada. Ahora eres miembro del clan" + clanpropio + ".");
        }
    },

    clanleave: function (App) {
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (!clanUser) {
            return this.restrictReply("No perteneces a ningún clan.");
        }
        if (!App.modules.clans.system.removeMember(clanUser, this.byIdent.name)) {
            this.restrictReply("Error al intentar salir del clan.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display = "<center>Has abandonado el clan <b>" + clanUser + "</b>.</center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display, this.room);
        }
    },

    clankick: function (App) {
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "clankick member");
        }
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        let clanTarget = App.modules.clans.system.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if (perminsionValue >= 2 && clanTarget === clanUser) permisionClan = true;
        }
        if (!permisionClan && !this.can('modify', this.room)) return;
        let userk = params[0].toLowerCase().trim();
        if (!clanTarget) {
            return this.restrictReply("El usuario no existe o no pertenece a ningún clan.");
        } else {
            let clanId = Text.toId(clanTarget);
            let userId = Text.toId(params[0]);
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if ((App.modules.clans.system.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (App.modules.clans.system.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!App.modules.clans.system.removeMember(clanTarget, params[0])) {
            this.restrictReply("El usuario no pudo ser expulsado del clan.");
        } else {
            let userData = App.userdata.getLastSeen(userk);
            if (userData === null) {
                App.modules.clans.system.save();
                App.logCommandAction(this);
                let display1 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido expulsado de <b>" + clanTarget + "</b>.</center>";
                this.send('/pminfobox ' + this.byIdent.id + ',' + display1, this.room);
            } else {
                App.modules.clans.system.save();
                App.logCommandAction(this);
                let display2 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido expulsado de <b>" + clanTarget + "</b>.</center>";
                this.send('/pminfobox ' + this.byIdent.id + ',' + display2, this.room);
                let display3 = "<center><font color=#EE4422><b>Has sido expulsado de " + clanTarget + " por " + App.modules.clans.system.nameColor(this.byIdent.name) + ".</b></font></center>";
                this.send('/pminfobox ' + params[0] + ',' + display3, this.room);
            }
        }
    },

    claninvites: function (App) {
        let autoclan = null;
        let target = this.arg.toLowerCase().trim();
        if (!target) autoclan = true;
        let clan = App.modules.clans.system.getRating(target);
        if (!clan) {
            target = App.modules.clans.system.findClanFromMember(target);
            if (target) {
                clan = App.modules.clans.system.getRating(target);
            }
        }
        if (!clan && autoclan) {
            target = App.modules.clans.system.findClanFromMember(this.byIdent.name);
            if (target) {
                clan = App.modules.clans.system.getRating(target);
            }
        }
        if (!clan) {
            this.restrictReply("El clan especificado no existe o no está disponible.");
            return;
        }
        let display = "<center><b>Invitaciones pendientes de " + Text.escapeHTML(App.modules.clans.system.getClanName(target)) + "</b></center><br><br> " + Text.escapeHTML(App.modules.clans.system.getInvitations(target).sort().join(", "));
        this.send('/pminfobox ' + this.byIdent.id + ',' + display, this.room);
    },

    clanclearinvites: function (App) {
        let permisionClan = null;
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        let target = this.arg.toLowerCase().trim();
        if (!target) {
            if (clanUser) {
                let clanUserid = Text.toId(clanUser);
                let iduserwrit = Text.toId(this.byIdent.name);
                let perminsionvalue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
                if (perminsionvalue === 3) permisionClan = true;
            }
            if (!permisionClan) return null;
        } else {
            if (!this.can('modify', this.room)) return;
            clanUser = target;
        }
        if (!App.modules.clans.system.clearInvitations(clanUser)) {
            this.restrictReply("El clan no existe o no está disponible.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display = "<center>Se han borrado las invitaciones pendientes del clan.</center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display, this.room);
        }
    },

    setlider: 'leader',
    leader: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('alter');
        let target = this.arg.toLowerCase().trim();
        let targetU = Text.toId(target);
        if (!targetU || targetU === '') return this.restrictReply("Usage: " + this.token + "leader member");

        let userData = App.userdata.getLastSeen(targetU);
        if (userData === null) return this.restrictReply("El usuario " + targetU + " no existe o no está disponible.");

        let clanUser = App.modules.clans.system.findClanFromMember(targetU);
        let clanId = Text.toId(clanUser);
        if (!clanUser || clanUser === '' || clanUser === undefined) return this.restrictReply('No perteneces a ningún clan para usar este comando.');
        App.modules.clans.system.clanleader(clanUser, targetU);
        App.modules.clans.system.save();
        App.logCommandAction(this);
        let display1 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido nombrado <b>Líder</b> de <b>" + clanUser + "</b>.</center>";
        this.send('/pminfobox ' + this.byIdent.id + ',' + display1, this.room);
        let display2 = App.modules.clans.system.nameColor(this.byIdent.name, true) + " te ha nombrado <b>Líder</b> de <b>" + clanUser + "</b>.<br>Utiliza el comando " + this.token + "clanshelp para obtener más información.";
        this.send('/pminfobox ' + targetU + ',' + display2, this.room);
    },

    subleader: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "subleader member");
        }
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        let clanTarget = App.modules.clans.system.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let userb = Text.toId(params[0]);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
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
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if ((App.modules.clans.system.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (App.modules.clans.system.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!App.modules.clans.system.addSubLeader(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era sub-lider de su clan.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display1 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido nombrado <b>Sub-Líder</b> de <b>" + clanUser + "</b>.</center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display1, this.room);
            let display2 = App.modules.clans.system.nameColor(this.byIdent.name, true) + " te ha nombrado <b>Sub-Líder</b> de <b>" + clanTarget + "</b>.<br>Utiliza el comando " + this.token + "clanshelp para obtener más información.";
            this.send('/pminfobox ' + params[0] + ',' + display2, this.room);
        }
    },

    oficial: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "official member");
        }
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        let clanTarget = App.modules.clans.system.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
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
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if ((App.modules.clans.system.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (App.modules.clans.system.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!App.modules.clans.system.addOficial(params[0])) {
            this.restrictReply("El usuario no existe, no pertenece a ningún clan o ya era oficial de su clan.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display1 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido nombrado <b>Oficial</b> de <b>" + clanUser + "</b>.</center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display1, this.room);
            let display2 = App.modules.clans.system.nameColor(this.byIdent.name, true) + " te ha nombrado <b>Oficial</b> de <b>" + clanTarget + "</b>.<br>Utiliza el comando " + this.token + "clanshelp para obtener más información.";
            this.send('/pminfobox ' + params[0] + ',' + display2, this.room);
        }
    },

    deauth: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let permisionClan = null;
        let params = this.arg.split(',');
        if (!params) {
            return this.restrictReply("Usage: " + this.token + "deauth member");
        }
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        let clanTarget = App.modules.clans.system.findClanFromMember(params[0]);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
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
            let perminsionValue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if ((App.modules.clans.system.authMember(clanId, userId) > 2 && !this.can('modify', this.room)) || (App.modules.clans.system.authMember(clanId, userId) === 2 && perminsionValue < 3 && !this.can('modify', this.room))) return null;
        }
        if (!App.modules.clans.system.deleteLeader(params[0])) {
            if (!App.modules.clans.system.deleteOficial(params[0])) {
                this.restrictReply("El usuario no poseía ninguna autoridad dentro del clan.");
            } else {
                App.modules.clans.system.save();
                App.logCommandAction(this);
                let display1 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido degradado de rango en <b>" + clanTarget + "</b>.</center>";
                this.send('/pminfobox ' + this.byIdent.id + ',' + display1, this.room);
                if (userData !== null) {
                    let display2 = "<center><font color=#EE4422><b>Has sido degradado de rango en " + clanTarget + " por " + App.modules.clans.system.nameColor(this.byIdent.name) + ".</b></font></center>";
                    this.send('/pminfobox ' + params[0] + ',' + display2, this.room);
                }
            }
        } else {
            let oficialDemote = App.modules.clans.system.deleteOficial(params[0]);
            App.modules.clans.system.save();
            App.logCommandAction(this);
            let display3 = "<center>" + App.modules.clans.system.nameColor(userData.name, true) + " ha sido degradado de rango en <b>" + clanTarget + "</b>.</center>";
            this.send('/pminfobox ' + this.byIdent.id + ',' + display3, this.room);
            if (userData !== null) {
                let display4 = "<center><font color=#EE4422><b>Has sido degradado de rango en " + clanTarget + " por " + App.modules.clans.system.nameColor(this.byIdent.name) + ".</b></font></center>";
                this.send('/pminfobox ' + params[0] + ',' + display4, this.room);
            }
        }
    },

    lema: function (App) {
        let permisionClan = null;
        let target = this.arg.trim();
        if (!target) return this.restrictReply("Debes especificar un lema o descripción.");
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionvalue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if (perminsionvalue === 3) permisionClan = true;
            if (!permisionClan && !this.can('modify', this.room)) return null;
        } else {
            return null;
        }
        let claninfo = App.modules.clans.system.getElementalData(clanUser);
        if (!App.modules.clans.system.setLema(clanUser, target)) {
            this.restrictReply("El lema es mayor de 20 caracteres.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.restrictReply("Un nuevo lema para " + clanUser + " ha sido establecido por " + this.byIdent.name + ".");
        }
    },

    logo: function (App) {
        let permisionClan = null;
        let target = this.arg.trim();
        if (!target) return this.restrictReply("Debes especificar un logo.");
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionvalue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if (perminsionvalue === 3) permisionClan = true;
            if (!permisionClan && !this.can('modify', this.room)) return null;
        } else {
            return null;
        }
        let claninfo = App.modules.clans.system.getElementalData(clanUser);
        if (!App.modules.clans.system.setLogo(clanUser, target)) {
            this.restrictReply("El logo es mayor de 120 caracteres.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.restrictReply("Un nuevo logo para " + clanUser + " ha sido establecido por " + this.byIdent.name + ".");
        }
    },

    call: function (App) {
        let permisionClan = null;
        if (Date.now() - currenttime[2] < CLAN_COOLDOWN) return this.errorReply("Solo usar este comando cada 3 minutos.");
        let target = this.arg.trim();
        let clanUser = App.modules.clans.system.findClanFromMember(this.byIdent.name);
        if (clanUser) {
            let clanUserid = Text.toId(clanUser);
            let iduserwrit = Text.toId(this.byIdent.name);
            let perminsionvalue = App.modules.clans.system.authMember(clanUserid, iduserwrit);
            if (perminsionvalue === 2 || perminsionvalue === 3) permisionClan = true;
            if (!permisionClan && !this.can('modify', this.room)) return null;
        } else {
            return null;
        }
        let claninfo = App.modules.clans.system.getElementalData(clanUser);
        let clanMembers = App.modules.clans.system.getMembers(clanUser);
        let targetUser;
        for (let i = 0; i < clanMembers.length; ++i) {
            targetUser = App.userdata.getLastSeen(clanMembers[i]);
            if (targetUser !== null) {
                let ident = Text.toId(targetUser.name);
                let display = "(Mensaje de " + App.modules.clans.system.nameColor(this.byIdent.name) + "): " + target;
                this.send('/pminfobox ' + ident + ',' + display, this.room);
            }
        }
        currenttime[2] = Date.now();
        this.restrictReply("Has enviado un mensaje a todos los miembros del clan.");
        let display = this.byIdent.name + " ha enviado un mensaje a todos los miembros de " + clanUser + ".";
        this.send('/modnote ' + display, this.room);
    },

    createclan: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let target = this.arg.toLowerCase().trim();
        if (target.length < 2) {
            this.reply("El nombre asignado para el clan es demasiado corto.");
        } else {
            if (!App.modules.clans.system.clancreate(target)) {
                this.reply("No se pudo crear el clan. Es posible que ya exista otro con el mismo nombre.");
            } else {
                App.modules.clans.system.save();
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
        if (!App.modules.clans.system.clandelete(target)) {
            this.reply("No se pudo eliminar el clan. Es posible que no exista.");
        } else {
            App.modules.clans.system.save();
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

        if (!App.modules.clans.system.addMember(params[0], params[1])) {
            this.reply("No se pudo añadir al usuario. Es posible que no este disponible o este en otro clan.");
        } else {
            App.modules.clans.system.save();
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
        if (!App.modules.clans.system.removeMember(params[0], params[1])) {
            this.reply("No se pudo remover al usuario. Es posible que no este disponible o ya haya sido removido del clan.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("El usuario " + userData.name + " ha sido removido correctamente del clan.");
        }
    },

    setname: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "setname clan, titulo");

        if (!App.modules.clans.system.setCompname(params[0], params[1])) {
            this.reply("El clan no existe o el título es mayor de 80 caracteres.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("El nuevo nombre para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlema: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "lema clan, lema");

        if (!App.modules.clans.system.setLema(params[0], params[1])) {
            this.reply("El clan no existe o el lema es mayor de 80 caracteres.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("El nuevo lema para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setlogo: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 2) return this.reply("Usage: " + this.token + "logo clan, imagen");

        if (!App.modules.clans.system.setLogo(params[0], params[1])) {
            this.reply("El clan no existe o el link del logo es mayor de 120 caracteres.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("El nuevo logo para " + params[0] + " ha sido establecido con éxito.");
        }
    },

    setgxe: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.reply("Usage: " + this.token + "setgxe clan, wins, losses, ties");

        if (!App.modules.clans.system.setGxe(params[0], params[1], params[2], params[3])) {
            this.reply("El clan no existe o el valor no es válido.");
        } else {
            App.modules.clans.system.save();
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

        if (!App.modules.clans.system.setRanking(params[0], params[1])) {
            this.reply("El clan no existe o el valor no es válido.");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("La puntación para " + params[0] + " ha sido establecida con éxito.");
            let display = "Puntación para " + params[0] + " establecido por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    setmedal: function (App) {
        if (!this.can('modify', this.room)) return this.replyAccessDenied('modify');
        let params = this.arg.split(',');
        if (!params || params.length !== 4) return this.reply("Usage: " + this.token + "setmedal clan, id, imagen, descripción");

        if (!App.modules.clans.system.addMedal(params[0], params[1], params[2], params[3])) {
            this.reply("El clan no existe o alguno de los datos no es correcto");
        } else {
            App.modules.clans.system.save();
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

        if (!App.modules.clans.system.deleteMedal(params[0], params[1])) {
            this.reply("El clan no existe o no podeía dicha medalla");
        } else {
            App.modules.clans.system.save();
            App.logCommandAction(this);
            this.reply("Has quitado una medalla a " + params[0] + ".");
            let display = "Medalla para " + params[0] + " quitada por " + this.byIdent.name + ".";
            this.send('/modnote ' + display, this.room);
        }
    },

    resetclanranking: function (App) {
        if (!this.can('alter', this.room)) return this.replyAccessDenied('alter');
        App.modules.clans.system.resetClansRank();
        App.modules.clans.system.save();
        App.logCommandAction(this);
        this.restrictReply(this.byIdent.name + " ha reiniciado el Ranking de Clanes.");
        let display = "Ranking de Clanes reiniciado por " + this.byIdent.name + ".";
        this.send('/modnote ' + display, this.room);
    },
};
