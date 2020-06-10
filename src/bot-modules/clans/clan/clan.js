/**
 * Bot Module: Clan System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const FileSystem = require('fs');
const Path = require('path');
const Text = Tools('text');
const color = Tools('util');

const war = require('../wars/war.js');

const clanDataFile = 'config/clans.json';
const warLogDataFile = 'config/warlog.json';

if (!FileSystem.existsSync(clanDataFile))
    FileSystem.writeFileSync(clanDataFile, '{}');

if (!FileSystem.existsSync(warLogDataFile))
    FileSystem.writeFileSync(warLogDataFile, '{}');

let clans = JSON.parse(FileSystem.readFileSync(clanDataFile).toString());
let warLog = JSON.parse(FileSystem.readFileSync(warLogDataFile).toString());

exports.clans = clans;
exports.warLog = warLog;

exports.setup = function (App) {
    exports.writeClanData = function () {
        FileSystem.writeFileSync(clanDataFile, JSON.stringify(clans));
    };

    exports.writeWarLogData = function () {
        FileSystem.writeFileSync(warLogDataFile, JSON.stringify(warLog));
    };

    exports.nameColor = function (name, bold) {
        return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
    };

    exports.resetClansRank = function () {
        for (let i in clans) {
            clans[i].rating = 1000;
        }
    };

    exports.getClansList = function (order) {
        let clanIds = {};
        let returnData = {};
        let clansList = Object.keys(clans).sort().join(",");
        clanIds = clansList.split(',');
        if (Text.toId(order) === 'puntos' || Text.toId(order) === 'rank') {
            let actualRank = -1;
            let actualclanId = null;
            for (let j in clanIds) {
                for (let f in clanIds) {
                    if (clans[clanIds[f]].rating > actualRank && !returnData[clanIds[f]]) {
                        actualRank = clans[clanIds[f]].rating;
                        actualclanId = clanIds[f];
                    }
                }
                if (actualclanId) {
                    returnData[actualclanId] = 1;
                    actualclanId = null;
                    actualRank = -1;
                }
            }
            return returnData;
        } else if (Text.toId(order) === 'members' || Text.toId(order) === 'miembros') {
            let actualMembers = -1;
            let actualclanId = null;
            for (let j in clanIds) {
                for (let f in clanIds) {
                    if (exports.getMembers(clanIds[f]).length > actualMembers && !returnData[clanIds[f]]) {
                        actualMembers = exports.getMembers(clanIds[f]).length;
                        actualclanId = clanIds[f];
                    }
                }
                if (actualclanId) {
                    returnData[actualclanId] = 1;
                    actualclanId = null;
                    actualMembers = -1;
                }
            }
            return returnData;
        } else {
            for (let g in clanIds) {
                returnData[clanIds[g]] = 1;
            }
            return returnData;
        }
    };

    exports.getClanName = function (clan) {
        let clanId = Text.toId(clan);
        return clans[clanId] ? clans[clanId].name : "";
    };

    exports.getRating = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (clans[clanId].wins > 10) {
            gxeClan = clans[clanId].wins * 100 / (clans[clanId].wins + clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: clans[clanId].wins,
            losses: clans[clanId].losses,
            draws: clans[clanId].draws,
            rating: clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
        };
    };

    exports.getProfile = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (clans[clanId].wins > 10) {
            gxeClan = clans[clanId].wins * 100 / (clans[clanId].wins + clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: clans[clanId].wins,
            losses: clans[clanId].losses,
            draws: clans[clanId].draws,
            rating: clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
            compname: clans[clanId].compname,
            logo: clans[clanId].logo,
            lema: clans[clanId].lema,
            medals: clans[clanId].medals,
        };
    };

    exports.getElementalData = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (clans[clanId].wins > 10) {
            gxeClan = clans[clanId].wins * 100 / (clans[clanId].wins + clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: clans[clanId].wins,
            losses: clans[clanId].losses,
            draws: clans[clanId].draws,
            rating: clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
            compname: clans[clanId].compname,
        };
    };

    exports.clancreate = function (name) {
        let id = Text.toId(name);
        if (clans[id]) {
            return null;
        }

        clans[id] = {
            name: name,
            members: {},
            wins: 0,
            losses: 0,
            draws: 0,
            rating: 1000,
            //otros datos de clanes
            compname: name,
            leaders: {},
            oficials: {},
            invitations: {},
            logo: "https://i.imgur.com/m6wMUiW.png",
            lema: "Lema no establecido",
            medals: {},
            searchingWar: null,
            bank: 0,
            shield: 0,
            boost: [0, 0, 0],
        };
        return true;
    };

    exports.clandelete = function (name) {
        let id = Text.toId(name);
        if (!clans[id]) {
            return null;
        }

        delete clans[id];
        if (warLog[id]) delete warLog[id];

        return true;
    };

    exports.getMembers = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        return Object.keys(clans[clanId].members);
    };

    exports.getInvitations = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }

        return Object.keys(clans[clanId].invitations);
    };

    exports.getAuthMembers = function (clan, authLevel) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        let returnMembers = {};
        let returnCode = "";
        let totalMembers = 0;
        let auxVar = 0;
        for (let c in clans[clanId].members) {
            if (exports.authMember(clanId, c) === authLevel || authLevel === "all") {
                returnMembers[c] = 1;
                totalMembers += 1;
            }
        }
        for (let m in returnMembers) {
            auxVar += 1;
            let member = App.userdata.getLastSeen(m);
            if (!member) {
                member = m;
            } else {
                member = member.name;
            }
            returnCode += exports.nameColor(member, true);
            if (auxVar < totalMembers) {
                returnCode += ", ";
            }
        }
        return returnCode;
    };

    exports.authMember = function (clan, member) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return 0;
        }
        let userid = Text.toId(member);
        if (clans[clanId].leaders[userid]) return 3;
        if (clans[clanId].oficials[userid] && clans[clanId].oficials[userid] === 2) return 2;
        if (clans[clanId].oficials[userid]) return 1;
        return 0;
    };

    exports.findClanFromMember = function (user) {
        let userId = Text.toId(user);
        for (let c in clans) {
            if (clans[c].members[userId]) {
                return clans[c].name;
            }
        }
        return null;
    };

    exports.setRanking = function (clan, dato) {
        dato = parseInt(dato);
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        if (dato > 0) {
            clans[clanId].rating = dato;
        } else {
            clans[clanId].rating = 0;
        }

        return true;
    };

    exports.setGxe = function (clan, wx, lx, tx) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        if (wx > 0) {
            clans[clanId].wins = parseInt(wx);
        } else {
            clans[clanId].wins = 0;
        }
        if (lx > 0) {
            clans[clanId].losses = parseInt(lx);
        } else {
            clans[clanId].losses = 0;
        }
        if (tx > 0) {
            clans[clanId].draws = parseInt(tx);
        } else {
            clans[clanId].draws = 0;
        }

        return true;
    };

    exports.setCompname = function (clan, clanTitle) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        if (clanTitle.length > 80) return null;
        clans[clanId].compname = clanTitle;

        return true;
    };

    exports.setLema = function (clan, text) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        if (text.length > 80) return null;
        clans[clanId].lema = text;

        return true;
    };

    exports.setLogo = function (clan, text) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        if (text.length > 200) return null;
        clans[clanId].logo = text;

        return true;
    };

    exports.clearInvitations = function (clan) {
        let clanId = Text.toId(clan);
        if (!clans[clanId]) {
            return null;
        }
        clans[clanId].invitations = {};

        return true;
    };

    exports.addMedal = function (clan, medalName, medalImage, desc) {
        let clanId = Text.toId(clan);
        let medalId = Text.toId(medalName);
        if (medalName.length > 80) return null;
        if (desc.length > 80) return null;
        if (!clans[clanId]) {
            return null;
        }
        if (!clans[clanId].medals[medalId]) {
            clans[clanId].medals[medalId] = {
                name: medalName,
                logo: medalImage,
                desc: desc,
            };
        } else {
            return null;
        }

        return true;
    };

    exports.deleteMedal = function (clan, medalName) {
        let clanId = Text.toId(clan);
        let medalId = Text.toId(medalName);
        if (!clans[clanId]) {
            return null;
        }
        if (!clans[clanId].medals[medalId]) return null;
        delete clans[clanId].medals[medalId];

        return true;
    };

    exports.getAllMedals = function (target) {
        let list = '';
        let clanId = Text.toId(target);
        let clan = exports.getProfile(target);
        for (let i in clans[clanId].medals) {
            list += '&nbsp;<img src="' + encodeURI(clan.medals[i].logo) + '" title="' + Text.escapeHTML(clan.medals[i].name) + ' - ' + Text.escapeHTML(clan.medals[i].desc) + '" width="16" height="16">&nbsp;' + ((Object.keys(clans[clanId].medals).length) === 1 ? '' : '|');
        }
        return list;
    };

    exports.getMedalNumber = function (target) {
        let clanId = Text.toId(target);
        let num = Object.keys(clans[clanId].medals).length;
        if (Object.keys(clans[clanId].medals).length === 0) return '0';
        return num;
    };

    exports.addMember = function (clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!clans[clanId] || exports.findClanFromMember(user)) {
            return null;
        }

        clans[clanId].members[userId] = 1;
        return true;
    };

    exports.removeMember = function (clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!clans[clanId] || !clans[clanId].members[userId]) {
            return null;
        }
        if (clans[clanId].oficials[userId]) {
            delete clans[clanId].oficials[userId];
        }
        if (clans[clanId].leaders[userId]) {
            delete clans[clanId].leaders[userId];
        }
        delete clans[clanId].members[userId];

        return true;
    };

    exports.addInvite = function (clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!clans[clanId] || exports.findClanFromMember(user)) {
            return null;
        }
        if (clans[clanId].invitations[userId]) return null;

        clans[clanId].invitations[userId] = 1;

        return true;
    };

    exports.aceptInvite = function (clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!clans[clanId] || exports.findClanFromMember(user)) {
            return null;
        }
        if (!clans[clanId].invitations[userId]) return null;
        clans[clanId].members[userId] = 1;
        delete clans[clanId].invitations[userId];

        return true;
    };

    exports.clanleader = function (clan, user) {
        let clanId = Text.toId(clan);
        let targetU = Text.toId(user);
        if (!clans[clanId]) {
            return null;
        }
        if (clans[clanId].leaders[targetU] || clans[clanId].leaders[targetU] !== undefined) return 'El usuario ya es líder de su clan.';
        if (clans[clanId].oficials[targetU] || clans[clanId].oficials[targetU] !== undefined) {
            delete clans[clanId].oficials[targetU];
        }
        clans[Text.toId(clan)].leaders[targetU] = 1;

        return true;
    };

    exports.addSubLeader = function (user) {
        let userId = Text.toId(user);
        let clanUser = exports.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (clans[clanId].oficials[userId] && clans[clanId].oficials[userId] === 2) return null;
        if (clans[clanId].leaders[userId]) {
            delete clans[clanId].leaders[userId];
        }
        clans[clanId].oficials[userId] = 2;

        return true;
    };

    exports.addOficial = function (user) {
        let userId = Text.toId(user);
        let clanUser = exports.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (clans[clanId].oficials[userId]) return null;
        if (clans[clanId].leaders[userId]) {
            delete clans[clanId].leaders[userId];
        }
        clans[clanId].oficials[userId] = 1;

        return true;
    };

    exports.deleteLeader = function (user) {
        let userId = Text.toId(user);
        let clanUser = exports.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (!clans[clanId].leaders[userId]) return null;
        delete clans[clanId].leaders[userId];

        return true;
    };

    exports.deleteOficial = function (user) {
        let userId = Text.toId(user);
        let clanUser = exports.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (!clans[clanId].oficials[userId]) return null;
        delete clans[clanId].oficials[userId];

        return true;
    };

    exports.setWarResult = function (clanA, clanB, scoreA, scoreB, warStyle, warSize) {
        let clanAId = Text.toId(clanA);
        let clanBId = Text.toId(clanB);
        let base = 40;
        let addPoints = { 'A': 0, 'B': 0 };
        let mayor, menor, style;

        if (!clans[clanAId] || !clans[clanBId]) {
            return null;
        }

        let ratingA = clans[clanAId].rating;
        let ratingB = clans[clanBId].rating;
        if (ratingA > ratingB) {
            mayor = ['A', ratingA];
            menor = ['B', ratingB];
        } else if (ratingA < ratingB) {
            mayor = ['B', ratingB];
            menor = ['A', ratingA];
        } else {
            mayor = ['A', 1000];
            menor = ['B', 1000];
        }

        if (warStyle === 'standard') style = 0;
        if (warStyle === 'total') style = 1;
        if (warStyle === 'lineups') style = 2;

        // Win mayor prest
        let win1 = Math.round(base * (menor[1] / mayor[1]) * (1 + 0.1 * warSize) * (1 + 0.1 * style));
        let losse1 = Math.round(base * (mayor[1] / menor[1]) * (1 + 0.05 * warSize) * (1 + 0.1 * style) * Math.exp(-(mayor[1]) / (1.5 * menor[1])));

        // Win menor prest
        let win2 = Math.round(base * (mayor[1] / menor[1]) * (1 + 0.1 * warSize) * (1 + 0.1 * style));
        let losse2 = Math.round(base * (menor[1] / mayor[1]) * (1 + 0.07 * warSize) * (1 + 0.1 * style) * Math.exp((mayor[1]) / (2.8 * menor[1])));

        losse1 = -losse1;
        losse2 = -losse2;

        if (scoreA > scoreB) {
            if (mayor[0] === 'A') {
                addPoints['A'] = exports.checkBoost(clanAId, win1);
                addPoints['B'] = exports.checkShield(clanBId, losse1);

                ++clans[clanAId].wins;
                ++clans[clanBId].losses;
            } else {
                // Gana el teamA pero tiene el menor prestigio
                addPoints['B'] = exports.checkShield(clanBId, losse2);
                addPoints['A'] = exports.checkBoost(clanAId, win2);

                ++clans[clanAId].wins;
                ++clans[clanBId].losses;
            }
        } else if (scoreA < scoreB) {
            // Gana el teamB y es el que tiene el mayor prestigio
            if (mayor[0] === 'B') {
                addPoints['B'] = exports.checkBoost(clanBId, win1);
                addPoints['A'] = exports.checkShield(clanAId, losse1);

                ++clans[clanAId].losses;
                ++clans[clanBId].wins;
            } else {
                // Gana el teamB pero tiene el menor prestigio
                addPoints['A'] = exports.checkShield(clanAId, losse2);
                addPoints['B'] = exports.checkBoost(clanBId, win2);

                ++clans[clanAId].losses;
                ++clans[clanBId].wins;
            }
        } else {
            addPoints['A'] = 0;
            addPoints['B'] = 0;
            ++clans[clanAId].draws;
            ++clans[clanBId].draws;
        }
        clans[clanAId].rating += (addPoints['A']);
        clans[clanBId].rating += (addPoints['B']);
        if (clans[clanAId].rating < 1000) clans[clanAId].rating = 1000;
        if (clans[clanBId].rating < 1000) clans[clanBId].rating = 1000;
        exports.writeClanData();

        return addPoints;
    };

    exports.logWarData = function (clanA, clanB, scoreA, scoreB, warStyle, warFormat, addPoints, warRound) {
        let warId = Text.toId(clanA);
        let f = new Date();
        let dateWar = f.getDate() + '/' + (f.getMonth() + 1) + '/' + f.getFullYear();
        if (!warLog[warId]) {
            warLog[warId] = {
                nWarsRegistered: 0,
                warData: {},
            };
        }
        if (warLog[warId].nWarsRegistered < 10) {
            warLog[warId].warData[warLog[warId].nWarsRegistered] = {
                dateWar: dateWar,
                against: exports.getClanName(clanB),
                scoreA: scoreA,
                scoreB: scoreB,
                warStyle: warStyle,
                warFormat: warFormat,
                warRound: warRound,
                addPoints: addPoints,
            };
            ++warLog[warId].nWarsRegistered;
        } else {
            let warDataAux = {};
            for (let t = 1; t < 10; ++t) {
                warDataAux[t - 1] = warLog[warId].warData[t];
            }
            warDataAux[9] = {
                dateWar: dateWar,
                against: exports.getClanName(clanB),
                scoreA: scoreA,
                scoreB: scoreB,
                warStyle: warStyle,
                warFormat: warFormat,
                warRound: warRound,
                addPoints: addPoints,
            };
            warLog[warId].warData = warDataAux;
        }
        exports.writeWarLogData();
    };

    exports.checkShield = function (clanId, points) {
        let shield = clans[clanId].shield;

        if (shield > 0) {
            if (shield === 30) {
                points = points * 0.7;
            } else if (shield === 20) {
                points = points * 0.8;
            }
        }

        //OG.setShieldPoints(clanId, 0);
        return parseInt(points);
    };

    exports.expirationBoost = function (clan) {
        let boost = clans[clan].boost;
        if (!clans[clan].boost || clans[clan].boost === undefined) {
            clans[clan].boost = [0, 0, 0];
            exports.writeClanData();
            return null;
        }
        let date = boost[0];
        let uses = boost[2];

        if (Date.now() - date < (48 * 60 * 60 * 1000)) {
            if (uses > 0) return null;
            return null;
        }
        clans[clan].boost = [0, 0, 0];
        exports.writeClanData();

        return true;
    };

    exports.resetWarLog = function () {
        warLog = {};
        warLog = warLog;
        exports.writeWarLogData();
    };

    exports.checkBoost = function (clanId, points) {
        let boost = clans[clanId].boost;
        if (exports.expirationBoost(clanId)) return points;

        let bonus = boost[1];

        if (bonus === 15) {
            points = points * 1.15;
        } else if (bonus === 20) {
            points = points * 1.2;
        } else if (bonus === 30) {
            points = points * 1.3;
        }

        boost[2] -= 1;
        if (boost[2] === 0) {
            clans[clanId].boost = [0, 0, 0];
            exports.writeClanData();
            return parseInt(points);
        }
        exports.writeClanData();

        return parseInt(points);
    };

    exports.getWarLogTable = function (clan) {
        let exportsTable = '<table style="border-radius: 5px 5px 0 0" width="100%" border="1" cellspacing="1" cellpadding="3"><tbody><tr style="background: #d82d2d ; color: #fff"><th>Fecha</th><th>Tier</th><th>Rival</th><th>Modo</th><th>Resultado</th><th>Matchups</th><th>Puntos</th><th>Rondas</th></tr>';
        let warLogId = Text.toId(clan);
        if (!warLog[warLogId]) return '<b>A&uacute;n no se ha registrado ninguna Guerra.</b>';
        let nWars = warLog[warLogId].nWarsRegistered;
        let resultName = '';
        let styleName = '';
        for (let t = 0; t < nWars; ++t) {
            exportsTable += '<tr>';
            resultName = '<font color=green>Victoria</font>';
            if (warLog[warLogId].warData[nWars - t - 1].scoreB > warLog[warLogId].warData[nWars - t - 1].scoreA) resultName = '<font color=red>Derrota</font>';
            if (warLog[warLogId].warData[nWars - t - 1].scoreB === warLog[warLogId].warData[nWars - t - 1].scoreA) resultName = '<font color=blue>Empate</font>';
            styleName = Text.toId(warLog[warLogId].warData[nWars - t - 1].warStyle);
            if (styleName === "standard") styleName = "Standard";
            if (styleName === "total") styleName = "Total";
            if (styleName === "lineups") styleName = "Cl&aacute;sica";
            exportsTable += '<tr style="background: #ffffff"><td align="center"><font color="black">' + warLog[warLogId].warData[nWars - t - 1].dateWar + '</font></td><td align="center"><font color="black">' +
                warLog[warLogId].warData[nWars - t - 1].warFormat + '</font></td><td align="center"><font color="black">' +
                warLog[warLogId].warData[nWars - t - 1].against + '</font></td><td align="center"><font color="black">' + styleName + '</font></td>' +
                '<td align="center">' + resultName + '</td><td align="center"><font color="black">' + warLog[warLogId].warData[nWars - t - 1].scoreA + ' - ' +
                warLog[warLogId].warData[nWars - t - 1].scoreB + '</font></td><td align="center"><font color="black">' + warLog[warLogId].warData[nWars - t - 1].addPoints +
                '</font></td><td align="center"><font color="black">Ronda ' + warLog[warLogId].warData[nWars - t - 1].warRound + '</font></td>';

            exportsTable += '</tr>';
        }
        exportsTable += '</tbody></table>';
        return exportsTable;
    };
};
