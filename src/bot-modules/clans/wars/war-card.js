'use strict';

const Text = Tools('text');
const esc = value => Text.escapeHTML(value);
const imageUrl = require('../clan/boxes.js').imageUrl;
const BACKGROUND = 'https://i.postimg.cc/SRQ75GNX/images.png';
const INK = '#132a33';
const TEAL = '#0b4f6c';
const MUTED = '#36515c';
const WIN = '#126b3a';
const LOSS = '#a92a22';
const RULE = '#4d7782';
const PILL_BG = '#e6f3f5cc';
const MEDALLION_BG = '#fdfaf0';
const FONT_DISPLAY = "'Trebuchet MS',sans-serif";
const FONT_BODY = 'Verdana,sans-serif';

function stadium(content) {
    return ('<table align="center" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3ead2" ' +
        'style="max-width:520px;border:1px solid #2b6777;border-collapse:collapse;color:' + INK + ';line-height:1.3;' +
        'background-image:url(' + BACKGROUND + ');background-size:cover;background-position:center;">' +
        '<tbody><tr><td style="padding:10px 14px;background-color:#fcf8ea99;">' + content +
        '</td></tr></tbody></table>').replace(/[\r\n]/g, '');
}

function notice(innerHtml) {
    return ('<table width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3ead2" ' +
        'style="border-collapse:collapse;background:#f3ead2 url(' + BACKGROUND + ') center/cover;">' +
        '<tr><td style="padding:2px 8px;border-left:3px solid #2b6777;background-color:#fcf8ea99;' +
        'font-family:Verdana,sans-serif;font-size:10.5px;line-height:1.2;font-weight:normal;color:#132a33;">' +
        innerHtml.replace(/<\/?(?:b|strong)\b[^>]*>/gi, '') + '</td></tr></table>').replace(/[\r\n]/g, '');
}

const hr = margin => '<hr style="border:0;border-top:1px solid ' + RULE + ';margin:' + margin + ';" />';

function medallion(value, size, borderColor) {
    let url = imageUrl(value);
    if (!url) return '';
    url = url.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/&/g, '&amp;')
        .replace(/,/g, '&#44;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    return '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;border:2px solid ' +
        borderColor + ';background:' + MEDALLION_BG + ' url(' + url + ') center/cover;"></div>';
}

function tierPill(label) {
    return '<span style="display:inline-block;padding:2px 8px;border-radius:8px;background-color:' + PILL_BG +
        ';border:1px solid ' + RULE + ';color:' + TEAL + ';font-family:' + FONT_BODY +
        ';font-size:10px;font-weight:bold;white-space:nowrap;">' + esc(label) + '</span>';
}

function announcement(host, format, size, teamA, teamB, logoA, logoB, groupchat, options = {}) {
    let team = name => '<b style="font-family:' + FONT_DISPLAY + ';font-size:15px;font-weight:bold;color:' + TEAL + ';">' + esc(name) + '</b>';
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
    let label = text => '<b style="color:' + TEAL + ';">' + text + ':</b> ';
    return stadium('<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">' +
        '<tbody><tr><td colspan="3" style="padding:0;">' + hr('6px 10px') + '</td></tr>' +
        '<tr><td colspan="3" style="padding:2px 6px;text-align:center;">' +
        '<b style="font-family:' + FONT_DISPLAY + ';font-size:16px;font-weight:bold;color:' + INK + ';">¡Ha iniciado una Guerra de Clanes!</b>' +
        '</td></tr><tr><td colspan="3" style="padding:0;">' + hr('6px 10px') + '</td></tr>' +
        '<tr><td colspan="3" style="padding:0;"><table width="100%" cellspacing="0" cellpadding="0" ' +
        'style="border-collapse:collapse;table-layout:fixed;"><tbody><tr>' +
        '<td width="46%" align="right" valign="middle" style="vertical-align:middle;">' +
        '<table align="right" cellspacing="0" cellpadding="0"><tr><td style="padding:4px 6px;">' + team(teamA) +
        '</td><td>' + medallion(logoA, 56, TEAL) + '</td></tr></table></td>' +
        '<td width="8%" align="center" valign="middle" style="vertical-align:middle;">' +
        '<b style="font-family:' + FONT_DISPLAY + ';font-size:14px;color:' + INK + ';">VS</b></td>' +
        '<td width="46%" align="left" valign="middle" style="vertical-align:middle;">' +
        '<table align="left" cellspacing="0" cellpadding="0"><tr><td>' + medallion(logoB, 56, TEAL) +
        '</td><td style="padding:4px 6px;">' + team(teamB) + '</td></tr></table>' +
        '</td></tr></tbody></table></td></tr><tr><td colspan="3" style="padding:0;">' + hr('6px 10px') + '</td></tr>' +
        '<tr><td colspan="3" style="padding:0 6px;"><ul style="margin:6px 0 8px 22px;padding:0;text-align:left;font-family:' +
        FONT_BODY + ';font-size:12.5px;line-height:1.5;color:' + INK + ';">' +
        '<li>' + label('Host') + hostHtml + '</li><li>' + label('Formato') + esc(format) +
        '</li><li>' + label('Modo') + (lineups ? 'Clásica' : 'Total') + '</li><li>' + label('Jugadores') + esc(size) + ' vs ' + esc(size) +
        '</li>' + (lineups ? '<li>' + label('Capitanes') + esc(options.authA || '-') + ' y ' + esc(options.authB || '-') + '</li>' : '') +
        (lineups && options.tiers && options.tiers.length ? '<li>' + label('Tiers') + options.tiers.map(tierPill).join(' ') + '</li>' : '') +
        '</ul></td></tr><tr><td colspan="3" style="padding:4px 6px 6px;text-align:center;font-family:' + FONT_BODY + ';">' +
        (groupchat || !botRoom || !botNick || !warRoom ?
            (lineups ? 'Capitanes: abre .clansplay → Mi clan para registrar tu alineación en privado.' : 'Para participar: <b>.war join</b>') : button) +
        '</td></tr></tbody></table>');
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

const signed = value => (Number(value) > 0 ? '+' : '') + esc(Number(value));
const pointsColor = value => Number(value) > 0 ? WIN : Number(value) < 0 ? LOSS : INK;

function render(war, final, linkRoom, displayName, plain, logos = {}) {
    let score = final || scores(war);
    let teamA = esc(war.teamA);
    let teamB = esc(war.teamB);
    let mode = war.type === 'lineups' ? 'Clásica' :
        war.type === 'total' ? 'Total' : 'Standard';
    let columns = '<td width="44%" align="right" style="vertical-align:middle;">';
    let center = '</td><td width="12%" align="center" style="vertical-align:middle;">';
    let right = '</td><td width="44%" align="left" style="vertical-align:middle;">';
    let table = '<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed;"><tbody>';
    let versusHeader = '<b style="font-family:' + FONT_DISPLAY + ';font-size:13px;color:' + INK + ';letter-spacing:0.8px;">VS</b>';
    let clanName = (name, color, size) => '<b style="font-family:' + FONT_DISPLAY + ';font-size:' + size +
        'px;font-weight:bold;color:' + color + ';">' + name + '</b>';
    let clanRow = (left, leftLogo, rightName, rightLogo, size, leftRing, rightRing) =>
        '<table align="right" cellspacing="0" cellpadding="0"><tr><td style="vertical-align:middle;">' +
        medallion(leftLogo, size, leftRing) + '</td><td style="padding:0 4px;vertical-align:middle;">' + left +
        '</td></tr></table>' + center + versusHeader + right +
        '<table align="left" cellspacing="0" cellpadding="0"><tr><td style="padding:0 4px;vertical-align:middle;">' + rightName +
        '</td><td style="vertical-align:middle;">' + medallion(rightLogo, size, rightRing) + '</td></tr></table>';
    let html = plain ? '<div style="text-align:center;"><b>' + teamA + '</b> [' + esc(score.A) + '] vs [' +
        esc(score.B) + '] <b>' + teamB + '</b><br />' + esc(mode) + ' · ' + esc(war.format) + '</div>' :
        hr('4px 4px 8px') + table + '<tr>' + columns +
        clanRow(clanName(teamA, TEAL, 16) + ' <b style="color:' + INK + ';font-size:14px;">[' + esc(score.A) + ']</b>', logos.A,
            '<b style="color:' + INK + ';font-size:14px;">[' + esc(score.B) + ']</b> ' + clanName(teamB, TEAL, 16),
            logos.B, 32, TEAL, TEAL) + '</td></tr>' +
        '<tr><td colspan="3" style="padding-top:3px;text-align:center;font-family:' + FONT_BODY +
        ';font-size:10px;letter-spacing:1.2px;color:' + MUTED + ';text-transform:uppercase;">' +
        esc(mode) + ' · ' + esc(war.format) + '</td></tr></tbody></table>' + hr('8px 4px 8px');
    if (!plain) {
        html += '<div style="padding:4px 6px 6px;font-family:' + FONT_BODY + ';line-height:1.45;text-align:center;">' +
            '<b style="color:' + LOSS + ';">&#9679; Perdió</b> &nbsp;&middot;&nbsp; <b style="color:' + WIN + ';">&#9679; Ganó</b>' +
            '<br /><b style="color:' + TEAL + ';font-size:11.5px;">Publica el link de tu batalla en el chat</b>' +
            '<br /><span style="font-size:10.5px;color:' + MUTED + ';">(Haz clic en tu rival para retarlo)</span></div>';
    }
    if (!war.tourRound) {
        let instructions = war.type === 'lineups' ?
            'Capitanes: ' + esc(war.authA) + ' y ' + esc(war.authB) + ' · Registrar alineaciones: .war reg' :
            war.custom ? 'Para participar: .cwar join, equipo' : 'Para participar: .war join';
        html += '<div style="padding:2px 6px;text-align:center;font-family:' + FONT_BODY + ';">' +
            esc(war.size) + ' vs ' + esc(war.size) + ' · ' + instructions + '</div>';
    }
    let lineup = war.type === 'lineups';
    let colspan = lineup ? 4 : 3;
    html += plain ? '<table width="100%"><tbody>' :
        '<table width="100%" cellspacing="0" cellpadding="3" style="border-collapse:collapse;table-layout:fixed;font-family:' +
        FONT_BODY + ';font-size:12px;"><tbody>';
    let ordered = orderedMatchups(war);
    for (let index = 0; index < ordered.length; index++) {
        let matchup = ordered[index];
        let slotTier = !(war.tourRound > 1) && war.tiers && war.tiers[index];
        let left = player(displayName ? displayName(matchup.from) : matchup.from, matchup.result === 2 ? WIN : matchup.result === 3 ? LOSS : INK);
        let rightPlayer = player(displayName ? displayName(matchup.to) : matchup.to, matchup.result === 3 ? WIN : matchup.result === 2 ? LOSS : INK);
        let versus = 'vs';
        if (matchup.result === 1 && /^[a-z0-9-]+$/i.test(matchup.battleLink || '')) {
            versus = '<a href="/' + esc(matchup.battleLink) + '" room="' + esc(matchup.battleLink) +
                '" class="ilink">vs</a>';
            left = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + left + '</a>';
            rightPlayer = '<a href="/' + esc(matchup.battleLink) + '" class="ilink">' + rightPlayer + '</a>';
        }
        let width = value => plain || index ? '' : ' width="' + value + '%"';
        let tier = matchup.tier || matchup.format || slotTier || (Text.toId(war.format) === 'multitier' ? 'Tier sin asignar' : war.format);
        html += '<tr><td' + width(lineup ? 35 : 45) + ' align="right">' + left +
            '</td><td' + width(lineup ? 8 : 10) + ' align="center">' + versus +
            '</td><td' + width(lineup ? 35 : 45) + ' align="left">' + rightPlayer + '</td>' +
            (lineup ? '<td' + width(22) + ' align="left">' + (plain ? esc(tier) : tierPill(tier)) + '</td>' : '') +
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
        let tie = final.A === final.B;
        let winner = winnerA ? teamA : teamB;
        let loser = winnerA ? teamB : teamA;
        let colorA = tie ? INK : winnerA ? WIN : LOSS;
        let colorB = tie ? INK : winnerA ? LOSS : WIN;
        let result = hr('4px 4px 8px') + table + '<tr>' + columns +
            clanRow(clanName(teamA, colorA, 17), logos.A, clanName(teamB, colorB, 17), logos.B, 34,
                tie ? TEAL : colorA, tie ? TEAL : colorB) + '</td></tr><tr>' +
            columns + '<b style="font-family:' + FONT_DISPLAY + ';font-size:26px;line-height:1.1;color:' + colorA + ';">' + esc(final.A) + '</b>' +
            center + '<b style="color:' + RULE + ';font-size:18px;">&mdash;</b>' + right +
            '<b style="font-family:' + FONT_DISPLAY + ';font-size:26px;line-height:1.1;color:' + colorB + ';">' + esc(final.B) + '</b>' +
            '</td></tr><tr><td colspan="3">' + hr('8px 4px 10px') + '</td></tr>' +
            '<tr><td colspan="3" style="padding:0 8px 6px;text-align:center;font-family:' + FONT_BODY + ';line-height:1.35;color:' + INK + ';">';
        if (tie) {
            result += '<b>La guerra ha terminado en empate.</b>';
        } else {
            result += '<div style="font-family:' + FONT_DISPLAY + ';font-size:10px;font-weight:bold;letter-spacing:1.2px;color:' +
                TEAL + ';text-transform:uppercase;">¡FELICIDADES, CAMPEONES!</div>' +
                '<span style="font-family:' + FONT_BODY + ';font-size:13px;color:' + INK + ';"><b style="color:' + WIN + ';">' +
                winner + '</b> ha ganado la Guerra ' + esc(war.format) + ' <span style="white-space:nowrap;">vs <b style="color:' +
                LOSS + ';">' + loser + '</b></span></span>';
        }
        result += '</td></tr>';
        if (final.points) {
            let pointsCell = (team, value, border) => '<td width="50%" style="' + border + 'text-align:center;">' +
                '<div style="font-size:11px;color:' + MUTED + ';font-weight:bold;">' + team + '</div>' +
                '<b style="font-size:15px;color:' + pointsColor(value) + ';white-space:nowrap;">' + signed(value) + '</b></td>';
            result += '<tr><td colspan="3" style="padding:2px 8px 8px;text-align:center;font-family:' + FONT_BODY + ';">' +
                '<div style="font-size:10px;letter-spacing:1.2px;color:' + MUTED + ';font-weight:bold;">PRESTIGIO</div>' +
                '<table width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;font-family:' + FONT_BODY + ';"><tr>' +
                pointsCell(teamA, final.points.A, 'border-right:1px solid #8ea8ad;') +
                pointsCell(teamB, final.points.B, '') + '</tr></table></td></tr>';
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
module.exports.notice = notice;
