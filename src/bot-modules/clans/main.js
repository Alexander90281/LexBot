/**
 * Bot Module: Clans System
 * Made by: AlfaStorm
 * Original for server: Ecuacion
 */

'use strict';

const Text = Tools('text');
const color = Tools('util');

class Clan {
    constructor(App) {
        this.db = App.dam.getDataBase('clans.json');
        this.data = this.db.data;
        if (!this.data.clans) {
            this.data.clans = {};
        }
        this.clans = this.data.clans;
    }

    nameColor(name, bold) {
        return (bold ? "<b>" : "") + "<font color=" + color.hashColor(name) + ">" + Text.escapeHTML(name) + "</font>" + (bold ? "</b>" : "");
    }

    save() {
        this.db.write();
    }

    resetClansRank() {
        for (let i in this.clans) {
            this.clans[i].rating = 1000;
        }
    }

    getClansList(order) {
        let clanIds = {};
        let returnData = {};
        let clansList = Object.keys(this.clans).sort().join(",");
        clanIds = clansList.split(',');
        if (Text.toId(order) === 'puntos' || Text.toId(order) === 'rank') {
            let actualRank = -1;
            let actualclanId = null;
            for (let j in clanIds) {
                for (let f in clanIds) {
                    if (this.clans[clanIds[f]].rating > actualRank && !returnData[clanIds[f]]) {
                        actualRank = this.clans[clanIds[f]].rating;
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
                    if (this.getMembers(clanIds[f]).length > actualMembers && !returnData[clanIds[f]]) {
                        actualMembers = this.getMembers(clanIds[f]).length;
                        actualclanId = clanIds[f];
                    }
                }
                if (actualclanId) {
                    returnData[actualclanId] = 1;
                    actualclanId = false;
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
    }

    getClanName(clan) {
        let clanId = Text.toId(clan);
        return this.clans[clanId] ? this.clans[clanId].name : "";
    }

    getRating(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (this.clans[clanId].wins > 10) {
            gxeClan = this.clans[clanId].wins * 100 / (this.clans[clanId].wins + this.clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: this.clans[clanId].wins,
            losses: this.clans[clanId].losses,
            draws: this.clans[clanId].draws,
            rating: this.clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
        };
    }

    getProfile(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (this.clans[clanId].wins > 10) {
            gxeClan = this.clans[clanId].wins * 100 / (this.clans[clanId].wins + this.clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: this.clans[clanId].wins,
            losses: this.clans[clanId].losses,
            draws: this.clans[clanId].draws,
            rating: this.clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
            compname: this.clans[clanId].compname,
            logo: this.clans[clanId].logo,
            lema: this.clans[clanId].lema,
            medals: this.clans[clanId].medals,
        };
    }

    getElementalData(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        let gxeClan;
        if (this.clans[clanId].wins > 10) {
            gxeClan = this.clans[clanId].wins * 100 / (this.clans[clanId].wins + this.clans[clanId].losses);
        } else {
            gxeClan = 0;
        }
        return {
            wins: this.clans[clanId].wins,
            losses: this.clans[clanId].losses,
            draws: this.clans[clanId].draws,
            rating: this.clans[clanId].rating,
            gxe: gxeClan,
            gxeint: Math.floor(gxeClan),
            compname: this.clans[clanId].compname,
        };
    }

    clancreate(name) {
        let id = Text.toId(name);
        if (this.clans[id]) {
            return null;
        }

        this.clans[id] = {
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
            logo: "",
            lema: "Lema no establecido",
            medals: {},
            searchingWar: false,
            bank: 0,
            shield: 0,
            boost: [0, 0, 0],
        };
        return true;
    }

    clandelete(name) {
        let id = Text.toId(name);
        if (!this.clans[id]) {
            return null;
        }

        delete this.clans[id];

        return true;
    }

    getMembers(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        return Object.keys(this.clans[clanId].members);
    }

    getInvitations(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }

        return Object.keys(this.clans[clanId].invitations);
    }

    getAuthMembers(clan, authLevel) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        let returnMembers = {};
        let returnCode = "";
        let totalMembers = 0;
        let auxVar = 0;
        for (let c in this.clans[clanId].members) {
            if (this.authMember(clanId, c) === authLevel || authLevel === "all") {
                returnMembers[c] = 1;
                totalMembers += 1;
            }
        }
        for (let m in returnMembers) {
            auxVar += 1;
            returnCode += this.nameColor(m, true);
            if (auxVar < totalMembers) {
                returnCode += ", ";
            }
        }
        return returnCode;
    }

    authMember(clan, member) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return 0;
        }
        let userid = Text.toId(member);
        if (this.clans[clanId].leaders[userid]) return 3;
        if (this.clans[clanId].oficials[userid] && this.clans[clanId].oficials[userid] === 2) return 2;
        if (this.clans[clanId].oficials[userid]) return 1;
        return 0;
    }

    findClanFromMember(user) {
        let userId = Text.toId(user);
        for (let c in this.clans) {
            if (this.clans[c].members[userId]) {
                return this.clans[c].name;
            }
        }
        return null;
    }

    setRanking(clan, dato) {
        dato = parseInt(dato);
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        if (dato > 0) {
            this.clans[clanId].rating = dato;
        } else {
            this.clans[clanId].rating = 0;
        }

        return true;
    }

    setGxe(clan, wx, lx, tx) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        if (wx > 0) {
            this.clans[clanId].wins = parseInt(wx);
        } else {
            this.clans[clanId].wins = 0;
        }
        if (lx > 0) {
            this.clans[clanId].losses = parseInt(lx);
        } else {
            this.clans[clanId].losses = 0;
        }
        if (tx > 0) {
            this.clans[clanId].draws = parseInt(tx);
        } else {
            this.clans[clanId].draws = 0;
        }

        return true;
    }

    setCompname(clan, clanTitle) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        if (clanTitle.length > 80) return null;
        this.clans[clanId].compname = clanTitle;

        return true;
    }

    setLema(clan, text) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        if (text.length > 80) return null;
        this.clans[clanId].lema = text;

        return true;
    }

    setLogo(clan, text) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        if (text.length > 200) return null;
        this.clans[clanId].logo = text;

        return true;
    }

    clearInvitations(clan) {
        let clanId = Text.toId(clan);
        if (!this.clans[clanId]) {
            return null;
        }
        this.clans[clanId].invitations = {};

        return true;
    }

    addMedal(clan, medalName, medalImage, desc) {
        let clanId = Text.toId(clan);
        let medalId = Text.toId(medalName);
        if (medalName.length > 80) return null;
        if (desc.length > 80) return null;
        if (!this.clans[clanId]) {
            return null;
        }
        if (!this.clans[clanId].medals[medalId]) {
            this.clans[clanId].medals[medalId] = {
                name: medalName,
                logo: medalImage,
                desc: desc,
            };
        } else {
            return null;
        }

        return true;
    }

    deleteMedal(clan, medalName) {
        let clanId = Text.toId(clan);
        let medalId = Text.toId(medalName);
        if (!this.clans[clanId]) {
            return null;
        }
        if (!this.clans[clanId].medals[medalId]) return null;
        delete this.clans[clanId].medals[medalId];

        return true;
    }

    getAllMedals(target) {
        let list = '';
        let clanId = Text.toId(target);
        let clan = this.getProfile(target);
        for (let i in this.clans[clanId].medals) {
            list += '&nbsp;<img src="' + encodeURI(clan.medals[i].logo) + '" title="' + Text.escapeHTML(clan.medals[i].name) + ' - ' + Text.escapeHTML(clan.medals[i].desc) + '" width="16" height="16">&nbsp;' + ((Object.keys(this.clans[clanId].medals).length) === 1 ? '' : '|');
        }
        return list;
    }

    getMedalNumber(target) {
        let clanId = Text.toId(target);
        let num = Object.keys(this.clans[clanId].medals).length;
        return num;
    }

    addMember(clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!this.clans[clanId] || this.findClanFromMember(user)) {
            return null;
        }

        this.clans[clanId].members[userId] = 1;
        return true;
    }

    removeMember(clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!this.clans[clanId] || !this.clans[clanId].members[userId]) {
            return null;
        }
        if (this.clans[clanId].oficials[userId]) {
            delete this.clans[clanId].oficials[userId];
        }
        if (this.clans[clanId].leaders[userId]) {
            delete this.clans[clanId].leaders[userId];
        }
        delete this.clans[clanId].members[userId];

        return true;
    }

    addInvite(clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!this.clans[clanId] || this.findClanFromMember(user)) {
            return null;
        }
        if (this.clans[clanId].invitations[userId]) return null;

        this.clans[clanId].invitations[userId] = 1;

        return true;
    }

    aceptInvite(clan, user) {
        let clanId = Text.toId(clan);
        let userId = Text.toId(user);
        if (!this.clans[clanId] || this.findClanFromMember(user)) {
            return null;
        }
        if (!this.clans[clanId].invitations[userId]) return null;
        this.clans[clanId].members[userId] = 1;
        delete this.clans[clanId].invitations[userId];

        return true;
    }

    clanleader(clan, user) {
        let clanId = Text.toId(clan);
        let targetU = Text.toId(user);
        if (!this.clans[clanId]) {
            return null;
        }
        if (this.clans[clanId].leaders[targetU] || this.clans[clanId].leaders[targetU] !== undefined) return this.restrictReply('El usuario ya es líder de su clan.');
        if (this.clans[clanId].oficials[targetU] || this.clans[clanId].oficials[targetU] !== undefined) {
            delete this.clans[clanId].oficials[targetU];
        }
        this.clans[Text.toId(clan)].leaders[targetU] = 1;

        return true;
    }

    addSubLeader(user) {
        let userId = Text.toId(user);
        let clanUser = this.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (this.clans[clanId].oficials[userId] && this.clans[clanId].oficials[userId] === 2) return null;
        if (this.clans[clanId].leaders[userId]) {
            delete this.clans[clanId].leaders[userId];
        }
        this.clans[clanId].oficials[userId] = 2;

        return true;
    }

    addOficial(user) {
        let userId = Text.toId(user);
        let clanUser = this.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (this.clans[clanId].oficials[userId]) return null;
        if (this.clans[clanId].leaders[userId]) {
            delete this.clans[clanId].leaders[userId];
        }
        this.clans[clanId].oficials[userId] = 1;

        return true;
    }

    deleteLeader(user) {
        let userId = Text.toId(user);
        let clanUser = this.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (!this.clans[clanId].leaders[userId]) return null;
        delete this.clans[clanId].leaders[userId];

        return true;
    }

    deleteOficial(user) {
        let userId = Text.toId(user);
        let clanUser = this.findClanFromMember(user);
        if (!clanUser) {
            return null;
        }
        let clanId = Text.toId(clanUser);
        if (!this.clans[clanId].oficials[userId]) return null;
        delete this.clans[clanId].oficials[userId];

        return true;
    }
}

exports.setup = function (App) {
    return new Clan(App);
};
