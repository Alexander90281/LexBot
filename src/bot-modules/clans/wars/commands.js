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
const botname = 'phbot';
const mainroom = 'hispano';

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
                if (params.length < 7) return this.errorReply("Usage: " + this.token + "war new, [total/lineups], [tier/multitier], [players], [clanA], [clanB], [room/groupchat]");
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (Object.keys(wars.wars).length > 2) return this.errorReply("No se pueden crear mas de 3 guerras al mismo tiempo.");
                let roomType = params[6].trim();
                if (roomType !== 'groupchat' && roomType !== 'room') return this.errorReply("La sala para guerra no esta valida. Debe ser room o groupchat.");
                if (wars.getTourData(roomId) && roomType !== 'groupchat') return this.errorReply("Ya había una guerra en esta sala.");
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
                let dataClanA = clan.getProfile(params[4]);
                let dataClanB = clan.getProfile(params[5]);
                params[4] = clan.getClanName(params[4]);
                params[5] = clan.getClanName(params[5]);
                if (roomType === 'groupchat') {
                    switch (Text.toId(params[1])) {
                        case 'standard':
                            let gcname = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname, this.room);
                            let roomName = 'groupchat-' + mainroom + '-' + Text.toId(gcname);
                            wars.newTeamTour(roomName, 'standard', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display1 = this.byIdent.name + " ha iniciado una Guerra Standard entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " de Tier " + format + ".";
                            this.send("/modnote " + display1, this.room);
                            let display2 = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><br><hr><center><font size="3"><b>¡Ha iniciado una Guerra entre <font color="#048000">' + Text.escapeHTML(dataClanA.compname) + '</font> y <font color="#048000">' + Text.escapeHTML(dataClanB.compname) + '</font>!</b></font><br><br><font color="#048000" size="3"><b>' + Text.escapeHTML(params[4]) + '</b></font>&nbsp;&nbsp;&nbsp;&nbsp;<img width="100" height="100" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;<font style="font-family: &quot;times&quot; , serif" size="4">vs</font>&nbsp;&nbsp;&nbsp;&nbsp;<img width="100" height="100" src="' + encodeURI(dataClanB.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;<font color="#048000" size="3"><b>' + Text.escapeHTML(params[5]) + '</b></font><br><br><br></center><center><b><font color="#048000">Host:</font></b> ' + this.byIdent.name + '<b> | <font color="#048000">Formato:</font></b> ' + format + '<b> | <font color="#048000">Modo:</font></b> Standard<b> | <font color="#048000">Jugadores:</font></b> ' + size + ' vs ' + size + '</center><br><br><center>';
                            display2 += '<font style="font-family: &quot;times&quot; , serif" size="3">Para unirte, escribe <code>' + this.token + 'war join</code> en la sala. Para mas información sobre las guerras <code>' + this.token + 'warhelp</code> y para las reglas usa <code>' + this.token + 'warrules</code></font></center><hr><br></div>';
                            this.send("/adduhtml " + botname + "," + display2, roomName);
                            let announ1 = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><font size="4" color="green"><b> ¡Ha iniciado una Guerra entre ' + Text.escapeHTML(params[4]) + ' y ' + Text.escapeHTML(params[5]) + '!</b></font><br><br><b>Si deseas ver esta guerra o unirte a la sala de la guerra usa el comando:</b> <code>,war room, ' + Text.escapeHTML(params[4]) + 'vs' + Text.escapeHTML(params[5]) + '</code><br><b><font color="blueviolet">Jugadores por clan:</font></b> ' + size + '<br><font color="blue"><b>FORMATO:</b></font> ' + format + '<hr></div>';
                            this.send("/adduhtml " + botname + "," + announ1, this.room);
                            break;
                        case 'total':
                            let gcname1 = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname1, this.room);
                            let roomName1 = 'groupchat-' + mainroom + '-' + Text.toId(gcname1);
                            wars.newTeamTour(roomName1, 'total', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display3 = this.byIdent.name + " ha iniciado una Guerra Total entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                            this.send("/modnote " + display3, this.room);
                            let display4 = '<br><div style="background-size: 100% 100%; box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;"><hr><center>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3"><b>' + Text.escapeHTML(params[4]) + '</b></font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b><font size=3>vs</font></b>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3"><b>' + Text.escapeHTML(params[5]) + '</b></font> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><b><br><li>Formato</b>: ' + format + '<b><br><li>Modo</b>: Total<b><br><li>Jugadores</b>: ' + size + ' vs ' + size + '<b><br><li>Para unirse</b>: <code><b>' + this.token + 'war join</b></code></ul><details><p><summary><b>Detalles de Guerra</b></summary><ol><li>Recuerda que debes mantener tu nombre durante toda la guerra.</li><li>Los comandos y normas de guerra están disponibles en <code><b>' + this.token + 'clanshelp</b></code>.</li><li>El Sistema de Clanes de Pokémon Hispano se encuentra en fase de desarrollo y por tanto es posible que existan bugs. Estos deben ser reportados a <b><font color=#a631ba>AlfaStorm</font></b>, <b><font color=#168be3>n128</font></b> o <b><font color=#b24a58>Neon</font></b>.</li></ol></details><br></div><br>';
                            this.send("/adduhtml " + botname + "," + display4, roomName1);
                            let announ2 = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=2><b>¡Ha iniciado una Guerra de Clanes!</b></font></center><hr><center><h3><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><br><li><b>Formato</b>: ' + format + '<br><li><b>Modo</b>: Total<br><b><li>Jugadores</b>: ' + size + ' vs ' + size + '</li></ul>Para participar o entrar como espectador, haz click en el siguiente botón: <a href="/' + roomName1 + '"><button><b>Join</b></button></a><br><br></div><br>';
                            this.send("/adduhtml " + botname + "," + announ2, this.room);
                            break;
                        case 'lineups':
                            if (params.length < 9) return this.reply("Usage: " + this.token + "war new, lineups, multitier, [tamano], [clanA], [clanB], [capitanA], [capitanB], [room/groupchat]");
                            let gcname2 = params[4] + 'vs' + params[5];
                            this.send("/subroomgroupchat " + gcname2, this.room);
                            let roomName2 = 'groupchat-' + mainroom + '-' + Text.toId(gcname2);
                            let targetClan;
                            let userCapA = App.userdata.getLastSeen(params[6]);
                            if (!userCapA || userCapA === null) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no está disponible.");
                            targetClan = clan.findClanFromMember(userCapA.name);
                            if (Text.toId(targetClan) !== Text.toId(params[4])) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no pertenece al clan del que se le asigna capitan.");
                            let userCapB = App.userdata.getLastSeen(params[7]);
                            if (!userCapB || userCapB === null) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no está disponible.");
                            targetClan = clan.findClanFromMember(userCapB.name);
                            if (Text.toId(targetClan) !== Text.toId(params[5])) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no pertenece al clan del que se le asigna capitan.");
                            wars.newTeamTour(roomName2, 'lineups', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), userCapA.name, userCapB.name);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display5 = this.byIdent.name + " ha iniciado una Guerra Clásica entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                            this.send("/modnote " + display5, this.room);
                            let display6 = '<br><div style="background-size: 100% 100%; box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;"><hr><center>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3"><b>' + Text.escapeHTML(params[4]) + '</b></font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b><font size=3>vs</font></b>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3"><b>' + Text.escapeHTML(params[5]) + '</b></font> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><b><br><li>Formato</b>: MultiTier<b><br><li>Modo</b>: Clásica<b><br><li>Jugadores</b>: ' + size + ' vs ' + size + '<b><br><li>Capitanes</b>: (<b><font color=green>' + Text.escapeHTML(params[4]) + '</font></b>) <b>' + clan.nameColor(userCapA.name) + '</b>, (<b><font color=green>' + Text.escapeHTML(params[5]) + '</font></b>) <b>' + clan.nameColor(userCapB.name) + '</b><b><br><li>Alineaciones</b>: <code><b>' + this.token + 'war reg, Miembro 1, Miembro 2, Miembro 3, ...</b></code></ul><details><p><summary><b>Detalles de Guerra</b></summary><ol><li>Recuerda que debes mantener tu nombre durante toda la guerra.<li>La alineación debe ser registrada por los capitanes según el orden de Tiers a decidir. Ejemplo: Miembro 1 jugara SS OU, Miembro 2 jugara SS UU, Miembro 3 jugara SS Ubers. (<small>¡NO SE DEBE ESPECIFICAR TIER EN EL COMANDO, ESTAS DEBEN COINCIDIR EN ORDEN CON LA ALINEACIÓN DE JUGADORES REGISTRADOS DE AMBOS CLANES!</small>)</li><li>Los comandos y normas de guerra están disponibles en <code><b>' + this.token + 'clanshelp</b></code>.</li><li>El Sistema de Clanes de Pokémon Hispano se encuentra en fase de desarrollo y por tanto es posible que existan bugs. Estos deben ser reportados a <b><font color=#a631ba>AlfaStorm</font></b>, <b><font color=#168be3>n128</font></b> o <b><font color=#b24a58>Neon</font></b>.</li></ol></details><br></div><br>';                            
                            this.send("/adduhtml " + botname + "," + display6, roomName2);
                            let announ3 = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><font size=2><b>¡Ha iniciado una Guerra de Clanes!</b></font></center><hr><center><h3><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><br><li><b>Formato</b>: MultiTier<br><li><b>Modo</b>: Clásica<br><b><li>Jugadores</b>: ' + size + ' vs ' + size + '</ul></li>Para participar o entrar como espectador, haz click en el siguiente botón: <a href="/' + roomName2 + '"><button><b>Join</b></button></a><br><br></div><br>';
                            this.send("/adduhtml " + botname + "," + announ3, this.room);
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
                            let display1 = this.byIdent.name + " ha iniciado una Guerra Standard entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " de Tier " + format + ".";
                            this.send("/modnote " + display1, this.room);
                            let display2 = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><br><hr><center><font size="3"><b>¡Ha iniciado una Guerra entre <font color="#048000">' + Text.escapeHTML(dataClanA.compname) + '</font> y <font color="#048000">' + Text.escapeHTML(dataClanB.compname) + '</font>!</b></font><br><br><font color="#048000" size="3"><b>' + Text.escapeHTML(params[4]) + '</b></font>&nbsp;&nbsp;&nbsp;&nbsp;<img width="100" height="100" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;<font style="font-family: &quot;times&quot; , serif" size="4">vs</font>&nbsp;&nbsp;&nbsp;&nbsp;<img width="100" height="100" src="' + encodeURI(dataClanB.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;<font color="#048000" size="3"><b>' + Text.escapeHTML(params[5]) + '</b></font><br><br><br></center><center><b><font color="#048000">Host:</font></b> ' + this.byIdent.name + '<b> | <font color="#048000">Formato:</font></b> ' + format + '<b> | <font color="#048000">Modo:</font></b> Standard<b> | <font color="#048000">Jugadores:</font></b> ' + size + ' vs ' + size + '</center><br><br><center>';
                            display2 += '<font style="font-family: &quot;times&quot; , serif" size="3">Para unirte, escribe <code>' + this.token + 'war join</code> en la sala. Para mas información sobre las guerras <code>' + this.token + 'warhelp</code> y para las reglas usa <code>' + this.token + 'warrules</code></font></center><hr><br></div>';
                            this.send("/adduhtml " + botname + "," + display2, this.room);
                            /*let announ1 = '<div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><font size="4" color="green"><b> ¡Ha iniciado una Guerra entre ' + Text.escapeHTML(params[4]) + ' y ' + Text.escapeHTML(params[5]) + '!</b></font><br><br><b>Si deseas ver esta guerra o unirte a la sala de la guerra usa el comando:</b> <code>,war room, ' + Text.escapeHTML(params[4]) + 'vs' + Text.escapeHTML(params[5]) + '</code><br><b><font color="blueviolet">Jugadores por clan:</font></b> ' + size + '<br><font color="blue"><b>FORMATO:</b></font> ' + format + '<hr></div>';
                            this.send("/adduhtml " + botname + "," + announ1, this.room);*/
                            break;
                        case 'total':
                            wars.newTeamTour(this.room, 'total', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType));
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display3 = this.byIdent.name + " ha iniciado una Guerra Total entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                            this.send("/modnote " + display3, this.room);
                            let display4 = '<br><div style="background-size: 100% 100%; box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;"><hr><center><font size=2><b>¡Ha iniciado una Guerra de Clanes!</b></font></center><hr><center><h3><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><b><br><li>Formato</b>: ' + format + '<b><br><li>Modo</b>: Total<b><br><li>Jugadores</b>: ' + size + ' vs ' + size + '<b><br><li>Para unirse</b>: <code><b>' + this.token + 'war join</b></code></ul><details><p><summary><b>Detalles de Guerra</b></summary><ol><li>Recuerda que debes mantener tu nombre durante toda la guerra.</li><li>Los comandos y normas de guerra están disponibles en <code><b>' + this.token + 'clanshelp</b></code>.</li><li>El Sistema de Clanes de Pokémon Hispano se encuentra en fase de desarrollo y por tanto es posible que existan bugs. Estos deben ser reportados a <b><font color=#a631ba>AlfaStorm</font></b>, <b><font color=#168be3>n128</font></b> o <b><font color=#b24a58>Neon</font></b>.</li></ol></details><br></div><br>';
                            this.send('/adduhtml ' + botname + ',' + display4, this.room);
                            /*let announ2 = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>¡Ha iniciado una Guerra!<br><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: ' + this.byIdent.name + '<br><li><b>Formato</b>: ' + format + '<br><li><b>Modo</b>: Total<br><b><li>Jugadores</b>: ' + size + ' vs ' + size + '</li></ul>Para participar o entrar como espectador, haz click en el siguiente botón: <a href="/' + roomName1 + '"><button><b>Join</b></button></a><br><br></div><br>';
                            this.send("/adduhtml " + botname + "," + announ2, this.room);*/
                            break;
                        case 'lineups':
                            if (params.length < 9) return this.reply("Usage: " + this.token + "war new, lineups, multitier, [tamano], [clanA], [clanB], [capitanA], [capitanB], [room/groupchat]");
                            let targetClan;
                            let userCapA = App.userdata.getLastSeen(params[6]);
                            if (!userCapA || userCapA === null) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no está disponible.");
                            targetClan = clan.findClanFromMember(userCapA.name);
                            if (Text.toId(targetClan) !== Text.toId(params[4])) return this.reply("El usuario " + Text.escapeHTML(params[6]) + " no pertenece al clan del que se le asigna capitan.");
                            let userCapB = App.userdata.getLastSeen(params[7]);
                            if (!userCapB || userCapB === null) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no está disponible.");
                            targetClan = clan.findClanFromMember(userCapB.name);
                            if (Text.toId(targetClan) !== Text.toId(params[5])) return this.reply("El usuario " + Text.escapeHTML(params[7]) + " no pertenece al clan del que se le asigna capitan.");
                            wars.newTeamTour(this.room, 'lineups', format, size, Text.escapeHTML(params[4]), Text.escapeHTML(params[5]), Text.escapeHTML(roomType), userCapA.name, userCapB.name);
                            wars.writeWarData();
                            App.logCommandAction(this);
                            let display5 = this.byIdent.name + " ha iniciado una Guerra Clásica entre " + Text.toId(params[4]) + " y " + Text.toId(params[5]) + " en " + format + ".";
                            this.send("/modnote " + display5, this.room);
                            let display6 = '<br><div style="background-size: 100% 100%; box-sizing: border-box; min-height: 150px; padding: 10px 20px; border-radius: 8px; box-shadow: inset 0 0 20px 5px rgba(0, 0, 0, .2), 0 0 0 1px rgba(0, 0, 0, .35); border: 1px dashed #555; position: relative; overflow-y: hidden;"><hr><center><font size=2><b>¡Ha iniciado una Guerra de Clanes!</b></font></center><hr><center><h3><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: <b>' + clan.nameColor(this.byIdent.name) + '</b><b><br><li>Formato</b>: MultiTier<b><br><li>Modo</b>: Clásica<b><br><li>Jugadores</b>: ' + size + ' vs ' + size + '<b><br><li>Capitanes</b>: (<b><font color=green>' + Text.escapeHTML(params[4]) + '</font></b>) <b>' + clan.nameColor(userCapA.name) + '</b>, (<b><font color=green>' + Text.escapeHTML(params[5]) + '</font></b>) <b>' + clan.nameColor(userCapB.name) + '</b><b><br><li>Alineaciones</b>: <code><b>' + this.token + 'war reg, Miembro 1, Miembro 2, Miembro 3, ...</b></code></ul><details><p><summary><b>Detalles de Guerra</b></summary><ol><li>Recuerda que debes mantener tu nombre durante toda la guerra.<li>La alineación debe ser registrada por los capitanes según el orden de Tiers a decidir. Ejemplo: Miembro 1 jugara SS OU, Miembro 2 jugara SS UU, Miembro 3 jugara SS Ubers. (<small>¡NO SE DEBE ESPECIFICAR TIER EN EL COMANDO, ESTAS DEBEN COINCIDIR EN ORDEN CON LA ALINEACIÓN DE JUGADORES REGISTRADOS DE AMBOS CLANES!</small>)</li><li>Los comandos y normas de guerra están disponibles en <code><b>' + this.token + 'clanshelp</b></code>.</li><li>El Sistema de Clanes de Pokémon Hispano se encuentra en fase de desarrollo y por tanto es posible que existan bugs. Estos deben ser reportados a <b><font color=#a631ba>AlfaStorm</font></b>, <b><font color=#168be3>n128</font></b> o <b><font color=#b24a58>Neon</font></b>.</li></ol></details><br></div><br>';
                            this.send("/adduhtml " + botname + "," + display6, this.room);
                            /*let announ3 = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>¡Ha iniciado una Guerra!<br><img width="80" height="80" src="' + encodeURI(dataClanA.logo) + '">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[4]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font size=3>vs</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<font color=green size="3">' + Text.escapeHTML(params[5]) + '</font>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<img width="80" height="80" src="' + encodeURI(dataClanB.logo) + '"></h3></center><hr><ul><li><b>Host</b>: ' + this.byIdent.name + '<br><li><b>Formato</b>: MultiTier<br><li><b>Modo</b>: Clásica<br><b><li>Jugadores</b>: ' + size + ' vs ' + size + '</ul></li>Para participar o entrar como espectador, haz click en el siguiente botón: <a href="/' + roomName2 + '"><button><b>Join</b></button></a><br><br></div><br>';
                            this.send("/adduhtml " + botname + "," + announ3, this.room);*/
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
                let display1 = this.byIdent.name + " ha cancelado la guerra entre " + Text.toId(tourData.teamA) + " y " + Text.toId(tourData.teamB) + ".";
                this.send("/modnote " + display1, this.room);
                let display2 = '<div class="broadcast-red"><strong>' + this.byIdent.name + ' ha cancelado la Guerra entre ' + tourData.teamA + ' y ' + tourData.teamB + '!</strong><br>Contacta a un miembro del Staff para volver a pedir otra Guerra.</div><br>';
                this.send('/adduhtml ' + botname + ',' + display2, this.room);
                if (wars.wars[Text.toId(roomId)].roomType === 'groupchat') this.send('/deletegroupchat', this.room);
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
                    this.send('/adduhtml ' + botname + ',' + view, this.room);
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
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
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
                if (Text.toId(this.byIdent.name) === Text.toId(tourData2.authB)) disp = ' <b>' + clan.nameColor(this.byIdent.name) + '</b> ha registrado la alineación para el clan <b>' + tourData2.teamB + '</b>.';
                this.send("/addhtmlbox " + disp, this.room);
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
                wars.startTeamTour(roomId);
                let view1 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + botname + ',' + view1, this.room);
                break;
            case 'size':
                let disp1;
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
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
                    this.send('/adduhtml ' + botname + ',' + view2, this.room);
                }
                break;
            case 'disqualify':
            case 'dq':
                if (params.length < 2) return this.reply("Usage: " + this.token + "war dq, [user]");
                if (!this.can('war', this.room)) return null;
                let tourData4 = wars.getTourData(roomId);
                if (!tourData4) return this.reply("No hay una guerra en curso en esta sala.");
                if (!wars.dqTeamTour(roomId, params[1], 'cmd')) return this.reply("No se pudo descalificar al usuario.");
                let userk = App.userdata.getLastSeen(params[1]);
                if (userk) userk = userk.name; else userk = Text.toId(params[1]);
                let display5 = '<b>' + clan.nameColor(userk) + '</b> fue descalificado por <b>' + clan.nameColor(this.byIdent.name) + '</b>.';
                this.send("/addhtmlbox " + display5, this.room);
                let view3 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + botname + ',' + view3, this.room);
                if (wars.isRoundEnded(roomId)) {
                    wars.autoEnd(roomId);
                    wars.writeWarData();
                }
                break;
            case 'replace':
                if (params.length < 3) return this.reply("Usage: " + this.token + "war replace, [userA], [userB]");
                let clanUser1 = clan.findClanFromMember(params[1]);
                if (!this.can('war', this.room)) return null;
                let clanReplace = clan.findClanFromMember(params[2]);
                if (Text.toId(clanUser1) !== Text.toId(clanReplace)) return this.reply("Al reemplazar en una guerra, ambos usuarios deben pertenecer al mismo clan");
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
                this.send("/addhtmlbox " + display6, this.room);
                let view4 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + botname + ',' + view4, this.room);
                break;
            case 'invalidate':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                if (params.length < 2) return this.reply("Usage: " + this.token + "war invalidate, [user1]");
                let tourData5 = wars.getTourData(roomId);
                if (!tourData5) return this.reply("No hay una guerra en curso en esta sala.");
                let matchupId = wars.findMatchup(roomId, params[1]);
                if (!wars.invalidate(roomId, matchupId)) return this.reply("No se pudo invalidar el resultado. Puede que aún no se haya establecido ningún resultado.");
                wars.invalidate(roomId, matchupId);
                wars.writeWarData();
                App.logCommandAction(this);
                let display7 = clan.nameColor(this.byIdent.name, true) + ' ha invalidado la batalla entre <b>' + clan.nameColor(tourData5.matchups[matchupId].from) + '</b> y <b>' + clan.nameColor(tourData5.matchups[matchupId].to) + '</b>.';
                this.send("/addhtmlbox " + display7, this.room);
                let view5 = wars.viewTourStatus(roomId);
                this.send('/adduhtml ' + botname + ',' + view5, this.room);
                break;
            case 'ronda':
            case 'round':
                if (!this.can('broadcast', this.room)) return this.replyAccessDenied('broadcast');
                let display8 = wars.viewTourStatus(roomId);
                return this.send('/adduhtml ' + botname + ',' + display8, this.room);
                break;
            case 'room':
            case 'invite':
                if (params.length < 2) return this.reply("Usage: " + this.token + "war room, [ClanA]vs[ClanB]");
                params[1] = params[1].trim();
                let invite = Text.toId(params[1]);
                let watch = wars.watchWar(params[1]);
                if (!watch) return this.pmReply("La guerra no existe o la escribiste mal.");
                this.send("/invite " + this.byIdent.id, watch);
                break;
            case 'members':
            case 'invitemembers':
                if (!this.can('war', this.room)) return this.replyAccessDenied('war');
                let tourData6 = wars.getTourData(roomId);
                if (!tourData6) return this.reply("No había ninguna guerra en esta sala.");
                if (wars.wars[Text.toId(roomId)].roomType === 'room') return this.reply("Este comando solo se puede usar en los groupchats.");
                if (params.length < 2) return this.reply("Usage: " + this.token + "war members, [Clan]");
                params[1] = params[1].trim();
                let group = Text.toId(params[1]);
                wars.inviteMembers(group, this.room);
                let display = 'Los miembros de <b>' + params[1] + '</b> han sido invitados a la sala por <b>' + clan.nameColor(this.byIdent.name) + '</b>.';
                this.send("/addhtmlbox " + display, this.room);
                break;
            case 'request':
                if (params.length < 6) return this.restrictReply("Uso: " + this.token + "war request, Total, Tier, Jugadores, Clan 1, Clan 2 (Debes enviar este comando por MP a PHBot para hacer efectiva la solicitud).");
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
                if (isNaN(size1) || size1 < 3) return this.pmReply("La cantidad de jugadores debe ser un number mas de 3.");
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
                let req = '<br><div style="background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><hr><center><h3>Solicitud para creación de Guerra enviada por ' + clan.nameColor(this.byIdent.name, true) + '</h3></center><hr>';
                if (params[1] === 'total') req += '<ul><li><b>Modo</b>: Total</li>';
                if (params[1] === 'lineups') req += '<ul><li><b>Modo</b>: Clásica</li>';
                req += '<li><b>Formato:</b> ' + format1 + '</li><li><b>Jugadores</b>: ' + size1 + '</li><li><b>Clanes:</b> ' + params[4] + ' y ' + params[5] + '</li>';
                if (params[1] === 'lineups') req += '<li><b>Capitanes:</b> (<font color=green><b>' + params[4] + '</b></font>) ' + clan.nameColor(nameA, true) + ' y (<font color=green><b>' + params[5] + '</b></font>) ' + clan.nameColor(nameB, true) + '</li>';
                req += '</ul><hr><div class="broadcast-red"><strong>Esta solicitud es solo visible para Driver (%) o superior!</strong><br>Los comandos para la creación de Guerras están disponibles en ,clanshelp.</div><hr></div><br>';
                this.send("/addrankuhtml %," + botname + "," + req, mainroom);
                this.pmReply("Tu solicitud fue enviada.");
                break;
            case 'clear':
            case 'reset':
                if (!this.isExcepted()) return;
                wars.resetWars();
                this.restrictReply(this.byIdent.name + " ha borrado todas la guerras del bot.");
                let display9 = "Datos de guerras reinicido por " + this.byIdent.name + ".";
                return this.send('/modnote ' + display9, this.room);
                break;
            default:
                this.reply("No se reconoce el comando. Quizás te pueda ayudar " + this.token + "warhelp.");
        }
    },
};
