/**
 * Bot Module: League System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const FileSystem = require('fs');
const Text = Tools('text');
const color = Tools('util');

const LeagueDataFile = 'config/leaguesdata.json';
const MedalDataFile = 'config/medalsdata.json';

if (!FileSystem.existsSync(LeagueDataFile))
    FileSystem.writeFileSync(LeagueDataFile, '{}');

if (!FileSystem.existsSync(MedalDataFile))
    FileSystem.writeFileSync(MedalDataFile, '{"data": {}, "users": {}}');

let league = JSON.parse(FileSystem.readFileSync(LeagueDataFile).toString());
let medal = JSON.parse(FileSystem.readFileSync(MedalDataFile).toString());

exports.league = league;
exports.medal = medal;

exports.setup = function (App) {
    exports.writeLeagueData = function () {
        FileSystem.writeFileSync(LeagueDataFile, JSON.stringify(league));
    };

    exports.writeMedalData = function () {
        FileSystem.writeFileSync(MedalDataFile, JSON.stringify(medal));
    };

    exports.nameColor = function (name, bold) {
        return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
    };

    exports.getAllMedals = function () {
        let list = '';
        for (let i in medal.data) {
            list += i + " | ";
        }
        return list;
    };

    exports.getMedalData = function (medalId) {
        medalId = Text.toId(medalId);
        if (!medal.data[medalId]) return null;
        return {
            name: medal.data[medalId].name,
            image: medal.data[medalId].image,
            width: medal.data[medalId].width,
            height: medal.data[medalId].height,
        };
    };

    exports.findMedal = function (leader, leagueid) {
        leader = Text.toId(leader);
        if (leagueid) {
            if (!league[leagueid]) return null;
            for (let j in league[leagueid].leaders) {
                if (Text.toId(league[leagueid].leaders[j].user) === leader) return j;
            }
            return null;
        }
        for (let i in league) {
            for (let j in league[i].leaders) {
                if (Text.toId(league[i].leaders[j].user) === leader) return j;
            }
        }
        return null;
    };

    exports.newMedal = function (medalId, name, image, w, h) {
        medalId = Text.toId(medalId);
        if (medal.data[medalId]) return null;
        medal.data[medalId] = {
            name: name,
            image: image,
            width: parseInt(w),
            height: parseInt(h),
        };
        exports.writeMedalData();
        return true;
    };

    exports.deleteMedal = function (medalId) {
        medalId = Text.toId(medalId);
        if (!medal.data[medalId]) return null;
        delete medal.data[medalId];
        let users = medal.users;
        for (let i in users) {
            if (medal.users[i][medalId]) {
                exports.removeMedal(medalId, i);
            }
        }
        exports.writeMedalData();
        return true;
    };

    exports.editMedal = function (medalId, param, data) {
        medalId = Text.toId(medalId);
        if (!medal.data[medalId]) return null;
        switch (Text.toId(param)) {
            case 'n':
                medal.data[medalId].name = data;
                break;
            case 'i':
                medal.data[medalId].image = data;
                break;
            case 'w':
                data = parseInt(data);
                if (!data) return null;
                medal.data[medalId].width = data;
                break;
            case 'h':
                data = parseInt(data);
                if (!data) return null;
                medal.data[medalId].height = data;
                break;
        }
        exports.writeMedalData();
        return true;
    };

    exports.haveMedal = function (medalId, userId) {
        userId = Text.toId(userId);
        medalId = Text.toId(medalId);
        if (!medal.users[userId] || !medal.users[userId][medalId]) return null;
        return true;
    };

    exports.giveMedal = function (medalId, userId) {
        userId = Text.toId(userId);
        medalId = Text.toId(medalId);
        if (!medal.users[userId]) medal.users[userId] = {};
        if (!medal.data[medalId] || medal.users[userId][medalId]) return null;
        medal.users[userId][medalId] = 1;
        exports.writeMedalData();
        return true;
    };

    exports.removeMedal = function (medalId, userId) {
        userId = Text.toId(userId);
        medalId = Text.toId(medalId);
        if (!medal.users[userId]) return null;
        if (!medal.users[userId][medalId]) return null;
        delete medal.users[userId][medalId];
        exports.writeMedalData();
        return true;
    };

    exports.getMedalRaw = function (userId) {
        userId = Text.toId(userId);
        if (medal.users[userId] === undefined || !medal.users[userId]) return '<center><b>Sin medallas por el momento.</b></center>';
        let generic = '', leagueMedals = '';
        let registeredMedals = {};
        let aux, aux2;
        for (let i in league) {
            aux = ''; aux2 = '';
            for (let n in league[i].leaders) {
                let img;
                if (medal.data[n].image !== undefined) {
                    img = encodeURI(medal.data[n].image);
                } else {
                    img = "https://i.imgur.com/BzbtesA.png"
                }
                if (medal.users[userId][n] && league[i].leaders[n].rank === "c") {
                    aux += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "g") {
                    aux += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "e") {
                    aux2 += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                }
            }
            if (aux !== '' && aux2 === '') {
                leagueMedals += "<h3><font color='black'>" + Text.escapeHTML(league[i].name) + "</font></h3>" + aux + "<br />";
            } else if (aux === '' && aux2 !== '') {
                leagueMedals += "<h3><font color='black'>" + Text.escapeHTML(league[i].name) + "</font></h3>" + aux2 + "<br />";
            } else if (aux !== '' && aux2 !== '') {
                leagueMedals += "<h3><font color='black'>" + Text.escapeHTML(league[i].name) + "</font></h3>" + aux2 + "<br /><br />" + aux + "<br />";
            }
        }
        for (let j in medal.users[userId]) {
            if (!registeredMedals[j]) {
                generic += '<img src="' + encodeURI(medal.data[j].image) + '" title="' + Text.escapeHTML(medal.data[j].name) + '" width="' + Text.escapeHTML(medal.data[j].width) + '" height="' + Text.escapeHTML(medal.data[j].height) + '" />&nbsp;';
            }
        }
        if (generic !== '') generic += "<br />";
        return "<center>" + generic + leagueMedals + "</center>";
    };

    exports.getMedalRawPM = function (userId) {
        userId = Text.toId(userId);
        if (medal.users[userId] === undefined || !medal.users[userId]) return '<center><b>Sin medallas por el momento.</b></center>';
        let generic = '', leagueMedals = '';
        let registeredMedals = {};
        let aux, aux2;
        for (let i in league) {
            aux = ''; aux2 = '';
            for (let n in league[i].leaders) {
                let img;
                if (medal.data[n].image !== undefined) {
                    img = encodeURI(medal.data[n].image);
                } else {
                    img = "https://i.imgur.com/BzbtesA.png"
                }
                if (medal.users[userId][n] && league[i].leaders[n].rank === "c") {
                    aux += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "g") {
                    aux += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "e") {
                    aux2 += '<img src="' + img + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                }
            }
            if (aux !== '' && aux2 === '') {
                leagueMedals += "<font color='black'><b>" + Text.escapeHTML(league[i].name) + "</b></font><br />" + aux + "<br />";
            } else if (aux === '' && aux2 !== '') {
                leagueMedals += "<font color='black'><b>" + Text.escapeHTML(league[i].name) + "</b></font><br />" + aux2 + "<br />";
            } else if (aux !== '' && aux2 !== '') {
                leagueMedals += "<font color='black'><b>" + Text.escapeHTML(league[i].name) + "</b></font><br />" + aux2 + "<br /><br />" + aux + "<br />";
            }
        }
        for (let j in medal.users[userId]) {
            if (!registeredMedals[j]) {
                generic += '<img src="' + encodeURI(medal.data[j].image) + '" title="' + Text.escapeHTML(medal.data[j].name) + '" width="' + Text.escapeHTML(medal.data[j].width) + '" height="' + Text.escapeHTML(medal.data[j].height) + '" />&nbsp;';
            }
        }
        if (generic !== '') generic += "<br />";
        return "<center>" + generic + leagueMedals + "</center>";
    };

    exports.getMedalQuery = function (userId) {
        userId = Text.toId(userId);
        if (!medal.users[userId]) return '<center><b>Sin medallas por el momento.</b></center>';
        let generic = '', leagueMedals = '';
        let registeredMedals = {};
        let aux, aux2;
        for (let i in league) {
            aux = ''; aux2 = '';
            for (let n in league[i].leaders) {
                if (medal.users[userId][n] && league[i].leaders[n].rank === "c") {
                    aux += '<img src="' + encodeURI(medal.data[n].image) + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "g") {
                    aux += '<img src="' + encodeURI(medal.data[n].image) + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                } else if (medal.users[userId][n] && league[i].leaders[n].rank === "e") {
                    aux2 += '<img src="' + encodeURI(medal.data[n].image) + '" title="' + Text.escapeHTML(medal.data[n].name) + '" width="' + Text.escapeHTML(medal.data[n].width) + '" height="' + Text.escapeHTML(medal.data[n].height) + '" />&nbsp;';
                    registeredMedals[n] = 1;
                }
            }
            if (aux !== '' && aux2 === '') {
                leagueMedals += "<h3>" + Text.escapeHTML(league[i].name) + "</h3>" + aux + "<br />";
            } else if (aux === '' && aux2 !== '') {
                leagueMedals += "<h3>" + Text.escapeHTML(league[i].name) + "</h3>" + aux2 + "<br />";
            } else if (aux !== '' && aux2 !== '') {
                leagueMedals += "<h3>" + Text.escapeHTML(league[i].name) + "</h3>" + aux2 + "<br /><br />" + aux + "<br />";
            }
        }
        for (let j in medal.users[userId]) {
            if (!registeredMedals[j]) {
                generic += '<img src="' + encodeURI(medal.data[j].image) + '" title="' + Text.escapeHTML(medal.data[j].name) + '" width="' + Text.escapeHTML(medal.data[j].width) + '" height="' + Text.escapeHTML(medal.data[j].height) + '" />&nbsp;';
            }
        }
        if (generic !== '') generic += "<br />";
        return "<center>" + generic + leagueMedals + "</center>";
    };

    exports.resetMedals = function (user) {
        let userid = Text.toId(user);
        medal.users[userid] = {};
        medal.users[userid] = medal.users[userid];
        exports.writeMedalData();
    };

    exports.getAllLeagues = function () {
        let list = '';
        for (let i in league) {
            list += i + " | ";
        }
        return list;
    };

    exports.getLeagueData = function (leagueId) {
        leagueId = Text.toId(leagueId);
        if (!league[leagueId]) return null;
        return {
            name: league[leagueId].name,
            room: league[leagueId].room,
            owner: league[leagueId].owner,
            leaders: league[leagueId].leaders,
        };
    };

    exports.findLeagueFromName = function (leagueName) {
        let leagueNameId = Text.toId(leagueName);
        for (let i in league) {
            if (Text.toId(league[i].name) === leagueNameId) return i;
        }
        return null;
    };

    exports.findLeagueFromRoom = function (room) {
        let roomid = Text.toId(room);
        for (let i in league) {
            if (Text.toId(league[i].room) === roomid) return i;
        }
        return null;
    };

    exports.findLeagueFromOwner = function (user) {
        let userid = Text.toId(user);
        for (let i in league) {
            if (Text.toId(league[i].owner) === userid) return i;
        }
        return null;
    };

    exports.findLeagueFromLeader = function (leader) {
        leader = Text.toId(leader);
        for (let i in league) {
            for (let j in league[i].leaders) {
                if (Text.toId(league[i].leaders[j].user) === leader) return i;
            }
        }
        return null;
    };

    exports.findLeague = function (data, room) {
        let leagueId = Text.toId(data);
        if (league[leagueId]) return leagueId;
        leagueId = exports.findLeagueFromName(data);
        if (leagueId) return leagueId;
        leagueId = exports.findLeagueFromRoom(room);
        if (leagueId) return leagueId;
        return null;
    };

    exports.newLeague = function (leagueId, name, owner) {
        leagueId = Text.toId(leagueId);
        if (league[leagueId]) return null;
        league[leagueId] = {
            name: name,
            owner: owner,
            leaders: {},
        };
        exports.writeLeagueData();
        return true;
    };

    exports.deleteLeague = function (leagueId) {
        leagueId = Text.toId(leagueId);
        if (!league[leagueId]) return null;
        delete league[leagueId];
        exports.writeLeagueData();
        return true;
    };

    exports.editLeague = function (leagueId, param, data) {
        leagueId = Text.toId(leagueId);
        if (!league[leagueId]) return null;
        switch (Text.toId(param)) {
            case 'n':
                league[leagueId].name = data;
                break;
            case 'r':
                league[leagueId].room = data;
                break;
        }
        exports.writeLeagueData();
        return true;
    };

    exports.addLeader = function (leagueId, user, rank, medalId) {
        leagueId = Text.toId(leagueId);
        medalId = Text.toId(medalId);
        if (!league[leagueId] || league[leagueId].leaders[medalId] || !medal.data[medalId]) return null;
        league[leagueId].leaders[medalId] = {
            user: user,
            rank: rank,
        };
        exports.writeLeagueData();
        return true;
    };

    exports.removeLeader = function (leagueId, medalId) {
        leagueId = Text.toId(leagueId);
        medalId = Text.toId(medalId)
        if (!league[leagueId] || !league[leagueId].leaders[medalId]) return null;
        delete league[leagueId].leaders[medalId];
        exports.writeLeagueData();
        return true;
    };

    exports.getLeagueTable = function (leagueId) {
        if (!league[leagueId]) return 'La liga especificada no está registrada en el servidor';
        let html = '', medalHTML = '';
        let c = null, e = null, g = null;
        html += '<div style="background:url(https://encrypted-tbn0.gstatic.com/images?q=tbn%3AANd9GcTwN35FuoR6bKIiunNaLbSF85PXpTAWaTmpwSay_nS6wCgywepc&usqp=CAU); background-size: 100% 100% ; box-sizing: border-box ; min-height: 150px ; padding: 10px 20px ; border-radius: 8px ; box-shadow: inset 0 0 20px 5px rgba(0 , 0 , 0 , 0.2) , 0 0 0 1px rgba(0 , 0 , 0 , 0.35) ; border: 1px dashed #555 ; position: relative ; overflow-y: hidden"><center><font size="4" color="black"><b>' + league[leagueId].name + '</b></font></center><br />';
        let owner = App.userdata.getLastSeen(league[leagueId].owner);
        if (!owner || owner === null) { owner = league[leagueId].owner; } else { owner = owner.name; }
        html += '<font color="black"><b>Dueño:</b></font> ' + exports.nameColor(owner, true) + '<br />';
        html += '<font color="black"><b>Campeon:</b></font> ';
        for (let i in league[leagueId].leaders) {
            if (league[leagueId].leaders[i].rank === "c") {
                c = true;
                let userdata = App.userdata.getLastSeen(league[leagueId].leaders[i].user);
                if (!userdata || userdata === null) { userdata = league[leagueId].leaders[i].user; } else { userdata = userdata.name; }
                html += exports.nameColor(userdata, true) + '&nbsp;&nbsp;'
                if (medal.data[i]) medalHTML += '<img src="' + encodeURI(medal.data[i].image) + '" title="' + Text.escapeHTML(medal.data[i].name) + '" width="' + Text.escapeHTML(medal.data[i].width) + '" height="' + Text.escapeHTML(medal.data[i].height) + '" />&nbsp;';
            }
        }
        if (!c) html += '<font color="black"><i>(vacio)</i></font>';
        html += '<br /><font color="black"><b>Elite:</b></font> ';
        for (let i in league[leagueId].leaders) {
            if (league[leagueId].leaders[i].rank === "e") {
                e = true;
                let userdata = App.userdata.getLastSeen(league[leagueId].leaders[i].user);
                if (!userdata || userdata === null) { userdata = league[leagueId].leaders[i].user; } else { userdata = userdata.name; }
                html += exports.nameColor(userdata, true) + '&nbsp;&nbsp;'
                if (medal.data[i]) medalHTML += '<img src="' + encodeURI(medal.data[i].image) + '" title="' + Text.escapeHTML(medal.data[i].name) + '" width="' + Text.escapeHTML(medal.data[i].width) + '" height="' + Text.escapeHTML(medal.data[i].height) + '" />&nbsp;';
            }
        }
        if (!e) html += '<font color="black"><i>(vacio)</i></font>';
        html += '<br /><font color="black"><b>Lideres:</b></font> ';
        for (let i in league[leagueId].leaders) {
            if (league[leagueId].leaders[i].rank === "g") {
                g = true;
                let userdata = App.userdata.getLastSeen(league[leagueId].leaders[i].user);
                if (!userdata || userdata === null) { userdata = league[leagueId].leaders[i].user; } else { userdata = userdata.name; }
                html += exports.nameColor(userdata, true) + '&nbsp;&nbsp;'
                if (medal.data[i]) medalHTML += '<img src="' + encodeURI(medal.data[i].image) + '" title="' + Text.escapeHTML(medal.data[i].name) + '" width="' + Text.escapeHTML(medal.data[i].width) + '" height="' + Text.escapeHTML(medal.data[i].height) + '" />&nbsp;';
            }
        }
        if (!g) html += '<font color="black"><i>(vacio)</i></font>';
        html += '<br /><hr />' + medalHTML + '<br /></div>';
        return html;
    };
};
