/**
 * Commands File: .clansplay interactive window (Clanes Hispano)
 */

'use strict';

const Text = Tools('text');

const clanes = require('./clan.js');
const wars = require('../wars/war.js');
const boxes = require('./boxes.js');
const sendPage = require('../send-page.js');
const normalizeHex = require('../../../tools/card-colors.js').normalizeHex;

const ROOM = 'hispano';
const PAGE_ID = 'clansplay';
const STAFF_RANKS = ['@', '#', '~'];
const CAPTAIN = 3;
const SUB_CAPTAIN = 2;
const MAX_POINTS = 10000000;
const PAGE_SIZE = 8;
const MY_MEMBERS_PAGE_SIZE = 24;

const ROLE_NAMES = { 3: 'Capitán', 2: 'Subcapitán', 1: 'Miembro', 0: 'Miembro' };

const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);
const esc = value => Text.escapeHTML(value);
// Commands and URLs keep their slashes literal inside attributes
const attr = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/[\r\n]/g, '');
const cleanText = value => String(value || '').replace(/[\x00-\x1f\x7f<>|]/g, '').replace(/\s+/g, ' ').trim();

function isImageUrl(url) {
    if (url.length > 200 || !/^https?:\/\/[^\s\x00-\x1f\x7f"'<>\\]+$/i.test(url)) return false;
    try {
        return !!new URL(url).hostname;
    } catch (err) {
        if (!(err instanceof TypeError)) throw err;
        return false;
    }
}

class ActionError extends Error {}

function check(condition, message) {
    if (!condition) throw new ActionError(message);
}

function isStaff(App, userid) {
    let room = App.bot.rooms[ROOM];
    return !!room && has(room.users, userid) && STAFF_RANKS.includes(room.users[userid]);
}

function findClanId(userid) {
    return Object.keys(clanes.clans).find(id => has((clanes.clans[id] || {}).members, userid)) || null;
}

function roleIn(clanId, userid) {
    let clan = clanes.clans[clanId];
    if (!clan || !has(clan.members, userid)) return -1;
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
    check(has(clanes.clans, id) && clanes.clans[id], 'El clan no existe.');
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
    let clan = clanes.clans[clanId] || {};
    return clan.compname || clan.name || clanId;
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
    if (staffNote) App.log(staffNote + ' (por ' + context.byIdent.name + ')');
}

/*
 * Actions: each returns { msg, view } and throws ActionError on failure
 */
const actions = {
    colors: function (App, context, args) {
        let clanId = getClan(args[0]);
        check(access(App, context.byIdent.id, clanId).lead, 'Solo el capitán o el staff pueden cambiar los colores.');
        check(args.length === 4, 'Indica los tres campos de color.');
        let primary = normalizeHex(args[1], '');
        let secondary = normalizeHex(args[2], '');
        let text = normalizeHex(args[3], '');
        check(primary && secondary && (!args[3] || text), 'Usa colores hexadecimales #RGB o #RRGGBB válidos.');
        let clan = clanes.clans[clanId];
        clan.primaryColor = primary;
        clan.secondaryColor = secondary;
        if (text) clan.textColor = text;
        else delete clan.textColor;
        save(App, context);
        return { msg: 'Colores actualizados.', view: 'my' };
    },

    clearcolors: function (App, context, args) {
        let clanId = getClan(args[0]);
        check(access(App, context.byIdent.id, clanId).lead, 'Solo el capitán o el staff pueden cambiar los colores.');
        let clan = clanes.clans[clanId];
        delete clan.primaryColor;
        delete clan.secondaryColor;
        delete clan.textColor;
        delete clan.cardColor;
        save(App, context);
        return { msg: 'Colores restablecidos.', view: 'my' };
    },

    view: function (App, context, args) {
        let view = Text.toId(args[0]);
        if (view === 'clan') return { view: 'manage', clanId: manageClan(App, context, args[1]).clanId, page: Number(args[2]) };
        if (['my', 'manage', 'clans', 'create'].includes(view)) return { view: view, page: Number(args[1]) };
        return { view: 'manage', clanId: manageClan(App, context, view).clanId };
    },

    join: function (App, context, args) {
        let userid = context.byIdent.id;
        let clanId = getClan(args[0]);
        check(!findClanId(userid), 'Ya perteneces a un clan.');
        let pending = Object.keys(clanes.clans).find(id => has((clanes.clans[id] || {}).requests, userid));
        check(!pending, pending && 'Ya tienes una solicitud pendiente en ' + clanLabel(pending) + '. Cancélala primero.');
        clanes.clans[clanId].requests[userid] = 1;
        save(App, context);
        return { msg: 'Solicitud enviada a ' + clanLabel(clanId) + '.' };
    },

    cancel: function (App, context, args) {
        check(!findClanId(context.byIdent.id), 'Ya perteneces a un clan.');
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
        check(!findClanId(context.byIdent.id), 'Ya perteneces a un clan.');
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

    logo: function (App, context, args) {
        requireStaff(App, context);
        let clanId = getClan(args[0]);
        let logo = args.slice(1).join(',').trim();
        check(isImageUrl(logo), 'El logo debe ser una URL http(s) válida (máx. 200).');
        clanes.setLogo(clanId, logo);
        save(App, context);
        return { msg: 'Logo actualizado.', view: 'manage', clanId: clanId };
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
        let clanId = manageClan(App, context, args[0]).clanId;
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
        tab: (label, active, view) => active ?
            '<button class="button" disabled><b>' + label + '</b></button> ' :
            '<button class="button" name="send" value="' + command(['view', view]) + '">' + label + '</button> ',
        form: (parts, fields, label) => '<form data-submitsend="' + command(parts) + '">' +
            fields.map(f => esc(f[1]) + ': <input name="' + f[0] + '" maxlength="' + f[2] + '" /> ').join('') +
            '<button class="button" type="submit">' + label + '</button></form>',
        colorForm: (clanId, colors) => '<form data-submitsend="' +
            command(['colors', clanId, '{primary}', '{secondary}', '{text}']) + '">' +
            'Primario hex: <input name="primary" maxlength="7" size="7" value="' + attr(colors.primary) + '"> ' +
            'Secundario hex: <input name="secondary" maxlength="7" size="7" value="' + attr(colors.secondary) + '"> ' +
            'Texto hex: <input name="text" maxlength="7" size="7" value="' + attr(colors.customText) + '"> ' +
            '<button type="submit" class="button">Guardar</button></form>',
        createForm: () => '<form data-submitsend="' + command(['create', '{abbr}', '{name}', '{logo}', '{lema}']) +
            '"><table><tr><td>Abreviatura</td><td><input name="abbr" maxlength="20" /></td></tr>' +
            '<tr><td>Nombre (sin comas)</td><td><input name="name" maxlength="80" /></td></tr>' +
            '<tr><td>Logo URL</td><td><input name="logo" maxlength="200" /></td></tr>' +
            '<tr><td>Lema</td><td><input name="lema" maxlength="80" /></td></tr>' +
            '<tr><td colspan="2"><button class="button" type="submit" style="width:100%">Crear clan</button></td></tr></table></form>',
    };
}

function colorEditor(ui, clanId) {
    let colors = boxes.colors(clanes.clans[clanId]);
    return '<table width="100%" cellspacing="0" cellpadding="3"><tr><td bgcolor="' + colors.primary +
        '"><font color="' + boxes.colors({ primaryColor: colors.primary, secondaryColor: colors.primary }).text +
        '">Vista previa primario</font></td><td bgcolor="' + colors.secondary + '"><font color="' +
        boxes.colors({ primaryColor: colors.secondary, secondaryColor: colors.secondary }).text +
        '">Vista previa secundario</font></td></tr></table>' + ui.colorForm(clanId, colors) +
        ui.button('Limpiar', 'clearcolors', clanId);
}

function pageIndex(page, count, pageSize = PAGE_SIZE) {
    return Math.max(0, Math.min(Number.isSafeInteger(page) ? page : 0, Math.max(0, Math.ceil(count / pageSize) - 1)));
}

function pageLinks(ui, page, count, pageSize, ...view) {
    let pages = Math.ceil(count / pageSize);
    if (pages <= 1) return '';
    return '<br />' + (page > 0 ? ui.button('Anterior', 'view', ...view, page - 1) : '') +
        'Página ' + (page + 1) + ' de ' + pages + ' ' +
        (page + 1 < pages ? ui.button('Siguiente', 'view', ...view, page + 1) : '') + '<br />';
}

function renderMembers(App, ui, clanId, perms, page, columns = false) {
    let clan = clanes.clans[clanId];
    let members = Object.keys(clan.members || {}).sort((a, b) =>
        (columns ? 0 : roleIn(clanId, b) - roleIn(clanId, a)) || a.localeCompare(b));
    if (!members.length) return '<i>Sin miembros.</i><br />';
    let pageSize = columns ? MY_MEMBERS_PAGE_SIZE : PAGE_SIZE;
    let pageMembers = members.slice(page * pageSize, (page + 1) * pageSize);
    let memberHtml = userid => {
        let role = roleIn(clanId, userid);
        let html = esc(userName(App, userid)) + ' <small>(' + ROLE_NAMES[role] + ')</small> ';
        if (perms) {
            if (perms.lead && role < SUB_CAPTAIN) html += ui.button('Subcapitán', 'promote', clanId, userid);
            if (perms.lead && role > 0 && (perms.staff || role < perms.role)) html += ui.button('Quitar rango', 'demote', clanId, userid);
            if (perms.staff && role !== CAPTAIN) html += ui.button('Capitán', 'captain', clanId, userid);
            if (perms.staff || role < perms.role) html += ui.button('Expulsar', 'kick', clanId, userid);
        }
        return html;
    };
    if (!columns) return pageMembers.map(userid => memberHtml(userid) + '<br />').join('');
    let rows = Math.ceil(pageMembers.length / 3);
    let table = '<table width="100%" cellspacing="0" cellpadding="2" style="border-collapse:collapse;font-size:12px;">';
    for (let row = 0; row < rows; row++) {
        table += '<tr>';
        for (let col = 0; col < 3; col++) {
            let userid = pageMembers[col * rows + row];
            table += '<td width="33%" valign="top" style="padding:2px 8px 2px 0;vertical-align:top;">' +
                (userid ? memberHtml(userid) : '&nbsp;') + '</td>';
        }
        table += '</tr>';
    }
    return table + '</table>';
}

function renderManagement(App, ui, clanId, perms, requestedPage) {
    let clan = clanes.clans[clanId];
    let requests = Object.keys(clan.requests || {});
    let invitations = Object.keys(clan.invitations || {});
    let count = Math.max(requests.length, invitations.length, Object.keys(clan.members || {}).length);
    let page = pageIndex(requestedPage, count);
    let range = items => items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    let html = '<hr /><b>Gestión de ' + esc(clanLabel(clanId)) + '</b><br />' + boxes.card(clanId) + '<br />';
    html += '<b>Solicitudes</b><br />';
    html += requests.length ? range(requests).map(userid => esc(userName(App, userid)) + ' ' +
        ui.button('Aceptar', 'accept', clanId, userid) + ui.button('Rechazar', 'reject', clanId, userid) + '<br />').join('') :
        '<i>No hay solicitudes pendientes.</i><br />';
    if (invitations.length) html += '<small>Invitados: ' + range(invitations).map(esc).join(', ') + '</small><br />';
    html += ui.form(['invite', clanId, '{user}'], [['user', 'Invitar usuario', 18]], 'Invitar');
    html += '<b>Miembros</b><br />' + renderMembers(App, ui, clanId, perms, page);
    html += pageLinks(ui, page, count, PAGE_SIZE, 'clan', clanId);
    if (perms.staff) {
        html += ui.form(['add', clanId, '{user}'], [['user', 'Añadir miembro', 18]], 'Añadir');
        html += ui.form(['captain', clanId, '{user}'], [['user', 'Asignar capitán', 18]], 'Asignar');
        html += ui.form(['points', clanId, '{points}'], [['points', 'Puntuación', 8]], 'Guardar');
        html += ui.form(['logo', clanId, '{logo}'], [['logo', 'Logo (URL)', 200]], 'Guardar logo');
        html += ui.button('Eliminar clan', 'delete', clanId);
    }
    html += ui.button('Publicar ficha', 'publish', clanId);
    return html;
}

function renderLineups(App, userid) {
    let html = '';
    for (let id of Object.keys(wars.wars)) {
        let war = wars.wars[id];
        if (war.type !== 'lineups' || war.tourRound ||
            (Text.toId(war.authA) !== userid && Text.toId(war.authB) !== userid)) continue;
        let room = war.room || (war.roomType === 'groupchat' ?
            'groupchat-' + Text.mainRoom(App) + '-' + id.slice(Text.toId('groupchat-' + Text.mainRoom(App) + '-').length) : id);
        let own = Text.toId(war.authA) === userid ? war.teamAMembers : war.teamBMembers;
        let fields = Array.from({ length: war.size }, (_, i) => '{p' + (i + 1) + '}');
        let command = '/msgroom ' + Text.toRoomid(Text.mainRoom(App)) + ', /botmsg ' +
            Text.toId(App.bot.getBotNick()) + ', ' + commandToken(App) + 'war reg, ' + Text.toRoomid(room) + ', ' + fields.join(', ');
        html += '<hr /><b>Registrar alineación: ' + esc(war.teamA) + ' vs ' + esc(war.teamB) + '</b><br />' +
            (Object.keys(own || {}).length ? 'Registrada (oculta). Puedes actualizarla antes de que inicie la guerra.<br />' : '') +
            'Ingresa los nombres de los usuarios en el orden establecido de las tiers.' +
            (war.tiers && war.tiers.length ? '<br /><b>Las tiers a jugarse son:</b> ' + esc(war.tiers.join(', ')) +
                ' — Registre en ese orden a sus miembros.' : '') +
            '<form data-submitsend="' + attr(command) + '">';
        for (let i = 0; i < war.size; i++) {
            let label = war.tiers && war.tiers[i] ? (i + 1) + '. ' + esc(war.tiers[i]) :
                'Jugador ' + (i + 1) + ' (' + esc(war.tierOrder && war.tierOrder[i] || 'Slot ' + (i + 1)) + ')';
            html += label + ': <input name="p' + (i + 1) + '" maxlength="18" /><br />';
        }
        html += '<button class="button" type="submit">Registrar alineación</button></form>';
    }
    return html;
}

function renderPage(App, context, result) {
    let ui = makeUi(App);
    let userid = context.byIdent.id;
    let staff = isStaff(App, userid);
    let ownId = findClanId(userid);
    let ownRole = ownId ? roleIn(ownId, userid) : -1;
    let fallback = ownId ? 'my' : 'clans';
    let view = result.view || fallback;
    let managedId = null;
    if (view === 'manage') {
        let target = result.clanId || ownId;
        if (target && has(clanes.clans, target) && clanes.clans[target] && access(App, userid, target).manage) managedId = target;
    }
    if ((view === 'my' && !ownId) || (view === 'clans' && ownId && !staff) ||
        (view === 'create' && !staff) || (view === 'manage' && !managedId) ||
        !['my', 'clans', 'create', 'manage'].includes(view)) view = fallback;
    let role = staff ? 'Staff' : ownId ? ROLE_NAMES[ownRole] : 'Usuario sin clan';
    let html = '<div class="pad"><h2>Clanes Hispano</h2><small>' + role + '</small>';
    if (result.msg) {
        html += '<div class="' + (result.error ? 'message-error' : 'broadcast-green') + '">' +
            (result.error ? 'Error: ' : '') + esc(result.msg) + '</div>';
    }
    if (ownId) html += ui.tab('Mi clan', view === 'my', 'my');
    if (staff) {
        html += ui.tab('Gestionar clanes', view === 'clans' || view === 'manage', 'clans');
        html += ui.tab('Crear clan', view === 'create', 'create');
        html += ui.button('Publicar ranking', 'publishrank');
    } else if (ownRole >= SUB_CAPTAIN) {
        html += ui.tab('Gestionar mi clan', view === 'manage', 'manage');
    }
    if (result.confirmDelete && staff && has(clanes.clans, result.confirmDelete)) {
        html += '<hr />¿Eliminar definitivamente <b>' + esc(clanLabel(result.confirmDelete)) + '</b>?<br />' +
            ui.button('Sí, eliminar', 'delete', result.confirmDelete, 'confirm') + ui.button('Cancelar', 'view', 'clan', result.confirmDelete);
    } else if (view === 'manage') {
        if (staff) html += '<br />' + ui.button('← Volver a clanes', 'view', 'clans');
        html += renderManagement(App, ui, managedId, access(App, userid, managedId), result.page);
    } else if (view === 'my') {
        html += '<hr /><b>Mi clan</b><br />' + renderLineups(App, userid) + boxes.card(ownId);
        if (access(App, userid, ownId).lead) html += colorEditor(ui, ownId);
        let count = Object.keys(clanes.clans[ownId].members || {}).length;
        let page = pageIndex(result.page, count, MY_MEMBERS_PAGE_SIZE);
        html += '<div style="margin-top:8px;"><b>Miembros</b></div>' + renderMembers(App, ui, ownId, null, page, true) +
            pageLinks(ui, page, count, MY_MEMBERS_PAGE_SIZE, 'my') + ui.button('Abandonar clan', 'leave');
    } else if (view === 'create') {
        html += '<hr /><b>Crear clan</b>' + ui.createForm();
    } else {
        html += renderDirectory(App, ui, userid, staff, result.page);
    }
    return (html + '</div>').replace(/[\r\n]/g, '');
}

function renderDirectory(App, ui, userid, staff, requestedPage) {
    let html = '';
    let clanIds = Object.keys(clanes.clans).filter(id => clanes.clans[id])
        .sort((a, b) => (Number(clanes.clans[b].rating) || 0) - (Number(clanes.clans[a].rating) || 0));
    let pending = clanIds.filter(id => has(clanes.clans[id].requests, userid));
    let page = pageIndex(requestedPage, clanIds.length);
    html += '<hr /><b>Clanes</b><br />';
    if (!clanIds.length) html += '<i>Todavía no hay clanes.</i><br />';
    clanIds.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).forEach(id => {
        let clan = clanes.clans[id];
        html += '<b>' + esc(String(clanLabel(id)).slice(0, 80)) + '</b> [' + esc(id) + '] · ' +
            esc(clan.rating) + ' Pr. · ' + Object.keys(clan.members || {}).length + ' miembros<br />' +
            '<i>' + esc(String(clan.lema || '').slice(0, 80)) + '</i><br />';
        if (!staff && has(clan.invitations, userid)) {
            html += 'Invitación de <b>' + esc(clanLabel(id)) + '</b> ' +
                ui.button('Aceptar', 'acceptinvite', id) + ui.button('Rechazar', 'declineinvite', id) + '<br />';
        }
        if (!staff && pending.includes(id)) {
            html += '<small>Solicitud pendiente</small> ' + ui.button('Cancelar solicitud', 'cancel', id);
        } else if (!staff && !pending.length) {
            html += ui.button('Solicitar unirse', 'join', id);
        }
        if (staff) html += ui.button('Gestionar', 'view', 'clan', id) + ui.button('Publicar ficha', 'publish', id);
        html += '<br />';
    });
    return html + pageLinks(ui, page, clanIds.length, PAGE_SIZE, 'clans');
}

module.exports = {
    clansplay: function (App) {
        try {
            let args = this.arg.split(',').map(a => a.trim());
            let action = Text.toId(args.shift());
            let result = {};
            if (action) {
                try {
                    check(has(actions, action), 'Acción desconocida.');
                    result = actions[action](App, this, args);
                    if (action !== 'view' && result.view && has(clanes.clans, result.view)) {
                        result.clanId = result.view;
                        result.view = 'manage';
                    }
                } catch (err) {
                    if (!(err instanceof ActionError)) throw err;
                    // Keep the user on the clan they were managing
                    let clanId = Text.toId(args[0]);
                    result = { msg: err.message, error: true, view: action === 'colors' || action === 'clearcolors' ? 'my' : 'manage',
                        clanId: has(clanes.clans, clanId) ? clanId : null };
                }
            }
            return sendPage(this, PAGE_ID, renderPage(App, this, result));
        } catch (err) {
            App.reportCrash(err);
            return this.errorReply('No se pudo abrir la ventana de clanes. El error fue registrado.');
        }
    },
};
