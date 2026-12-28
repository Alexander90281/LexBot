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
        return parsed.hostname && (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? url : '';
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
    let count = Object.keys(clan.members).length;
    let wars = Number(clan.wins) + Number(clan.draws) + Number(clan.losses);
    return ('<div class="fichaclan" style="border-radius:8px;overflow:hidden;background:linear-gradient(120deg, ' +
        colors.primary + ', ' + colors.secondary + ');color:' + colors.text + '">' +
        '<div style="padding:3px 8px;background:rgba(127,127,127,0.12)"><b>' + esc(clan.compname || clan.name) +
        ' [' + esc(clan.name) + ']</b></div><div style="display:flex;align-items:center;gap:8px;padding:4px 8px">' +
        (logo ? '<img src="' + esc(logo) + '" width="54" height="54" style="width:54px;height:54px;object-fit:contain">' : '') +
        '<div style="font-size:11.5px;line-height:1.2">' + esc(clan.rating) + ' Pr. · ' + count +
        (count === 1 ? ' miembro' : ' miembros') + '<br>Guerras: ' + esc(wars) + ' · Medallas: ' +
        Object.keys(clan.medals || {}).length + '<br>Récord: ' + esc(clan.wins) + 'V / ' +
        esc(clan.draws) + 'E / ' + esc(clan.losses) + 'D</div></div>' +
        '<div style="padding:3px 8px;background:rgba(127,127,127,0.12)"><i>&quot;' +
        esc(clan.lema) + '&quot;</i></div></div>').replace(/[\r\n]/g, '');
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
