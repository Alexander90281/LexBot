'use strict';

const Text = Tools('text');
const clans = require('../clan/clan.js');
const wars = require('./war.js');
const warCommand = require('./commands.js').war;
const buildCommand = require('./war-command.js');
const sendPage = require('../send-page.js');
const ROOM = 'hispano';
const drafts = Object.create(null);
const esc = Text.escapeHTML;
const attr = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/[\r\n]/g, '');
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

class ActionError extends Error {}

function check(condition, message) {
    if (!condition) throw new ActionError(message);
}

function staff(App, context) {
    if (context.room && context.room !== ROOM) return false;
    let room = App.bot.rooms && App.bot.rooms[ROOM];
    let roomRank = room && room.users && room.users[context.byIdent.id];
    let globalRank = !context.room && context.byIdent.group;
    return ['%', '@', '#', '~'].includes(roomRank) || ['%', '@', '#', '~'].includes(globalRank);
}

function draftFor(id) {
    if (!drafts[id]) drafts[id] = { tab: 'new', mode: 'total', size: 3, location: 'room' };
    return drafts[id];
}

function clanName(id) {
    return clans.clans[id] && clans.clans[id].name;
}

function warRoom(id) {
    let prefix = Text.toId('groupchat-' + ROOM + '-');
    return id.startsWith(prefix) ? 'groupchat-' + ROOM + '-' + id.slice(prefix.length) : id;
}

function format(App, id, allowRandom) {
    let entry = App.bot.formats[id];
    check(entry && entry.name, 'Selecciona un formato válido.');
    check(allowRandom || (!entry.name.includes('Random') && !entry.name.includes('Challenge Cup')),
        'Activa la opción de formatos aleatorios para usar este formato.');
    return entry.name;
}

function validateLaunch(App, d) {
    check(own(clans.clans, d.clanA) && own(clans.clans, d.clanB), 'Selecciona dos clanes existentes.');
    check(d.clanA !== d.clanB, 'Selecciona dos clanes distintos.');
    check([d.clanA, d.clanB].every(id => Text.toId(Text.escapeHTML(clanName(id))) === id),
        'El nombre de un clan no es compatible con el motor de guerras.');
    check(Number.isInteger(d.size) && d.size >= 3 && d.size <= 7, 'El tamaño debe estar entre 3 y 7.');
    check(['total', 'lineups'].includes(d.mode), 'Modo de guerra no válido.');
    check(['room', 'groupchat'].includes(d.location), 'Destino no válido.');
    let room = d.location === 'room' ? ROOM : 'groupchat-' + ROOM + '-' +
        Text.toId(clanName(d.clanA) + 'vs' + clanName(d.clanB));
    check(!wars.getTourData(room), 'Ya hay una guerra en este destino.');
    let count = Object.keys(wars.wars).filter(id => wars.wars[id].roomType === d.location).length;
    check(count < (d.location === 'room' ? 1 : 3), 'Se alcanzó el límite de guerras para este destino.');
    check(Number(wars.warNum()) < 4, 'Se alcanzó el límite de guerras.');
    if (d.mode === 'total') {
        format(App, d.tier, d.allowRandom);
    } else {
        check(!!d.captainA === !!d.captainB, 'Indica ambos capitanes o deja ambos campos vacíos.');
        for (let side of ['A', 'B']) {
            let captain = d['captain' + side];
            if (!captain) continue;
            let seen = App.userdata.getLastSeen(captain);
            check(seen && Text.toId(clans.findClanFromMember(seen.name)) === d['clan' + side],
                'Selecciona un capitán disponible que pertenezca a cada clan.');
        }
    }
    return room;
}

function commandContext(App, context, room, arg) {
    let call = Object.create(context);
    let roomData = App.bot.rooms && App.bot.rooms[room];
    let rank = roomData && roomData.users && roomData.users[context.byIdent.id];
    call.room = room;
    call.arg = arg;
    call.cmd = 'war';
    call.byIdent = Object.assign({}, context.byIdent, { group: rank || (!context.room ? context.byIdent.group : ' ') });
    call.reply = call.errorReply = message => { throw new ActionError(message); };
    call.replyAccessDenied = () => { throw new ActionError('Acceso denegado.'); };
    check(call.can('war', room), 'Acceso denegado.');
    return call;
}

function select(name, values, selected) {
    return '<select name="' + esc(name) + '">' + '<option value="">Seleccionar</option>' +
        values.map(value => '<option value="' + esc(value[0]) + '"' + (String(value[0]) === String(selected) ? ' selected' : '') +
            '>' + esc(value[1]) + '</option>').join('') + '</select>';
}

function input(name, value, maxLength) {
    return '<input name="' + attr(name) + '" maxlength="' + maxLength + '" value="' + attr(value || '') + '">';
}

// Tier fields are ";" separated so that commas typed inside a tier can be stripped
function tierFields(size, values) {
    let fields = Array.from({ length: size }, (_, i) => '{t' + (i + 1) + '}').join(';');
    let inputs = Array.from({ length: size }, (_, i) => 'Tier ' + (i + 1) + ': ' +
        input('t' + (i + 1), values[i], 30) + '<br />').join('');
    return { fields, inputs };
}

function parseTiers(source, size) {
    let tiers = source.split(';').map(tier => tier.replace(/[,|\x00-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim());
    return { tiers, valid: tiers.length === size && tiers.every(tier => tier && tier.length <= 30) };
}

function launchWar(App, context, d, tiers) {
    let target = validateLaunch(App, d);
    // The "!" override is only needed for random formats
    let allowRandom = d.mode === 'total' && /Random|Challenge Cup/.test(App.bot.formats[d.tier].name);
    let code = buildCommand(Object.assign({}, d, { allowRandom }));
    if (d.mode === 'lineups' && d.captainA) code += ', ' + d.captainA + ', ' + d.captainB;
    let call = commandContext(App, context, ROOM, code.slice('.war '.length));
    // Saved by the war command before it sends the announcement
    call.warTiers = tiers;
    warCommand.call(call, App);
    check(wars.getTourData(target), 'No se pudo crear la guerra.');
    context.send(code, ROOM);
    if (d.mode === 'lineups' && d.captainA) {
        for (let captain of [d.captainA, d.captainB]) {
            context.sendPM(captain, 'Eres capitán de una guerra en ' + target +
                '. Usa el botón Join o abre .clansplay → Mi clan para registrar tu alineación en privado con .war reg.');
        }
    }
    Object.assign(d, { success: code, tab: 'active', war: target, step: 1, tiers: [] });
}

function page(App, d, message, error) {
    let prefix = '/msg ' + Text.toId(App.bot.getBotNick()) + ', ' + (App.config.parser.tokens[0] || '.') + 'warnew';
    let cmd = value => attr(prefix + ' ' + value);
    let button = (label, action) => '<button class="button" name="send" value="' + cmd(action) + '">' + esc(label) + '</button> ';
    let form = (action, body, label) => '<form data-submitsend="' + cmd(action) + '">' + body +
        '<button class="button" type="submit">' + esc(label || 'Guardar') + '</button></form>';
    let html = '<div class="pad"><h2>Gestión de Guerras — Hispano</h2>';
    if (message) html += '<div class="' + (error ? 'message-error' : 'broadcast-green') + '">' + esc(message) + '</div>';
    if (d.success) html += '<div class="broadcast-green">Guerra creada: <code>' + esc(d.success) + '</code></div>';
    html += button('Nueva guerra', 'tab, new') + button('Guerras activas', 'tab, active');
    if (d.tab === 'active') {
        if (d.war && wars.getTourData(d.war)) {
            let w = wars.getTourData(d.war);
            html += button('← Volver a guerras', 'tab, active') + wars.viewTourStatus(d.war);
            html += button('Mostrar en sala (.war)', 'show, ' + Text.toId(d.war));
            html += button('Cancelar guerra', 'cancel, ' + Text.toId(d.war));
            html += form('dq, ' + Text.toId(d.war) + ', {user}',
                '<input name="user" maxlength="20" placeholder="Usuario a descalificar">', 'Descalificar');
            if (w.type === 'lineups' && !w.tourRound) {
                html += '<p>En la sala de la guerra, asigna capitanes con <code>.war auth, capitán 1, capitán 2</code> si es necesario. ' +
                    'Cada capitán registra su alineación en privado desde Mi clan o con <code>.war reg, jugador 1, jugador 2, ...</code>. ' +
                    'La guerra comienza automáticamente cuando ambas estén registradas.</p>' +
                    '<p>' + esc(w.teamA) + ': ' + (Object.keys(w.teamAMembers).length ? 'Registrada (oculta)' : 'Pendiente') +
                    ' · ' + esc(w.teamB) + ': ' + (Object.keys(w.teamBMembers).length ? 'Registrada (oculta)' : 'Pendiente') + '</p>';
            }
            if (w.type === 'lineups' && !(w.tourRound > 1)) {
                let order = w.matchupOrder || Object.keys(w.matchups);
                let current = Array.from({ length: w.size }, (_, i) => (w.matchups[order[i]] || {}).tier ||
                    (w.tiers || [])[i]);
                let tiers = tierFields(w.size, current);
                html += '<h3>Editar tiers</h3>' +
                    form('edittiers, ' + Text.toId(d.war) + ', ' + tiers.fields, tiers.inputs, 'Guardar tiers');
            }
            for (let match of Object.values(w.type === 'lineups' && !w.tourRound ? {} : w.matchups)) {
                if (w.type === 'lineups' && Text.toId(w.format) === 'multitier') {
                    html += '<div>' + esc(match.from + ' vs ' + match.to) + ' ' +
                        form('tier, ' + Text.toId(d.war) + ', ' + match.from + ', {tier}',
                            input('tier', match.tier && Text.toId(match.tier), 80), 'Asignar formato') + '</div>';
                }
                for (let side of ['from', 'to']) {
                    html += '<div>' + esc(match[side]) + ' ' + form('replace, ' + Text.toId(d.war) + ', ' + match[side] + ', {replacement}',
                        input('replacement', '', 18), 'Reemplazar') + '</div>';
                }
            }
        } else {
            let ids = Object.keys(wars.wars);
            if (!ids.length) html += '<p>No hay guerras activas.</p>';
            for (let id of ids) {
                let w = wars.wars[id];
                html += '<p>' + esc(w.teamA + ' vs ' + w.teamB + ' · ' + w.type + ' · ' + w.size + ' · ' +
                    w.roomType + ' · ' + (w.authA || '-') + ' / ' + (w.authB || '-')) +
                    ' ' + button('Ver guerra', 'open, ' + id) + button('Mostrar en sala (.war)', 'show, ' + id) + '</p>' +
                    // Unwrapped so four full wars still fit within the page size limit
                    wars.viewTourStatus(id, null, true);
            }
        }
    } else if (d.step === 2) {
        let tiers = tierFields(d.size, d.tiers || []);
        html += '<h3>Paso 2: Tiers de la guerra</h3><p>' + esc(clanName(d.clanA) + ' vs ' + clanName(d.clanB) + ' · ' +
            d.size + ' jugadores · ' + (d.location === 'room' ? 'Hispano' : 'Groupchat') + ' · Capitanes: ' +
            (d.captainA || '-') + ' / ' + (d.captainB || '-')) + '</p>' +
            '<p>Escribe una tier por jugador, en orden. Se permiten tiers repetidas (ej. Gen7ou, Gen8ou, Gen9randombattle).</p>' +
            form('tiers, ' + tiers.fields, tiers.inputs, 'Confirmar y crear guerra') + ' ' + button('← Volver', 'tab, new');
    } else {
        let body = '<table><tr><td>Clan 1</td><td>' + input('a', d.clanA, 80) + '</td></tr>' +
            '<tr><td>Clan 2</td><td>' + input('b', d.clanB, 80) + '</td></tr>' +
            '<tr><td>Jugadores</td><td>' + select('size', [3, 4, 5, 6, 7].map(n => [n, n]), d.size) + '</td></tr>' +
            '<tr><td>Destino</td><td>' + select('location', [['room', 'Hispano'], ['groupchat', 'Groupchat']], d.location) + '</td></tr>' +
            '<tr><td>Modo</td><td>' + select('mode', [['total', 'Total'], ['lineups', 'Lineups / Multi-Tier']], d.mode) + '</td></tr>' +
            '<tr><td>Tier / Formato (Total)</td><td>' + input('tier', d.tier, 80) + '</td></tr>' +
            '<tr><td>Permitir formatos aleatorios (Total)</td><td>' +
            select('random', [['no', 'No'], ['yes', 'Sí']], d.allowRandom ? 'yes' : 'no') + '</td></tr>' +
            '<tr><td>Capitán 1 (Lineups, opcional)</td><td>' + input('capA', d.captainA, 18) + '</td></tr>' +
            '<tr><td>Capitán 2 (Lineups, opcional)</td><td>' + input('capB', d.captainB, 18) + '</td></tr></table>';
        html += '<h3>Paso 1: Nueva guerra</h3><p>Escribe los nombres o identificadores de los clanes. ' +
            'Para Lineups, los capitanes pueden asignarse ahora o después de crear la guerra.</p>' +
            form('launch, {a}, {b}, {size}, {location}, {mode}, {tier}, {random}, {capA}, {capB}', body, 'Crear y enviar guerra');
    }
    return (html + '</div>').replace(/[\r\n]/g, '');
}

function warnew(App) {
    if (!staff(App, this)) return this.replyAccessDenied('war');
    let d = draftFor(this.byIdent.id);
    let args = this.arg.split(',').map(value => value.trim());
    let action = Text.toId(args.shift());
    let message = '';
    let error = false;
    try {
        if (action === 'tab') {
            check(['new', 'active'].includes(args[0]), 'Vista no válida.');
            d.tab = args[0];
            d.war = '';
            d.step = 1;
        } else if (action === 'open') {
            check(wars.getTourData(args[0]), 'La guerra ya no existe.');
            d.tab = 'active';
            d.war = warRoom(Text.toId(args[0]));
        } else if (action === 'launch') {
            d.tab = 'new';
            Object.assign(d, { clanA: Text.toId(args[0]), clanB: Text.toId(args[1]),
                size: Number(args[2]), location: args[3], mode: args[4], tier: Text.toId(args[5]),
                allowRandom: args[6] === 'yes', captainA: Text.toId(args[7]), captainB: Text.toId(args[8]), success: '' });
            d.step = 1;
            if (d.mode === 'lineups') {
                validateLaunch(App, d);
                commandContext(App, this, ROOM, '');
                d.step = 2;
            } else {
                launchWar(App, this, d);
            }
        } else if (action === 'tiers') {
            check(d.tab === 'new' && d.step === 2, 'Completa primero el Paso 1.');
            let parsed = parseTiers(this.arg.slice(this.arg.indexOf(',') + 1), d.size);
            d.tiers = parsed.tiers;
            check(parsed.valid, 'Completa las ' + d.size + ' tiers (sin ";", máximo 30 caracteres).');
            launchWar(App, this, d, parsed.tiers);
        } else if (action === 'edittiers') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === Text.toId(d.war), 'Selecciona una guerra.');
            let war = wars.getTourData(d.war);
            check(war && war.type === 'lineups' && !(war.tourRound > 1), 'No se pueden editar las tiers de esta guerra.');
            commandContext(App, this, d.war, 'tier');
            let parsed = parseTiers(this.arg.split(',').slice(2).join(','), war.size);
            check(parsed.valid, 'Completa las ' + war.size + ' tiers (sin ";", máximo 30 caracteres).');
            wars.setWarTiers(d.war, parsed.tiers);
            App.logCommandAction(this);
            if (war.tourRound) {
                this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(d.war), d.war);
            }
            message = 'Tiers guardadas.';
        } else if (action === 'show') {
            check(d.tab === 'active', 'Selecciona una guerra.');
            let war = wars.getTourData(args[0]);
            check(war, 'La guerra ya no existe.');
            let room = war.room || warRoom(Text.toId(args[0]));
            warCommand.call(commandContext(App, this, room, 'round'), App);
            message = 'Guerra mostrada en la sala.';
        } else if (action === 'dq') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === Text.toId(d.war), 'Selecciona una guerra.');
            check(wars.getTourData(d.war), 'La guerra ya no existe.');
            let user = (args[1] || '').replace(/^["']+|["']+$/g, '').trim();
            check(args.length === 2 && /^[a-z0-9 ]{1,18}$/i.test(user), 'Indica un usuario válido.');
            warCommand.call(commandContext(App, this, d.war, 'dq, ' + user), App);
            message = 'Usuario descalificado.';
        } else if (action === 'cancel') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === Text.toId(d.war), 'Selecciona una guerra.');
            check(wars.getTourData(d.war), 'La guerra ya no existe.');
            let call = commandContext(App, this, d.war, 'end');
            this.send('.war end', d.war);
            warCommand.call(call, App);
            d.war = '';
            d.success = '';
            message = 'Guerra cancelada.';
        } else if (action === 'tier') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === Text.toId(d.war), 'Selecciona una guerra.');
            let war = wars.getTourData(d.war);
            check(war && war.type === 'lineups' && Text.toId(war.format) === 'multitier', 'La guerra no es Multi-Tier.');
            commandContext(App, this, d.war, 'tier');
            let matchId = wars.findMatchup(d.war, args[1]);
            check(matchId, 'El jugador no participa en esta guerra.');
            war.matchups[matchId].tier = format(App, Text.toId(args[2]), false);
            wars.writeWarData();
            App.logCommandAction(this);
            this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(d.war), d.war);
            message = 'Formato asignado.';
        } else if (action === 'replace') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === Text.toId(d.war), 'Selecciona una guerra.');
            let war = wars.getTourData(d.war);
            check(war, 'La guerra ya no existe.');
            commandContext(App, this, d.war, 'replace');
            let matchId = wars.findMatchup(d.war, args[1]);
            check(matchId, 'El jugador no participa en esta guerra.');
            let match = war.matchups[matchId];
            let team = Text.toId(match.from) === Text.toId(args[1]) ? war.teamA : war.teamB;
            check((clans.getMembers(team) || []).includes(Text.toId(args[2])), 'El reemplazo debe pertenecer al mismo clan.');
            let err = wars.replaceParticipant(d.war, args[1], args[2]);
            check(!err, err);
            wars.writeWarData();
            App.logCommandAction(this);
            this.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(d.war), d.war);
            message = 'Reemplazo realizado.';
        } else {
            check(!action, 'Acción desconocida.');
        }
    } catch (err) {
        if (!(err instanceof ActionError)) throw err;
        message = err.message;
        error = true;
    }
    return sendPage(this, 'warnew', page(App, d, message, error));
}

module.exports = { warnew };
