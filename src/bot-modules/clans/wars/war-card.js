'use strict';

const Text = Tools('text');
const esc = value => Text.escapeHTML(value);
const imageUrl = require('../clan/boxes.js').imageUrl;
const BACKGROUND = 'https://i.postimg.cc/hPKqX1kV/800px-Estadio-Pokemon-2-SSBU.jpg';

// Showdown strips rgba() and layered backgrounds, so the veil is a hex color on an inner cell
function stadium(content) {
    return ('<table align="center" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f4f7fa" ' +
        'style="max-width:520px;border-collapse:collapse;color:#111;line-height:1.3;' +
        'background-image:url(' + BACKGROUND + ');background-size:cover;background-position:center;">' +
        '<tbody><tr><td style="padding:10px 14px;background-color:#f4f7faa6;">' + content +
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
        (lineups && options.tiers && options.tiers.length ? '<li><b>Tiers:</b> ' + esc(options.tiers.join(', ')) + '</li>' : '') +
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

const hr = margin => '<hr style="border:0;border-top:1px solid #6b7a88;margin:' + margin + ';" />';
const signed = value => (Number(value) > 0 ? '+' : '') + esc(Number(value));
const pointsColor = value => Number(value) > 0 ? '#0b5d1e' : Number(value) < 0 ? '#c62828' : '#111';

function render(war, final, linkRoom, displayName, plain) {
    let score = final || scores(war);
    let teamA = esc(war.teamA);
    let teamB = esc(war.teamB);
    let mode = war.type === 'lineups' ? 'Clásica' :
        war.type === 'total' ? 'Total' : 'Standard';
    let columns = '<td width="44%" align="right" style="vertical-align:middle;">';
    let center = '</td><td width="12%" align="center" style="vertical-align:middle;">';
    let right = '</td><td width="44%" align="left" style="vertical-align:middle;">';
    let table = '<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed;"><tbody>';
    let html = plain ? '<div style="text-align:center;"><b>' + teamA + '</b> [' + esc(score.A) + '] vs [' +
        esc(score.B) + '] <b>' + teamB + '</b><br />' + esc(mode) + ' · ' + esc(war.format) + '</div>' :
        hr('4px 4px 8px') + table + '<tr>' + columns +
        '<b style="font-size:16px;color:#0b5d1e;letter-spacing:0.3px;">' + teamA +
        '</b> <b style="font-size:14px;color:#111;">[' + esc(score.A) + ']</b>' + center +
        '<b style="font-size:13px;color:#111;letter-spacing:0.8px;">vs</b>' + right +
        '<b style="font-size:14px;color:#111;">[' + esc(score.B) + ']</b> ' +
        '<b style="font-size:16px;color:#0b5d1e;letter-spacing:0.3px;">' + teamB + '</b></td></tr>' +
        '<tr><td colspan="3" style="padding-top:3px;font-size:11.5px;color:#333;letter-spacing:0.2px;text-align:center;">' +
        esc(mode) + ' · ' + esc(war.format) + '</td></tr></tbody></table>' + hr('8px 4px 8px');
    if (!plain) {
        html += '<div style="padding:4px 6px 6px;line-height:1.45;text-align:center;">' +
            '<b style="color:#c62828;">Rojo</b> = Perdió &nbsp;|&nbsp; <b style="color:#0b5d1e;">Verde</b> = Ganó' +
            '<br /><b style="color:#1b4f72;font-size:12px;">¡Asegúrate de publicar el link de tu batalla en el chat!</b>' +
            '<br /><span style="font-size:11px;color:#2c3e50;">(Haz click sobre el nombre del rival para retarlo directamente)</span></div>';
    }
    if (!war.tourRound) {
        let instructions = war.type === 'lineups' ?
            'Capitanes: ' + esc(war.authA) + ' y ' + esc(war.authB) + ' · Registrar alineaciones: .war reg' :
            war.custom ? 'Para participar: .cwar join, equipo' : 'Para participar: .war join';
        html += '<div style="padding:2px 6px;text-align:center;">' +
            esc(war.size) + ' vs ' + esc(war.size) + ' · ' + instructions + '</div>';
    }
    let lineup = war.type === 'lineups';
    let colspan = lineup ? 4 : 3;
    html += plain ? '<table width="100%"><tbody>' :
        '<table width="100%" cellspacing="0" cellpadding="0" style="padding:6px 0 2px;border-collapse:collapse;table-layout:fixed;"><tbody>';
    let ordered = orderedMatchups(war);
    for (let index = 0; index < ordered.length; index++) {
        let matchup = ordered[index];
        let slotTier = !(war.tourRound > 1) && war.tiers && war.tiers[index];
        let left = player(displayName ? displayName(matchup.from) : matchup.from, matchup.result === 2 ? '#0b5d1e' : matchup.result === 3 ? '#c62828' : '#111');
        let right = player(displayName ? displayName(matchup.to) : matchup.to, matchup.result === 3 ? '#0b5d1e' : matchup.result === 2 ? '#c62828' : '#111');
        let versus = 'vs';
        if (matchup.result === 1 && /^[a-z0-9-]+$/i.test(matchup.battleLink || '')) {
            versus = '<a href="/' + esc(matchup.battleLink) + '" room="' + esc(matchup.battleLink) +
                '" class="ilink">vs</a>';
            left = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + left + '</a>';
            right = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + right + '</a>';
        }
        let padding = plain ? '' : ' style="padding:3px 8px;font-size:12.5px;vertical-align:middle;"';
        let width = value => plain ? '' : ' width="' + value + '%"';
        html += '<tr><td' + width(lineup ? 35 : 45) + ' align="right"' + padding + '>' + left +
            '</td><td' + width(lineup ? 8 : 10) + ' align="center"' + padding + '>' + versus +
            '</td><td' + width(lineup ? 35 : 45) + ' align="left"' + padding + '>' + right + '</td>' +
            (lineup ? '<td' + width(22) + ' align="left"' + padding + '>' +
                esc(matchup.tier || matchup.format || slotTier || (Text.toId(war.format) === 'multitier' ? 'Tier sin asignar' : war.format)) + '</td>' : '') +
            '</tr>';
    }
    for (let bye of Object.keys(war.type === 'lineups' && !war.tourRound ? {} : war.byes || {})) {
        html += '<tr><td colspan="' + colspan + '" style="padding:8px 6px 2px;font-size:12px;text-align:center;">' +
            player(displayName ? displayName(bye) : bye, 'green') + ' ha pasado a la siguiente ronda</td></tr>';
    }
    if (linkRoom && /^[a-z0-9-]+$/i.test(linkRoom)) {
        html += '<tr><td colspan="' + colspan + '" style="padding:6px;text-align:center;"><a href="/' +
            esc(linkRoom) + '"><button>Unirse</button></a></td></tr>';
    }
    html += '</tbody></table>' + (plain ? '' : hr('8px 4px 4px'));
    let card = plain ? html : stadium(html);
    if (final) {
        let winnerA = final.A > final.B;
        let winner = winnerA ? teamA : teamB;
        let loser = winnerA ? teamB : teamA;
        let colorA = final.A === final.B ? '#111' : winnerA ? '#0b5d1e' : '#c62828';
        let colorB = final.A === final.B ? '#111' : winnerA ? '#c62828' : '#0b5d1e';
        let result = hr('4px 4px 8px') + table + '<tr>' + columns +
            '<b style="font-size:17px;font-weight:bold;letter-spacing:0.4px;color:' + colorA + ';">' + teamA + '</b>' + center +
            '<b style="font-size:14px;color:#111;letter-spacing:0.8px;">vs</b>' + right +
            '<b style="font-size:17px;font-weight:bold;letter-spacing:0.4px;color:' + colorB + ';">' + teamB +
            '</b></td></tr><tr><td colspan="3">' + hr('8px 4px 10px') + '</td></tr><tr>' +
            '<td width="44%" align="right" style="vertical-align:middle;padding-right:10px;">' +
            '<b style="font-size:24px;line-height:1.1;color:' + colorA + ';">' + esc(final.A) + '</b>' + center +
            '<b style="font-size:18px;color:#556270;">-</b>' +
            '</td><td width="44%" align="left" style="vertical-align:middle;padding-left:10px;">' +
            '<b style="font-size:24px;line-height:1.1;color:' + colorB + ';">' + esc(final.B) + '</b></td></tr>' +
            '<tr><td colspan="3" style="padding:10px 8px 6px;text-align:center;font-size:14px;line-height:1.35;color:#111;">';
        if (final.A === final.B) {
            result += '<b>La guerra ha terminado en empate.</b>';
        } else {
            result += '<b>¡Felicidades <span style="color:#0b5d1e;">' + winner +
                '</span>, han ganado la Guerra ' + esc(war.format) + ' vs <span style="color:#c62828;">' + loser + '</span>!</b>';
        }
        result += '</td></tr>';
        if (final.points) {
            result += '<tr><td colspan="3" style="padding:2px 8px 8px;text-align:center;font-size:12.5px;line-height:1.4;color:#111;">';
            if (final.A === final.B) {
                result += 'Prestigio: <b>' + teamA + '</b> <b style="color:' + pointsColor(final.points.A) + ';">' + signed(final.points.A) +
                    '</b> &nbsp;|&nbsp; <b>' + teamB + '</b> <b style="color:' + pointsColor(final.points.B) + ';">' + signed(final.points.B) + '</b>';
            } else {
                let won = winnerA ? final.points.A : final.points.B;
                let lost = winnerA ? final.points.B : final.points.A;
                result += 'Prestigio ganado por <b>' + winner + '</b>: <b style="color:#0b5d1e;">' + signed(won) +
                    '</b> &nbsp;|&nbsp; Prestigio perdido por <b>' + loser + '</b>: <b style="color:#c62828;">' + signed(lost) + '</b>';
            }
            result += '</td></tr>';
        }
        result += '</tbody></table>' + hr('8px 4px 4px');
        card = '<table width="100%" cellspacing="0" cellpadding="0" align="center" style="max-width:520px;border-collapse:collapse;">' +
            '<tbody><tr><td>' + card + '</td></tr><tr><td style="height:8px;line-height:8px;font-size:1px;">&nbsp;</td></tr>' +
            '<tr><td>' + (plain ? result : stadium(result)) + '</td></tr></tbody></table>';
    }
    return card.replace(/[\r\n]/g, '');
}

module.exports = render;
module.exports.announcement = announcement;
module.exports.stadium = stadium;
