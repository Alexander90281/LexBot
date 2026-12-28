'use strict';

const Text = Tools('text');
const clans = require('../clan/clan.js');
const wars = require('./war.js');
const warCommand = require('./commands.js').war;
const buildCommand = require('./war-command.js');
const ROOM = 'hispano';
const drafts = Object.create(null);
const esc = Text.escapeHTML;
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

class InputError extends Error {}

function check(condition, message) {
    if (!condition) throw new InputError(message);
}

function staff(App, context) {
    if (context.room && context.room !== ROOM) return false;
    let room = App.bot.rooms && App.bot.rooms[ROOM];
    let roomRank = room && room.users && room.users[context.byIdent.id];
    let globalRank = !context.room && context.byIdent.group;
    return ['%', '@', '#', '~'].includes(roomRank) || ['%', '@', '#', '~'].includes(globalRank);
}

function draftFor(id) {
    if (!drafts[id]) drafts[id] = { step: 1, tab: 'new', mode: 'total', size: 3, location: 'room', rows: [] };
    return drafts[id];
}

function clanName(id) {
    return clans.clans[id] && clans.clans[id].name;
}

function validateStep1(d) {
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
}

function format(App, id, allowRandom) {
    let entry = App.bot.formats[Text.toId(id)];
    check(entry && entry.name, 'Selecciona un formato válido.');
    check(allowRandom || (!entry.name.includes('Random') && !entry.name.includes('Challenge Cup')),
        'Activa la opción de formatos aleatorios para usar este formato.');
    return entry.name;
}

function validateLaunch(App, d) {
    validateStep1(d);
    for (let side of ['A', 'B']) {
        let captain = d['captain' + side];
        let clanId = d['clan' + side];
        check(captain && clans.getMembers(clanId).includes(captain) && clans.authMember(clanId, captain) >= 2,
            'Selecciona un capitán o subcapitán válido para cada clan.');
        let seenCaptain = App.userdata.getLastSeen(captain);
        check(seenCaptain && Text.toId(seenCaptain.name) === captain, 'El capitán ' + captain + ' no está disponible.');
        let players = d.rows.map(row => row[side]);
        check(players.length === d.size && new Set(players).size === d.size &&
            players.every(player => player && clans.getMembers(clanId).includes(player)),
        'Selecciona jugadores distintos que pertenezcan a cada clan.');
        for (let player of players) {
            let seen = App.userdata.getLastSeen(player);
            check(seen && Text.toId(seen.name) === player && !/[<>]/.test(seen.name) &&
                Text.toId(clans.findClanFromMember(seen.name)) === clanId, 'El jugador ' + player + ' no está disponible en su clan.');
        }
    }
    check(!d.rows.some(row => d.rows.some(other => row.A === other.B)), 'Un jugador no puede pertenecer a ambos equipos.');
    if (d.mode === 'total') format(App, d.tier, d.allowRandom);
    else d.rows.forEach(row => format(App, row.tier, false));
}

function shuffle(items) {
    let result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        let value = result[i];
        result[i] = result[j];
        result[j] = value;
    }
    return result;
}

function execute(App, context, d) {
    validateLaunch(App, d);
    if (d.mode === 'total' && !d.shuffled) shuffleRows(d);
    let code = buildCommand(d);
    let target = d.location === 'room' ? ROOM : 'groupchat-' + ROOM + '-' +
        Text.toId(clanName(d.clanA) + 'vs' + clanName(d.clanB));
    let call = Object.create(context);
    call.room = ROOM;
    call.arg = code.slice('.war '.length);
    call.cmd = 'war';
    let room = App.bot.rooms[ROOM];
    let rank = room && room.users && room.users[context.byIdent.id];
    call.byIdent = Object.assign({}, context.byIdent, { group: ['%', '@', '#', '~'].includes(rank) ? rank : context.byIdent.group });
    call.reply = call.errorReply = message => { throw new InputError(message); };
    call.replyAccessDenied = () => { throw new InputError('Acceso denegado.'); };
    warCommand.call(call, App);
    let war = wars.getTourData(target);
    check(war, 'No se pudo crear la guerra.');
    if (d.mode === 'lineups') {
        let err = wars.setAuth(target, d.captainA, d.captainB);
        check(!err, err);
        for (let side of ['A', 'B']) {
            err = wars.regParticipants(target, d['captain' + side], 'reg,' + d.rows.map(row => row[side]).join(','));
            check(!err, err);
        }
    } else {
        wars.wars[Text.toId(target)].authA = d.captainA;
        wars.wars[Text.toId(target)].authB = d.captainB;
        for (let row of d.rows) {
            for (let side of ['A', 'B']) {
                let err = wars.joinTeamTour(target, row[side], clanName(d['clan' + side]));
                check(!err, err);
            }
        }
    }
    wars.startTeamTour(target);
    war = wars.getTourData(target);
    for (let row of d.rows) {
        let matchup = war.matchups[row.A];
        matchup.to = row.B;
        if (d.mode === 'lineups') matchup.tier = format(App, row.tier, false);
    }
    wars.writeWarData();
    context.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(target), target);
    if (d.location === 'groupchat') {
        context.send('/adduhtml ' + Text.parseUserIdent(App.bot.getBotNick()).id + ',' + wars.viewTourStatus(target, target), ROOM);
    }
    return code;
}

function select(name, values, selected) {
    return '<select name="' + esc(name) + '">' + '<option value="">Seleccionar</option>' +
        values.map(value => '<option value="' + esc(value[0]) + '"' + (String(value[0]) === String(selected) ? ' selected' : '') +
            '>' + esc(value[1]) + '</option>').join('') + '</select>';
}

function shuffleRows(d) {
    let shuffled = shuffle(d.rows.map(row => row.B));
    d.rows.forEach((row, i) => { row.B = shuffled[i]; });
    d.shuffled = true;
}

function page(App, context, d, message, error) {
    let prefix = '/msg ' + Text.toId(App.bot.getBotNick()) + ', ' + (App.config.parser.tokens[0] || '.') + 'warnew';
    let cmd = value => esc(prefix + ' ' + value);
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
            for (let match of Object.values(w.matchups)) {
                for (let side of ['from', 'to']) {
                    let team = side === 'from' ? w.teamA : w.teamB;
                    let eligible = (clans.getMembers(team) || []).filter(user =>
                        !own(w.teamAMembers, user) && !own(w.teamBMembers, user) && !own(w.byes, user) && !wars.findMatchup(d.war, user));
                    html += '<div>' + esc(match[side]) + ' ' + form('replace, ' + d.war + ', ' + match[side] + ', {replacement}',
                        select('replacement', eligible.map(id => [id, id]), ''), 'Reemplazar') + '</div>';
                }
            }
        } else {
            let ids = Object.keys(wars.wars);
            if (!ids.length) html += '<p>No hay guerras activas.</p>';
            for (let id of ids) {
                let w = wars.wars[id];
                html += '<p>' + esc(w.teamA + ' vs ' + w.teamB + ' · ' + w.type + ' · ' + w.size + ' · ' +
                    w.roomType + ' · ' + (w.authA || '-') + ' / ' + (w.authB || '-')) +
                    ' ' + button('Ver guerra', 'open, ' + id) + '</p>' + wars.viewTourStatus(id);
            }
        }
    } else if (d.step === 1) {
        let clanOptions = Object.keys(clans.clans).map(id => [id, clanName(id)]);
        let body = '<table><tr><td>Clan 1</td><td>' + select('a', clanOptions, d.clanA) + '</td></tr>' +
            '<tr><td>Clan 2</td><td>' + select('b', clanOptions, d.clanB) + '</td></tr>' +
            '<tr><td>Jugadores</td><td>' + select('size', [3, 4, 5, 6, 7].map(n => [n, n]), d.size) + '</td></tr>' +
            '<tr><td>Destino</td><td>' + select('location', [['room', 'Hispano'], ['groupchat', 'Groupchat']], d.location) + '</td></tr>' +
            '<tr><td>Modo</td><td>' + select('mode', [['total', 'Total'], ['lineups', 'Lineups']], d.mode) + '</td></tr></table>';
        html += '<h3>Paso 1</h3>' + form('next, {a}, {b}, {size}, {location}, {mode}', body, 'Siguiente');
    } else {
        let formats = Object.keys(App.bot.formats).map(id => [id, App.bot.formats[id].name]);
        let captains = side => clans.getMembers(d['clan' + side]).filter(id => clans.authMember(d['clan' + side], id) >= 2).map(id => [id, id]);
        let members = side => clans.getMembers(d['clan' + side]).map(id => [id, id]);
        let body = '<table><tr><td>Capitán 1</td><td>' + select('capA', captains('A'), d.captainA) + '</td></tr>' +
            '<tr><td>Capitán 2</td><td>' + select('capB', captains('B'), d.captainB) + '</td></tr>';
        if (d.mode === 'total') {
            body += '<tr><td>Tier</td><td>' + select('tier', formats, d.tier) +
                '</td></tr><tr><td>Permitir aleatorios (!)</td><td>' + select('random', [['no', 'No'], ['yes', 'Sí']], d.allowRandom ? 'yes' : 'no') + '</td></tr>';
        }
        body += '</table>';
        let fields = d.mode === 'total' ? '{capA}, {capB}, {tier}, {random}' : '{capA}, {capB}';
        html += '<h3>Paso 2</h3><p>Guarda las selecciones antes de crear o enviar el código.</p>' + button('← Volver', 'back') +
            form('savecap, ' + fields, body);
        for (let i = 0; i < d.size; i++) {
            let row = d.rows[i] || {};
            body = '<table><tr><td>' + (i + 1) + '</td><td>' + select('a', members('A'), row.A) +
                '</td><td>' + select('b', members('B'), row.B) + '</td>';
            let rowFields = '{a}, {b}';
            if (d.mode === 'lineups') {
                body += '<td>' + select('tier', formats, row.tier) + '</td>';
                rowFields += ', {tier}';
            }
            html += form('saverow, ' + i + ', ' + rowFields, body + '</tr></table>');
        }
        if (d.mode === 'total') html += button('Mezclar cruces', 'shuffle');
        html += '<p>Código: <code>' + esc(buildCommand(d)) + '</code></p>' +
            button('Crear guerra', 'create') + button('Enviar código a hispano', 'send');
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
        } else if (action === 'open') {
            check(wars.getTourData(args[0]), 'La guerra ya no existe.');
            d.tab = 'active';
            d.war = Text.toId(args[0]);
        } else if (action === 'next') {
            let next = Object.assign({}, d, { clanA: Text.toId(args[0]), clanB: Text.toId(args[1]),
                size: Number(args[2]), location: args[3], mode: args[4] });
            validateStep1(next);
            Object.assign(d, next, { step: 2, rows: Array.from({ length: next.size }, () => ({})),
                captainA: '', captainB: '', tier: '', allowRandom: false, success: '' });
        } else if (action === 'back') {
            d.step = 1;
        } else if (action === 'savecap') {
            check(d.step === 2, 'Completa el paso 1.');
            d.captainA = Text.toId(args[0]);
            d.captainB = Text.toId(args[1]);
            if (d.mode === 'total') {
                d.tier = Text.toId(args[2]);
                d.allowRandom = args[3] === 'yes';
            }
            message = 'Selección guardada.';
        } else if (action === 'saverow') {
            check(d.step === 2, 'Completa el paso 1.');
            let index = Number(args[0]);
            check(Number.isInteger(index) && index >= 0 && index < d.size, 'Cruce no válido.');
            d.rows[index] = { A: Text.toId(args[1]), B: Text.toId(args[2]) };
            if (d.mode === 'lineups') d.rows[index].tier = Text.toId(args[3]);
            d.shuffled = false;
            message = 'Cruce guardado.';
        } else if (action === 'shuffle') {
            check(d.step === 2 && d.mode === 'total' && d.rows.length === d.size, 'Guarda primero las selecciones.');
            shuffleRows(d);
        } else if (action === 'create') {
            check(d.step === 2, 'Completa el paso 1.');
            d.success = execute(App, this, d);
            d.step = 1;
        } else if (action === 'send') {
            check(d.step === 2, 'Completa el paso 1.');
            validateStep1(d);
            if (d.mode === 'total') format(App, d.tier, d.allowRandom);
            this.send(buildCommand(d), ROOM);
            message = 'Código enviado a hispano.';
        } else if (action === 'replace') {
            check(d.tab === 'active' && d.war && Text.toId(args[0]) === d.war, 'Selecciona una guerra.');
            let war = wars.getTourData(d.war);
            check(war, 'La guerra ya no existe.');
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
        if (!(err instanceof InputError)) throw err;
        message = err.message;
        error = true;
    }
    if (d.step === 2 && (!own(clans.clans, d.clanA) || !own(clans.clans, d.clanB))) {
        d.step = 1;
        message = 'Uno de los clanes ya no existe.';
        error = true;
    }
    this.send(('/sendhtmlpage ' + this.byIdent.id + ', Gestión de Guerras — Hispano, ' +
        page(App, this, d, message, error)).replace(/[\r\n]/g, ''), ROOM);
}

module.exports = { warnew };
