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
        '<tbody><tr><td style="padding:4px;background-color:#f4f7faa6;">' + content +
        '</td></tr></tbody></table>').replace(/[\r\n]/g, '');
}

function announcement(host, format, size, teamA, teamB, logoA, logoB, groupchat, options = {}) {
    let logo = (value, margin) => {
        let url = value ? imageUrl(value) : '';
        return url ? '<img src="' + url.replace(/&/g, '&amp;').replace(/,/g, '&#44;') +
            '" width="60" height="60" border="0" alt="Clan logo" ' +
            'style="background:transparent;border:0;vertical-align:middle;' + margin + '">' : '';
    };
    let team = name => '<b style="font-size:14px;color:#0b5d1e;">' + esc(name) + '</b>';
    let botRoom = Text.toRoomid(options.botRoom);
    let botNick = Text.toId(options.botNick);
    let warRoom = Text.toRoomid(options.warRoom);
    let token = options.token || '.';
    let lineups = options.type === 'lineups';
    if (!/^[^\s,|]+$/.test(token)) throw new Error('Invalid war command token');
    let command = '/msgroom ' + botRoom + ', /botmsg ' + botNick + ', ' + token + 'war join, ' + warRoom;
    let button = '<button name="send" value="' + command.replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') +
        '" style="font-size:13px;font-weight:bold;padding:4px 16px;">Join</button>';
    let hostHtml = options.hostHtml || esc(host);
    return stadium('<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">' +
        '<tbody><tr><td colspan="3" style="padding:0;"><hr style="border:0;border-top:1px solid #8a96a3;margin:6px 10px;" /></td></tr>' +
        '<tr><td colspan="3" style="padding:2px 6px;text-align:center;">' +
        '<b style="font-size:15px;font-weight:bold;color:#111;letter-spacing:0.2px;">¡Ha iniciado una Guerra de Clanes!</b>' +
        '</td></tr><tr><td colspan="3" style="padding:0;"><hr style="border:0;border-top:1px solid #8a96a3;margin:6px 10px;" /></td></tr>' +
        '<tr><td colspan="3" style="padding:0;"><table width="100%" cellspacing="0" cellpadding="0" ' +
        'style="border-collapse:collapse;table-layout:fixed;"><tbody><tr>' +
        '<td width="46%" align="right" valign="middle" style="padding:4px 6px 4px 4px;vertical-align:middle;">' +
        team(teamA) + logo(logoA, 'margin-left:6px;') +
        '</td><td width="8%" align="center" valign="middle" style="padding:4px 4px;vertical-align:middle;white-space:nowrap;">' +
        '<b style="font-size:14px;color:#111;">vs</b></td>' +
        '<td width="46%" align="left" valign="middle" style="padding:4px 4px 4px 6px;vertical-align:middle;">' +
        logo(logoB, 'margin-right:6px;') + team(teamB) +
        '</td></tr></tbody></table></td></tr><tr><td colspan="3" style="padding:0;"><hr style="border:0;border-top:1px solid #8a96a3;margin:6px 10px;" /></td></tr>' +
        '<tr><td colspan="3" style="padding:0 6px;"><ul style="margin:6px 0 8px 22px;padding:0;text-align:left;font-size:13px;line-height:1.45;color:#111;">' +
        '<li><b>Host:</b> ' + hostHtml + '</li><li><b>Formato:</b> ' + esc(format) +
        '</li><li><b>Modo:</b> ' + (lineups ? 'Clásica' : 'Total') + '</li><li><b>Jugadores:</b> ' + esc(size) + ' vs ' + esc(size) +
        '</li>' + (lineups ? '<li><b>Capitanes:</b> ' + esc(options.authA || '-') + ' y ' + esc(options.authB || '-') + '</li>' : '') +
        '</ul></td></tr><tr><td colspan="3" style="padding:4px 6px 6px;text-align:center;">' +
        (groupchat || !botRoom || !botNick || !warRoom ?
            (lineups ? 'Capitanes: abre .clansplay → Mi clan para registrar tu alineación en privado.' : 'Para participar: <b>.war join</b>') : button) +
        '</td></tr></tbody></table>').replace(/[\r\n]/g, '');
}

function orderedMatchups(war) {
    return war.type === 'lineups' && !war.tourRound ? [] :
        war.matchupOrder ? war.matchupOrder.map(id => (war.matchups || {})[id]).filter(Boolean) : Object.values(war.matchups || {});
}

function scores(war) {
    let result = { A: 0, B: 0 };
    for (let matchup of orderedMatchups(war)) {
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
    let rule = '<tr><td colspan="4" style="padding:0;"><hr style="border:0;border-top:1px solid #8a96a3;margin:6px 10px;" /></td></tr>';
    let html = '<table width="100%" cellspacing="0" cellpadding="0" ' +
        'style="border-collapse:collapse;font-size:11.5px;line-height:1.25;">' +
        '<tbody>' + rule + '<tr><td colspan="4" style="padding:2px 6px;text-align:center;">' +
        '<b style="font-size:14px;color:#0b5d1e;">' + teamA + '</b> [' + esc(score.A) + '] vs [' + esc(score.B) + '] ' +
        '<b style="font-size:14px;color:#0b5d1e;">' + teamB + '</b><br />' +
        '<span style="font-size:11.5px;color:#222;">' + esc(mode) + ' · ' + esc(war.format) + '</span></td></tr>' + rule;
    if (!plain) {
        html += '<tr><td colspan="4" style="padding:2px 6px;text-align:center;">' +
            '<b style="color:#c62828;">Rojo</b> = Perdió | <b style="color:#0b5d1e;">Verde</b> = Ganó' +
            '<br /><b style="color:#1b4f72;">¡Asegúrate de publicar el link de tu batalla en el chat!</b>' +
            '<br /><span style="font-size:11px;color:#222;">(Haz click sobre el nombre del rival para retarlo directamente)</span></td></tr>';
    }
    if (!war.tourRound) {
        let instructions = war.type === 'lineups' ?
            'Capitanes: ' + esc(war.authA) + ' y ' + esc(war.authB) + ' · Registrar alineaciones: .war reg' :
            war.custom ? 'Para participar: .cwar join, equipo' : 'Para participar: .war join';
        html += '<tr><td colspan="4" style="padding:2px 6px;text-align:center;">' +
            esc(war.size) + ' vs ' + esc(war.size) + ' · ' + instructions + '</td></tr>';
    }
    for (let matchup of orderedMatchups(war)) {
        let left = player(displayName ? displayName(matchup.from) : matchup.from, matchup.result === 2 ? '#0b5d1e' : matchup.result === 3 ? '#c62828' : '#111');
        let right = player(displayName ? displayName(matchup.to) : matchup.to, matchup.result === 3 ? '#0b5d1e' : matchup.result === 2 ? '#c62828' : '#111');
        let versus = 'vs';
        if (matchup.result === 1 && /^[a-z0-9-]+$/i.test(matchup.battleLink || '')) {
            versus = '<a href="/' + esc(matchup.battleLink) + '" room="' + esc(matchup.battleLink) +
                '" class="ilink">vs</a>';
            left = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + left + '</a>';
            right = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + right + '</a>';
        }
        let padding = plain ? '' : ' style="padding:2px 6px;"';
        html += '<tr><td align="right"' + padding + '>' + left +
            '</td><td align="center"' + padding + '>' + versus +
            '</td><td align="left"' + padding + '>' + right + '</td><td' + padding + '>' +
            (war.type === 'lineups' ? esc(matchup.tier || matchup.format || (Text.toId(war.format) === 'multitier' ? 'Tier sin asignar' : war.format)) : '') +
            '</td></tr>';
    }
    for (let bye of Object.keys(war.type === 'lineups' && !war.tourRound ? {} : war.byes || {})) {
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
    html = (html + rule + '</tbody></table>').replace(/[\r\n]/g, '');
    return plain ? html : stadium(html);
}

module.exports = render;
module.exports.announcement = announcement;
module.exports.stadium = stadium;
