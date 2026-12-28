/**
 * Commands File: .clansplay interactive window (Clanes Hispano)
 */

'use strict';

const Text = Tools('text');

const clanes = require('./clan.js');
const wars = require('../wars/war.js');
const boxes = require('./boxes.js');

const ROOM = 'hispano';
const PAGE_ID = 'Clanes Hispano';
const STAFF_RANKS = ['@', '#', '~'];
const CAPTAIN = 3;
const SUB_CAPTAIN = 2;
const MAX_POINTS = 10000000;

const ROLE_NAMES = { 3: 'Capitán', 2: 'Subcapitán', 1: 'Oficial', 0: 'Miembro' };

const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);
const esc = value => Text.escapeHTML(value);
// Commands and URLs keep their slashes literal inside attributes
const attr = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const cleanText = value => String(value || '').replace(/[\x00-\x1f\x7f<>|]/g, '').replace(/\s+/g, ' ').trim();
const isImageUrl = url => url.length <= 200 && /^https?:\/\/[^\s"'<>\\]+$/i.test(url);

class ActionError extends Error {}

function check(condition, message) {
    if (!condition) throw new ActionError(message);
}

function isStaff(App, userid) {
    let room = App.bot.rooms[ROOM];
    return !!room && has(room.users, userid) && STAFF_RANKS.includes(room.users[userid]);
}

function findClanId(userid) {
    return Object.keys(clanes.clans).find(id => has(clanes.clans[id].members, userid)) || null;
}

function roleIn(clanId, userid) {
    let clan = clanes.clans[clanId];
    if (!has(clan.members, userid)) return -1;
    if (has(clan.leaders, userid)) return CAPTAIN;
    if (has(clan.oficials, userid)) return clan.oficials[userid] === 2 ? SUB_CAPTAIN : 1;
    return 0;
}

/* Permissions of a user over a clan, computed on every action */
function access(App, userid, clanId) {
    let staff = isStaff(App, userid);
    let role = roleIn(clanId, userid);
    return { staff: staff, role: role, manage: staff || role >= SUB_CAPTAIN, lead: staff || role === CAPTAIN };
}

function getClan(value) {
    let id = Text.toId(value);
    check(has(clanes.clans, id), 'El clan no existe.');
    return id;
}

function getUser(value) {
    let id = Text.toId(value);
    check(id && id.length <= 18, 'Nombre de usuario no válido.');
    return id;
}

function userName(App, userid) {
    let data = App.userdata.getLastSeen(userid);
    return data && data.name ? data.name : userid;
}

function clanLabel(clanId) {
    return clanes.clans[clanId].compname || clanes.clans[clanId].name;
}

function checkNotInWar(clanId, userid) {
    let warId = wars.findClan(clanes.clans[clanId].name);
    if (!warId) return;
    // Read directly: getTourData() cannot resolve groupchat room ids
    let data = wars.wars[warId];
    check(userid && !has(data.teamAMembers, userid) && !has(data.teamBMembers, userid),
        userid ? 'No se puede sacar del clan a un participante de una guerra en curso.' : 'El clan está en una guerra.');
}

function manageClan(App, context, value) {
    let clanId = getClan(value);
    let perms = access(App, context.byIdent.id, clanId);
    check(perms.manage, 'No tienes permiso para gestionar ese clan.');
    return { clanId: clanId, clan: clanes.clans[clanId], perms: perms };
}

function requireStaff(App, context) {
    check(isStaff(App, context.byIdent.id), 'Solo el staff (@, #, ~) puede hacer eso.');
}

function save(App, context, staffNote) {
    clanes.writeClanData();
    App.logCommandAction(context);
    if (staffNote && isStaff(App, context.byIdent.id)) {
        context.send('/modnote ' + staffNote + ' (por ' + context.byIdent.name + ')', ROOM);
    }
}

/*
 * Actions: each returns { msg, view } and throws ActionError on failure
 */
const actions = {
    view: function (App, context, args) {
        return { view: manageClan(App, context, args[0]).clanId };
    },

    join: function (App, context, args) {
        let userid = context.byIdent.id;
        let clanId = getClan(args[0]);
        check(!findClanId(userid), 'Ya perteneces a un clan.');
        let pending = Object.keys(clanes.clans).find(id => has(clanes.clans[id].requests, userid));
        check(!pending, pending && 'Ya tienes una solicitud pendiente en ' + clanLabel(pending) + '. Cancélala primero.');
        clanes.clans[clanId].requests[userid] = 1;
        save(App, context);
        return { msg: 'Solicitud enviada a ' + clanLabel(clanId) + '.' };
    },

    cancel: function (App, context, args) {
        let clanId = getClan(args[0]);
        check(has(clanes.clans[clanId].requests, context.byIdent.id), 'No tienes una solicitud pendiente en ese clan.');
        delete clanes.clans[clanId].requests[context.byIdent.id];
        save(App, context);
        return { msg: 'Solicitud cancelada.' };
    },

    acceptinvite: function (App, context, args) {
        let clanId = getClan(args[0]);
        check(!findClanId(context.byIdent.id), 'Ya perteneces a un clan.');
        check(has(clanes.clans[clanId].invitations, context.byIdent.id), 'No tienes una invitación de ese clan.');
        check(clanes.aceptInvite(clanId, context.byIdent.id), 'No se pudo aceptar la invitación.');
        save(App, context);
        return { msg: 'Ahora eres miembro de ' + clanLabel(clanId) + '.' };
    },

    declineinvite: function (App, context, args) {
        let clanId = getClan(args[0]);
        check(has(clanes.clans[clanId].invitations, context.byIdent.id), 'No tienes una invitación de ese clan.');
        delete clanes.clans[clanId].invitations[context.byIdent.id];
        save(App, context);
        return { msg: 'Invitación rechazada.' };
    },

    leave: function (App, context) {
        let userid = context.byIdent.id;
        let clanId = findClanId(userid);
        check(clanId, 'No perteneces a ningún clan.');
        checkNotInWar(clanId, userid);
        clanes.removeMember(clanId, userid);
        save(App, context);
        return { msg: 'Has abandonado ' + clanLabel(clanId) + '.' };
    },

    accept: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan;
        let target = getUser(args[1]);
        check(has(clan.requests, target), 'Ese usuario no tiene una solicitud pendiente.');
        check(clanes.addMember(clanId, target), 'El usuario ya pertenece a un clan.');
        delete clan.invitations[target];
        save(App, context, 'Clanes: ' + target + ' aceptado en ' + clan.name);
        return { msg: userName(App, target) + ' se ha unido al clan.', view: clanId };
    },

    reject: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan;
        let target = getUser(args[1]);
        check(has(clan.requests, target), 'Ese usuario no tiene una solicitud pendiente.');
        delete clan.requests[target];
        save(App, context, 'Clanes: solicitud de ' + target + ' rechazada en ' + clan.name);
        return { msg: 'Solicitud rechazada.', view: clanId };
    },

    invite: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan;
        let target = getUser(args[1]);
        check(App.userdata.getLastSeen(target), 'El usuario no existe o no está disponible.');
        check(!findClanId(target), 'El usuario ya pertenece a un clan.');
        check(!has(clan.invitations, target), 'El usuario ya estaba invitado.');
        check(clanes.addInvite(clanId, target), 'No se pudo invitar al usuario.');
        save(App, context, 'Clanes: ' + target + ' invitado a ' + clan.name);
        context.sendPM(target, 'Te han invitado al clan ' + clanLabel(clanId) + '. Usa ' + commandToken(App) + 'clansplay para responder.');
        return { msg: 'Invitación enviada a ' + userName(App, target) + '.', view: clanId };
    },

    promote: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan, perms = managed.perms;
        let target = getUser(args[1]);
        check(perms.lead, 'Solo el capitán o el staff pueden nombrar subcapitanes.');
        let role = roleIn(clanId, target);
        check(role >= 0, 'El usuario no es miembro del clan.');
        check(role < SUB_CAPTAIN, 'El usuario ya es ' + ROLE_NAMES[role] + '.');
        clan.oficials[target] = 2;
        save(App, context, 'Clanes: ' + target + ' es subcapitán de ' + clan.name);
        return { msg: userName(App, target) + ' ahora es subcapitán.', view: clanId };
    },

    demote: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan, perms = managed.perms;
        let target = getUser(args[1]);
        check(perms.lead, 'Solo el capitán o el staff pueden quitar rangos.');
        let role = roleIn(clanId, target);
        check(role > 0, 'El usuario no tiene rango en el clan.');
        check(perms.staff || role < perms.role, 'No puedes degradar a otro capitán.');
        delete clan.leaders[target];
        delete clan.oficials[target];
        save(App, context, 'Clanes: ' + target + ' degradado en ' + clan.name);
        return { msg: userName(App, target) + ' ahora es miembro.', view: clanId };
    },

    kick: function (App, context, args) {
        let managed = manageClan(App, context, args[0]);
        let clanId = managed.clanId, clan = managed.clan, perms = managed.perms;
        let target = getUser(args[1]);
        let role = roleIn(clanId, target);
        check(role >= 0, 'El usuario no es miembro del clan.');
        check(perms.staff || role < perms.role, 'No puedes expulsar a alguien de tu mismo rango o superior.');
        checkNotInWar(clanId, target);
        clanes.removeMember(clanId, target);
        save(App, context, 'Clanes: ' + target + ' expulsado de ' + clan.name);
        return { msg: userName(App, target) + ' ha sido expulsado.', view: clanId };
    },

    add: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        let target = getUser(args[1]);
        check(clanes.addMember(clanId, target), 'El usuario ya pertenece a un clan.');
        save(App, context, 'Clanes: ' + target + ' añadido a ' + clanes.clans[clanId].name);
        return { msg: userName(App, target) + ' añadido al clan.', view: clanId };
    },

    captain: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        let target = getUser(args[1]);
        let current = findClanId(target);
        check(!current || current === clanId, 'El usuario pertenece a otro clan.');
        check(roleIn(clanId, target) !== CAPTAIN, 'El usuario ya es capitán.');
        if (!current) clanes.addMember(clanId, target);
        clanes.clanleader(clanId, target);
        save(App, context, 'Clanes: ' + target + ' es capitán de ' + clanes.clans[clanId].name);
        return { msg: userName(App, target) + ' ahora es capitán.', view: clanId };
    },

    points: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        let value = String(args[1] || '').trim();
        check(/^\d+$/.test(value) && Number(value) <= MAX_POINTS, 'La puntuación debe ser un número entero entre 0 y ' + MAX_POINTS + '.');
        clanes.setRanking(clanId, value);
        save(App, context, 'Clanes: puntuación de ' + clanes.clans[clanId].name + ' = ' + Number(value));
        return { msg: 'Puntuación actualizada.', view: clanId };
    },

    create: function (App, context, args) {
        requireStaff(App, context);
        let name = String(args[0] || '').trim();
        let id = Text.toId(name);
        let compname = cleanText(args[1]);
        let logo = String(args[2] || '').trim();
        let lema = cleanText(args.slice(3).join(','));
        check(/^[a-z0-9 ]{2,20}$/i.test(name) && id.length >= 2 && !(id in Object.prototype), 'Abreviatura no válida (2-20 letras o números).');
        check(!has(clanes.clans, id), 'Ya existe un clan con esa abreviatura.');
        check(compname.length >= 2 && compname.length <= 80, 'El nombre debe tener entre 2 y 80 caracteres.');
        check(!logo || isImageUrl(logo), 'El logo debe ser una URL http(s) válida (máx. 200).');
        check(lema.length <= 80, 'El lema no puede superar los 80 caracteres.');
        clanes.clancreate(name);
        clanes.setCompname(id, compname);
        if (logo) clanes.setLogo(id, logo);
        if (lema) clanes.setLema(id, lema);
        save(App, context, 'Clanes: clan ' + name + ' creado');
        return { msg: 'Clan ' + compname + ' creado.', view: id };
    },

    delete: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        if (Text.toId(args[1]) !== 'confirm') return { confirmDelete: clanId };
        checkNotInWar(clanId);
        let label = clanLabel(clanId);
        clanes.clandelete(clanId);
        clanes.writeWarLogData();
        save(App, context, 'Clanes: clan ' + clanId + ' eliminado');
        return { msg: 'Clan ' + label + ' eliminado.' };
    },

    publish: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        context.send('/addhtmlbox ' + boxes.infoBox(clanId, clanLabel(clanId)).replace(/[\r\n]/g, ''), ROOM);
        App.logCommandAction(context);
        return { msg: 'Ficha publicada en ' + ROOM + '.', view: clanId };
    },

    publishrank: function (App, context) {
        requireStaff(App, context);
        context.send('/addhtmlbox ' + boxes.rankingBox('rank', 'Ranking de Clanes por Prestigio').replace(/[\r\n]/g, ''), ROOM);
        App.logCommandAction(context);
        return { msg: 'Ranking publicado en ' + ROOM + '.' };
    },
};

/*
 * Rendering
 */
function commandToken(App) {
    return App.config.parser.tokens[0] || '.';
}

function makeUi(App) {
    let prefix = '/msg ' + Text.toId(App.bot.getBotNick()) + ', ' + commandToken(App) + 'clansplay';
    let command = parts => attr(prefix + (parts.length ? ' ' + parts.join(', ') : ''));
    return {
        button: (label, ...parts) => '<button class="button" name="send" value="' + command(parts) + '">' + label + '</button> ',
        form: (parts, fields, label) => '<form data-submitsend="' + command(parts) + '">' +
            fields.map(f => esc(f[1]) + ': <input name="' + f[0] + '" maxlength="' + f[2] + '" /> ').join('') +
            '<button class="button" type="submit">' + label + '</button></form>',
    };
}

function clanCard(clanId) {
    let clan = clanes.clans[clanId];
    let logo = String(clan.logo || '');
    return (isImageUrl(logo) ? '<img src="' + attr(logo) + '" width="40" height="40" /> ' : '') +
        '<b>' + esc(clanLabel(clanId)) + '</b> [' + esc(clan.name) + '] — <i>' + esc(clan.lema) + '</i><br />' +
        '<small>' + Object.keys(clan.members).length + ' miembros · ' + esc(clan.rating) + ' puntos · ' +
        esc(clan.wins) + 'V/' + esc(clan.losses) + 'D/' + esc(clan.draws) + 'E</small>';
}

function renderMembers(App, ui, clanId, perms) {
    let clan = clanes.clans[clanId];
    let members = Object.keys(clan.members).sort((a, b) => roleIn(clanId, b) - roleIn(clanId, a) || a.localeCompare(b));
    if (!members.length) return '<i>Sin miembros.</i><br />';
    return members.map(userid => {
        let role = roleIn(clanId, userid);
        let html = esc(userName(App, userid)) + ' <small>(' + ROLE_NAMES[role] + ')</small> ';
        if (perms) {
            if (perms.lead && role < SUB_CAPTAIN) html += ui.button('Subcapitán', 'promote', clanId, userid);
            if (perms.lead && role > 0 && (perms.staff || role < perms.role)) html += ui.button('Quitar rango', 'demote', clanId, userid);
            if (perms.staff && role !== CAPTAIN) html += ui.button('Capitán', 'captain', clanId, userid);
            if (perms.staff || role < perms.role) html += ui.button('Expulsar', 'kick', clanId, userid);
        }
        return html + '<br />';
    }).join('');
}

function renderManagement(App, ui, clanId, perms) {
    let clan = clanes.clans[clanId];
    let html = '<hr /><b>Gestión de ' + esc(clanLabel(clanId)) + '</b><br />' + clanCard(clanId) + '<br />';
    html += '<b>Solicitudes</b><br />';
    let requests = Object.keys(clan.requests);
    html += requests.length ? requests.map(userid => esc(userName(App, userid)) + ' ' +
        ui.button('Aceptar', 'accept', clanId, userid) + ui.button('Rechazar', 'reject', clanId, userid) + '<br />').join('') :
        '<i>No hay solicitudes pendientes.</i><br />';
    let invitations = Object.keys(clan.invitations);
    if (invitations.length) html += '<small>Invitados: ' + invitations.map(esc).join(', ') + '</small><br />';
    html += ui.form(['invite', clanId, '{user}'], [['user', 'Invitar usuario', 18]], 'Invitar');
    html += '<b>Miembros</b><br />' + renderMembers(App, ui, clanId, perms);
    if (perms.staff) {
        html += ui.form(['add', clanId, '{user}'], [['user', 'Añadir miembro', 18]], 'Añadir');
        html += ui.form(['captain', clanId, '{user}'], [['user', 'Asignar capitán', 18]], 'Asignar');
        html += ui.form(['points', clanId, '{points}'], [['points', 'Puntuación', 8]], 'Guardar');
        html += ui.button('Publicar ficha', 'publish', clanId) + ui.button('Eliminar clan', 'delete', clanId);
    }
    return html;
}

function renderPage(App, context, result) {
    let ui = makeUi(App);
    let userid = context.byIdent.id;
    let staff = isStaff(App, userid);
    let html = '<div class="pad"><h2>Clanes Hispano</h2>';
    if (result.msg) {
        html += '<div class="' + (result.error ? 'message-error' : 'broadcast-green') + '">' +
            (result.error ? 'Error: ' : '') + esc(result.msg) + '</div>';
    }
    html += ui.button('Inicio');

    if (result.confirmDelete) {
        html += '<hr />¿Eliminar definitivamente <b>' + esc(clanLabel(result.confirmDelete)) + '</b>?<br />' +
            ui.button('Sí, eliminar', 'delete', result.confirmDelete, 'confirm') + ui.button('Cancelar', 'view', result.confirmDelete);
    } else if (result.view && has(clanes.clans, result.view) && access(App, userid, result.view).manage) {
        html += renderManagement(App, ui, result.view, access(App, userid, result.view));
    } else {
        html += renderHome(App, ui, userid, staff);
    }
    return (html + '</div>').replace(/[\r\n]/g, '');
}

function renderHome(App, ui, userid, staff) {
    let html = '';
    let ownId = findClanId(userid);
    let clanIds = Object.keys(clanes.clans).sort((a, b) => clanes.clans[b].rating - clanes.clans[a].rating);
    let pending = clanIds.filter(id => has(clanes.clans[id].requests, userid));
    if (ownId) {
        let perms = access(App, userid, ownId);
        html += '<hr /><b>Tu clan</b> (' + ROLE_NAMES[perms.role] + ') ' + ui.button('Salir del clan', 'leave') + '<br />';
        if (perms.role >= SUB_CAPTAIN) {
            html += renderManagement(App, ui, ownId, perms);
        } else {
            html += clanCard(ownId) + '<details><summary>Miembros</summary>' + renderMembers(App, ui, ownId) + '</details>';
        }
    } else {
        clanIds.filter(id => has(clanes.clans[id].invitations, userid)).forEach(id => {
            html += '<br />Invitación de <b>' + esc(clanLabel(id)) + '</b> ' +
                ui.button('Aceptar', 'acceptinvite', id) + ui.button('Rechazar', 'declineinvite', id);
        });
    }

    html += '<hr /><b>Clanes</b><br />';
    if (!clanIds.length) html += '<i>Todavía no hay clanes.</i><br />';
    clanIds.forEach(id => {
        html += clanCard(id) + '<br />';
        if (pending.includes(id)) {
            html += '<small>Solicitud pendiente</small> ' + ui.button('Cancelar solicitud', 'cancel', id);
        } else if (!ownId && !pending.length) {
            html += ui.button('Solicitar unirse', 'join', id);
        }
        if (staff) html += ui.button('Gestionar', 'view', id) + ui.button('Publicar ficha', 'publish', id);
        html += '<br />';
    });

    if (staff) {
        html += '<hr /><b>Staff</b> ' + ui.button('Publicar ranking', 'publishrank');
        html += ui.form(['create', '{abbr}', '{name}', '{logo}', '{lema}'], [
            ['abbr', 'Abreviatura', 20], ['name', 'Nombre (sin comas)', 80], ['logo', 'Logo URL', 200], ['lema', 'Lema', 80],
        ], 'Crear clan');
    }
    return html;
}

module.exports = {
    clansplay: function (App) {
        let args = this.arg.split(',').map(a => a.trim());
        let action = Text.toId(args.shift());
        let result = {};
        if (action) {
            try {
                check(has(actions, action), 'Acción desconocida.');
                result = actions[action](App, this, args);
            } catch (err) {
                if (!(err instanceof ActionError)) throw err;
                // Keep the user on the clan they were managing
                let clanId = Text.toId(args[0]);
                result = { msg: err.message, error: true, view: has(clanes.clans, clanId) ? clanId : null };
            }
        }
        if (result.view && result.view === findClanId(this.byIdent.id) && !isStaff(App, this.byIdent.id)) result.view = null;
        this.send('/sendhtmlpage ' + this.byIdent.id + ', ' + PAGE_ID + ', ' + renderPage(App, this, result), ROOM);
    },
};
