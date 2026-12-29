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

exports.colors = function (clan) {
    let primary = normalizeHex(clan.primaryColor, normalizeHex(clan.cardColor, DEFAULT_PRIMARY));
    let secondary = normalizeHex(clan.secondaryColor, DEFAULT_SECONDARY);
    let customText = normalizeHex(clan.textColor, '');
    return { primary: primary, secondary: secondary, customText: customText,
        text: customText || contrast(primary, secondary) };
};

exports.card = function (target) {
    let clan = clanes.clans[Text.toId(target)];
    let colors = exports.colors(clan);
    let logo = imageUrl(clan.logo);
    let count = Object.keys(clan.members || {}).length;
    let wars = Number(clan.wins) + Number(clan.draws) + Number(clan.losses);
    return ('<table cellspacing="0" cellpadding="0" width="100%" style="max-width:480px;border-collapse:collapse;">' +
        '<tr bgcolor="' + colors.primary + '" style="background-color:' + colors.primary + ';">' +
        '<td colspan="2" style="padding:3px 8px;border:none;"><font color="' + colors.text + '"><b>' +
        esc(clan.compname || clan.name || Text.toId(target)) + ' [' + esc(clan.name || Text.toId(target)) +
        ']</b></font></td></tr>' +
        '<tr bgcolor="' + colors.primary + '" style="background-color:' + colors.primary +
        ';background-image:linear-gradient(90deg, ' + colors.primary + ', ' + colors.secondary + ');border:none;">' +
        '<td width="64" align="center" valign="middle" style="padding:6px 4px 6px 8px;border:none;">' +
        (logo ? '<img src="' + logo.replace(/&/g, '&amp;') + '" width="54" height="54" alt="Clan logo" style="display:block;border:none;">' : '') +
        '</td><td style="padding:4px 8px;border:none;font-size:11.5px;line-height:1.25;"><font color="' +
        colors.text + '">' + esc(clan.rating) + ' Pr. · ' + count +
        (count === 1 ? ' miembro' : ' miembros') + '<br>Guerras: ' + esc(wars) + ' · Medallas: ' +
        Object.keys(clan.medals || {}).length + '<br>Récord: ' + esc(clan.wins) + 'V / ' +
        esc(clan.draws) + 'E / ' + esc(clan.losses) + 'D</font></td></tr>' +
        '<tr bgcolor="' + colors.secondary + '" style="background-color:' + colors.secondary + ';">' +
        '<td colspan="2" style="padding:3px 8px;border:none;"><font color="' + colors.text + '"><i>&quot;' +
        esc(clan.lema) + '&quot;</i></font></td></tr></table>').replace(/[\r\n]/g, '');
};

exports.infoBox = function (target) {
    let clan = clanes.clans[Text.toId(target)];
    return ('<details><summary>Ficha de ' + esc(clan.compname || clan.name) + '</summary>' +
        exports.card(target) + '</details>').replace(/[\r\n]/g, '');
};

exports.rankingBox = function (order, title) {
    let clansTable = '<details><summary><b>' + title + '</b> <font style="font-size: 8pt">(Click para ver ranking)</font></summary><table class="clanstable" style=" border-radius: 5px 5px 0 0;" width="100%" border="1" cellspacing="3" cellpadding="2" target="_blank"><tr style="background-color: rgba(238, 58, 58, .95) ; color: #fff;"><td style="border-radius: 5px 0 0 0;"><center><strong>Clan</strong></center></td><td><center><strong>Nombre</strong></center></td><td><center><strong>Miembros</strong></center></td><td><center><strong>Guerras</strong></center></td><td><center><strong>Prestigio</strong></center></td></tr>';
    let clansList = clanes.getClansList(Text.toId(order));
    for (let m in clansList) {
        let data = clanes.getElementalData(m);
        if (!data) continue;
        let members = clanes.getMembers(m);
        clansTable += '<tr style="background-color: rgba(242,247,250,.98)"><td><center><b><font color=red>' + Text.escapeHTML(clanes.getClanName(m)) + '</font></b></center></td><td><center><font color=black>' + Text.escapeHTML(data.compname) + '</font></center></td><td><center><font color=black>' + (members ? members.length : 0) + '</font></center></td><td><center><font color=black>' + Text.escapeHTML(data.wins + data.losses + data.draws) + '</font></center></td><td><center><font color=green><b>' + Text.escapeHTML(data.rating) + '</b></font></center></td></tr>';
    }
    clansTable += '<br></table><br></details>';
    return clansTable;
};
