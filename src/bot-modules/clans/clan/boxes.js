/**
 * Room HTML boxes shared by the clan text commands and the .clansplay window
 */

'use strict';

const Text = Tools('text');
const clanes = require('./clan.js');

function imageUrl(value) {
    let url = String(value || '');
    return url.length <= 200 && /^https?:\/\/[^\s"'<>\\]+$/i.test(url) ? url : '';
}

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

exports.infoBox = function (target, title) {
    let clan = clanes.getProfile(target);
    let numMembers = clanes.getMembers(target).length;
    let wars = Text.escapeHTML(clan.wins + clan.losses + clan.draws);
    let medalImages = Object.values(clan.medals || {}).map(medal => {
        let url = imageUrl(medal.logo);
        return url ? '&nbsp;<img src="' + Text.escapeHTML(url) + '" title="#' +
            Text.escapeHTML(medal.name) + ' - ' + Text.escapeHTML(medal.desc) + '" width="16" height="16">&nbsp;' : '';
    }).join('');
    clan.logo = imageUrl(clan.logo);
    clan.rating = Text.escapeHTML(clan.rating);
    clan.wins = Text.escapeHTML(clan.wins);
    clan.losses = Text.escapeHTML(clan.losses);
    clan.draws = Text.escapeHTML(clan.draws);
    return '<details><summary><b>Ficha de ' + Text.escapeHTML(title) + '</b> <font style="font-size: 8pt">(Click para ver ficha)</font></summary><div class="fichaclan"><table style="border-collapse: collapse ; width: 100%"><tbody><tr style="border: 1px solid #A30000   ; text-align: center ; padding: 0px ; height: 1px ; text-align: center ; background-color: rgba(238, 58, 58, .95)"><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Logo</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff ; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">' + Text.escapeHTML(clan.compname) + '</th><th style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; padding: 2px 5px ; border-style: solid ; border-width: 1px ; overflow: hidden ; word-break: normal ; border-color: #aaa ; color: #fff; font-weight: bold ; border-color: inherit ; text-align: center ; vertical-align: top">Información</th></tr><tr style="border: 1px solid #aaa ; text-align: center ; padding: 4px"><td style="border: 1px solid #aaa ; text-align: center ; padding: 0px ; width: 100px ; background-color: rgba(242,247,250,.98)"><br><img src="' + Text.escapeHTML(clan.logo) + '" width="80" height="80" style="border-radius: 10px"><br><br></td><br><td style="border: 1px solid #aaa ; text-align: left ; padding: 7px 8px 8px 6px ; color: black ; background-color: rgba(242,247,250,.98)"><b>Puntuación:</b><ul><li><b><font color=green> ' + clan.rating + '</font></b> Pr.</li></ul><b>Récord:</b><ul><li>Victorias:<b><font color=green> ' + clan.wins + '</font></b></li><li>Empates:<b> <font color=darkblue>' + clan.draws + '</font></b></li><li>Derrotas:<font color=red><b> ' + clan.losses + '</b></font></li><li>Medallas: <b>' + Text.escapeHTML(clanes.getMedalNumber(target)) + '</b></li></ul><center>' + medalImages + '</center></td><td style="border: 1px solid #aaa ; text-align: center ; padding: 4px ; width: 100px ; background-color: rgba(242,247,250,.98)"><font color=black><i class="fa fa-users fa-lg" title="Autoridades y Miembros" color=" black"></i><br><br><b>' + numMembers + '</b> Miembros<br><br><hr><br><i class="fa fa-shield fa-lg" title="Medallas y Trofeos" color=" black"></i><br><br><b>' + wars + '</b> Guerras</font></td></tr><td style="font-family: &quot;arial&quot; , sans-serif ; font-size: 13px ; font-weight: normal ; border: 1px solid #A30000   ; background-color: rgba(238, 58, 58, .95) ; text-align: center ; padding: 4px ; text-align: left; color: #fff" colspan="3"><center><i><b>"' + Text.escapeHTML(clan.lema) + '"</b></i></center></td></tbody></table><br></div></details>';
};
