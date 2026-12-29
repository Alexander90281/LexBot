/**
 * Room HTML boxes shared by the clan text commands and the .clansplay window
 */

'use strict';

const Text = Tools('text');
const clanes = require('./clan.js');
const normalizeHex = require('../../../tools/card-colors.js').normalizeHex;

const DEFAULT_PRIMARY = '#e8f4f2';
const DEFAULT_SECONDARY = '#d9e8f5';
const esc = value => Text.escapeHTML(value);

function imageUrl(value) {
    let url = String(value || '');
    if (url.length > 200 || !/^https?:\/\/[^\s"'<>\\]+$/i.test(url)) return '';
    try {
        let parsed = new URL(url);
        if (!parsed.hostname) return '';
        // Showdown rejects the whole page unless image URLs start with a literal https://
        return url.replace(/^https?:\/\//i, 'https://');
    } catch (err) {
        if (!(err instanceof TypeError)) throw err;
        return '';
    }
}

exports.imageUrl = imageUrl;

function luminance(hex) {
    let digits = hex.slice(1);
    if (digits.length === 3) digits = digits.split('').map(c => c + c).join('');
    let rgb = [0, 2, 4].map(i => parseInt(digits.slice(i, i + 2), 16) / 255)
        .map(c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(primary, secondary) {
    let light = (luminance(primary) + luminance(secondary)) / 2;
    return light > 0.179 ? '#000000' : '#ffffff';
}

function readableText(background) {
    let light = luminance(background);
    return light > 0.179 ? '#000000' : '#ffffff';
}

exports.colors = function (clan) {
    let primary = normalizeHex(clan.primaryColor, normalizeHex(clan.cardColor, DEFAULT_PRIMARY));
    let secondary = normalizeHex(clan.secondaryColor, DEFAULT_SECONDARY);
    let customText = normalizeHex(clan.textColor, '');
    return { primary: primary, secondary: secondary, customText: customText,
        text: customText || contrast(primary, secondary) };
};

// One row with two cells keeps large rosters within the private page size limit
function memberTable(names) {
    if (!names.length) return '';
    let count = names.length;
    let size = count <= 10 ? [12, 1.3] : count <= 16 ? [11, 1.25] : count <= 24 ? [10, 1.2] :
        count <= 36 ? [9, 1.15] : [8.5, 1.1];
    let half = Math.ceil(count / 2);
    let right = names.slice(half);
    if (right.length < half) right.push('&nbsp;');
    let cell = (padding, list) => '<td width="50%" style="padding:' + padding + ';vertical-align:top;">' +
        list.join('<br>') + '</td>';
    return '<table width="100%" cellspacing="0" cellpadding="0" style="font-size:' + size[0] + 'px;line-height:' +
        size[1] + ';"><tr>' + cell('1px 6px 1px 0', names.slice(0, half)) + cell('1px 0 1px 6px', right) + '</tr></table>';
}

exports.card = function (target) {
    let clan = clanes.clans[Text.toId(target)] || {};
    let colors = exports.colors(clan);
    let logo = imageUrl(clan.logo);
    let score = value => {
        let number = Number(value);
        return Number.isFinite(number) && number >= 0 ? number : 0;
    };
    let wins = score(clan.wins);
    let draws = score(clan.draws);
    let losses = score(clan.losses);
    let wars = clan.wars === undefined || clan.wars === null ? wins + draws + losses : score(clan.wars);
    let safe = value => esc(value).replace(/,/g, '&#44;');
    let members = memberTable(Object.keys(clan.members || {}).map(safe));
    let primaryText = colors.customText || readableText(colors.primary);
    let secondaryText = colors.customText || readableText(colors.secondary);
    return ('<table width="100%" cellspacing="0" cellpadding="5" bgcolor="' + colors.primary +
        '" style="background: linear-gradient(90deg, ' + colors.primary + ', ' + colors.secondary + ')"><tr>' +
        '<td width="58%" valign="top" bgcolor="' + colors.primary + '" style="background: transparent"><center><font color="' +
        primaryText + '"><b>Clan - ' + safe(clan.compname || clan.name || Text.toId(target)) +
        '</b></font></center><table cellspacing="0" cellpadding="4"><tr>' +
        '<td valign="top" style="background:transparent; border:0;">' +
        (logo ? '<img src="' + logo.replace(/&/g, '&amp;').replace(/,/g, '&#44;') +
            '" width="80" height="80" border="0" alt="Clan logo" style="background:transparent; border:0;">' : '') +
        '</td><td valign="top"><font color="' + primaryText + '">Guerras: ' + wars +
        '<br>Victorias: ' + wins + '<br>Empates: ' + draws + '<br>Derrotas: ' + losses +
        '</font></td></tr></table></td><td width="42%" valign="top" bgcolor="' + colors.primary +
        '" style="background: transparent"><font color="' + primaryText + '"><center><b>Miembros</b></center>' + members +
        '</font></td></tr><tr><td colspan="2" bgcolor="' + colors.secondary + '"><font color="' +
        secondaryText + '">LEMA: <i>"' + safe(clan.lema) + '"</i></font></td></tr></table>').replace(/[\r\n]/g, '');
};

exports.infoBox = function (target) {
    let clan = clanes.clans[Text.toId(target)];
    return ('<details><summary>Ficha de ' + esc(clan.compname || clan.name) + '</summary>' +
        exports.card(target) + '</details>').replace(/[\r\n]/g, '');
};

exports.rankingBox = function (order, title) {
    let clansTable = '<details><summary><b>' + title + '</b> <font style="font-size: 8pt">(Click para ver ranking)</font></summary><table class="clanstable" style=" border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="3" cellpadding="2" target="_blank"><tr style="background-color: rgba(238, 58, 58, .95) ; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong>Clan</strong></center></td><td><center><strong>Nombre</strong></center></td><td><center><strong>Miembros</strong></center></td><td><center><strong>Guerras</strong></center></td><td><center><strong>Prestigio</strong></center></td></tr>';
    let orderId = Text.toId(order);
    let clansList = orderId === 'rank' || orderId === 'puntos' ?
        clanes.getRankedClanIds() : Object.keys(clanes.getClansList(orderId));
    for (let m of clansList) {
        let data = clanes.getElementalData(m);
        if (!data) continue;
        let members = clanes.getMembers(m);
        let wars = (Number(data.wins) || 0) + (Number(data.losses) || 0) + (Number(data.draws) || 0);
        clansTable += '<tr style="background-color: rgba(242,247,250,.98)"><td><center><b><font color=red>' + Text.escapeHTML(clanes.getClanName(m) || m) + '</font></b></center></td><td><center><font color=black>' + Text.escapeHTML(data.compname || m) + '</font></center></td><td><center><font color=black>' + (members ? members.length : 0) + '</font></center></td><td><center><font color=black>' + Text.escapeHTML(wars) + '</font></center></td><td><center><font color=green><b>' + Text.escapeHTML(data.rating || 0) + '</b></font></center></td></tr>';
    }
    clansTable += '<br></table><br></details>';
    return clansTable;
};
