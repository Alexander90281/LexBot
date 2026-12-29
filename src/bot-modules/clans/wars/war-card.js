'use strict';

const Text = Tools('text');
const esc = value => Text.escapeHTML(value);
const imageUrl = require('../clan/boxes.js').imageUrl;
const BACKGROUND = 'https://i.postimg.cc/hPKqX1kV/800px-Estadio-Pokemon-2-SSBU.jpg';

// Showdown strips rgba() and layered backgrounds, so the veil is a hex color on an inner cell
function stadium(content) {
    return ('<table align="center" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f4f7fa" ' +
        'style="max-width:480px;border-collapse:collapse;color:#111;line-height:1.3;' +
        'background-image:url(' + BACKGROUND + ');background-size:cover;background-position:center;">' +
        '<tbody><tr><td style="padding:4px;background-color:#f4f7fad9;">' + content +
        '</td></tr></tbody></table>').replace(/[\r\n]/g, '');
}

function announcement(host, format, size, teamA, teamB, logoA, logoB, groupchat, options = {}) {
    let logo = value => {
        let url = value ? imageUrl(value) : '';
        return url ? '<img src="' + url.replace(/&/g, '&amp;').replace(/,/g, '&#44;') +
            '" width="64" height="64" border="0" alt="Clan logo" ' +
            'style="background:transparent; border:0;">' : '';
    };
    let botRoom = Text.toRoomid(options.botRoom);
    let botNick = Text.toId(options.botNick);
    let warRoom = Text.toRoomid(options.warRoom);
    let token = options.token || '.';
    if (!/^[^\s,|]+$/.test(token)) throw new Error('Invalid war command token');
    let command = '/msgroom ' + botRoom + ', /botmsg ' + botNick + ', ' + token + 'war join, ' + warRoom;
    let button = '<button name="send" value="' + command.replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') + '">Join</button>';
    return stadium('<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">' +
        '<tbody><tr><td colspan="3" style="padding:6px;text-align:center;">' +
        '<b>¡Ha iniciado una Guerra de Clanes!</b><br />Host: ' + esc(host) +
        '<br />Formato: ' + esc(format) + '<br />Modo: Total<br />Jugadores: ' + esc(size) + ' vs ' + esc(size) +
        '</td></tr><tr><td width="45%" style="padding:4px;text-align:center;">' +
        logo(logoA) + '<br /><b>' + esc(teamA) + '</b></td><td width="10%" style="text-align:center;"><b>vs</b></td>' +
        '<td width="45%" style="padding:4px;text-align:center;">' + logo(logoB) + '<br /><b>' + esc(teamB) +
        '</b></td></tr><tr><td colspan="3" style="padding:4px 6px 6px;text-align:center;">' +
        (groupchat || !botRoom || !botNick || !warRoom ? 'Para participar: <b>.war join</b>' : button) +
        '</td></tr></tbody></table>');
}

function scores(war) {
    let result = { A: 0, B: 0 };
    for (let matchup of Object.values(war.matchups || {})) {
        if (matchup.result === 2) result.A++;
        if (matchup.result === 3) result.B++;
    }
    return result;
}

function player(name, color) {
    return '<b' + (color ? ' style="color:' + color + ';"' : '') +
        '><span class="username">' + esc(name) + '</span></b>';
}

function render(war, final, linkRoom, displayName, plain) {
    let score = final || scores(war);
    let teamA = esc(war.teamA);
    let teamB = esc(war.teamB);
    let mode = war.type === 'lineups' ? 'Clásica' :
        war.type === 'total' ? 'Total' : 'Standard';
    let html = '<table width="100%" cellspacing="0" cellpadding="0" ' +
        'style="border-collapse:collapse;font-size:11.5px;line-height:1.25;">' +
        '<tbody><tr><td colspan="4" style="padding:6px 10px;text-align:center;background-color:#d9e8f5d9;">' +
        '<b>' + teamA + ' [' + esc(score.A) + '] vs [' + esc(score.B) + '] ' + teamB + '</b><br />' +
        esc(mode) + ' · ' + esc(war.format) + '</td></tr>' +
        '<tr><td colspan="4" style="padding:2px 6px;text-align:center;background-color:#f0f5f8d9;">' +
        'Verde = Ganó · Rojo = Perdió · Publica tu replay/link y haz clic en tu rival para retarlo</td></tr>';
    if (!war.tourRound) {
        let instructions = war.type === 'lineups' ?
            'Capitanes: ' + esc(war.authA) + ' y ' + esc(war.authB) + ' · Registrar alineaciones: .war reg' :
            war.custom ? 'Para participar: .cwar join, equipo' : 'Para participar: .war join';
        html += '<tr><td colspan="4" style="padding:2px 6px;text-align:center;">' +
            esc(war.size) + ' vs ' + esc(war.size) + ' · ' + instructions + '</td></tr>';
    }
    for (let matchup of Object.values(war.matchups || {})) {
        let left = player(displayName ? displayName(matchup.from) : matchup.from, matchup.result === 2 ? 'green' : matchup.result === 3 ? 'red' : '');
        let right = player(displayName ? displayName(matchup.to) : matchup.to, matchup.result === 3 ? 'green' : matchup.result === 2 ? 'red' : '');
        let versus = 'vs';
        if (matchup.result === 1 && /^[a-z0-9-]+$/i.test(matchup.battleLink || '')) {
            versus = '<a href="/' + esc(matchup.battleLink) + '" room="' + esc(matchup.battleLink) +
                '" class="ilink">vs</a>';
            left = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + left + '</a>';
            right = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + right + '</a>';
        }
        html += '<tr><td align="right" style="padding:2px 6px;">' + left +
            '</td><td align="center" style="padding:2px 6px;">' + versus +
            '</td><td style="padding:2px 6px;">' + right + '</td><td style="padding:2px 6px;">' +
            (war.type === 'lineups' ? esc(matchup.tier || matchup.format || (Text.toId(war.format) === 'multitier' ? 'Tier sin asignar' : war.format)) : '') +
            '</td></tr>';
    }
    for (let bye of Object.keys(war.byes || {})) {
        html += '<tr><td colspan="4" style="padding:2px 6px;text-align:center;">' +
            player(displayName ? displayName(bye) : bye, 'green') + ' ha pasado a la siguiente ronda</td></tr>';
    }
    if (linkRoom && /^[a-z0-9-]+$/i.test(linkRoom)) {
        html += '<tr><td colspan="4" style="padding:2px 6px;text-align:center;"><a href="/' +
            esc(linkRoom) + '"><button>Unirse</button></a></td></tr>';
    }
    if (final) {
        let winnerA = final.A > final.B;
        let winner = winnerA ? teamA : teamB;
        let loser = winnerA ? teamB : teamA;
        let colorA = final.A === final.B ? '' : winnerA ? 'green' : 'red';
        let colorB = final.A === final.B ? '' : winnerA ? 'red' : 'green';
        html += '<tr><td colspan="4" style="border-top:1px solid #aab8c2;padding:4px 6px;text-align:center;">' +
            '<b style="color:' + colorA + ';">' + teamA + ' ' + esc(final.A) + '</b> - ' +
            '<b style="color:' + colorB + ';">' + esc(final.B) + ' ' + teamB + '</b><br />';
        if (final.A === final.B) {
            html += 'La guerra ha terminado en empate.';
        } else {
            html += '<b>¡Felicidades ' + winner + ', han ganado la Guerra ' + esc(war.format) + ' vs ' + loser + '!</b>';
            if (final.points) {
                let won = winnerA ? final.points.A : final.points.B;
                let lost = winnerA ? final.points.B : final.points.A;
                html += '<br />Prestigio: ' + winner + ' +' + esc(won) + ' | ' + loser + ' ' + esc(lost);
            }
        }
        html += '</td></tr>';
    }
    html = (html + '</tbody></table>').replace(/[\r\n]/g, '');
    return plain ? html : stadium(html);
}

module.exports = render;
module.exports.announcement = announcement;
module.exports.stadium = stadium;
