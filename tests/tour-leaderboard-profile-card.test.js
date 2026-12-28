'use strict';

const assert = require('assert');
const EventEmitter = require('events');
const FileSystem = require('fs');
const Https = require('https');
const Module = require('module');
const Os = require('os');
const Path = require('path');

const originalLoad = Module._load;
const originalParseNoPrototype = JSON.parseNoPrototype;
const originalHttpsGet = Https.get;
const temporaryDirectory = FileSystem.mkdtempSync(Path.join(Os.tmpdir(), 'tour-profile-card-'));
const sentMessages = [];

function createDatabase() {
    const database = Object.create(null);
    return name => {
        if (!database[name]) database[name] = Object.create(null);
        return {
            get: (key, fallback) => database[name][key] === undefined ? fallback : database[name][key],
            set: (key, value) => {
                database[name][key] = value;
            },
        };
    };
}

function toId(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

global.Tools = name => {
    if (name === 'text') {
        return {
            escapeHTML: value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'),
            parseUserIdent: user => ({ id: toId(user), name: user }),
            mainRoom: () => 'testroom',
            toId,
            toRoomid: toId,
        };
    }
    if (name === 'tour-tree') return require('../src/tools/tour-tree.js');
    if (name === 'checkdir') return () => {};
    if (name === 'util') return { hashColor: () => '#123456' };
    if (name === 'chat') return { italics: text => text };
    if (name === 'typechart' || name === 'inexact-pokemon' ||
            name === 'pastie' || name === 'line-splitter') return {};
    throw new Error('Unexpected Tools dependency: ' + name);
};

Module._load = function (request, parent, isMain) {
    if (request === 'origindb') return createDatabase;
    if (request === '../../league/liga/league.js' || request === '../../clans/clan/clan.js') return {};
    return originalLoad.call(this, request, parent, isMain);
};

try {
    JSON.parseNoPrototype = JSON.parse;
    FileSystem.mkdirSync(Path.join(temporaryDirectory, 'tour-tables'));
    const TourLeaderboards = require('../src/bot-modules/tour-leaderboards/main.js');
    const Profile = require('../src/bot-modules/profile/profile/profiles.js');
    const profileCommands = require('../src/bot-modules/profile/profile/commands.js');
    const tourCommands = require('../src/bot-modules/tour-leaderboards/commands.js');
    assert.deepStrictEqual(TourLeaderboards.getAnnualTourPayout(0), { winner: 0, finalist: 0 });
    assert.deepStrictEqual(TourLeaderboards.getAnnualTourPayout(5), { winner: 0, finalist: 0 });
    assert.deepStrictEqual(TourLeaderboards.getAnnualTourPayout(6), { winner: 3, finalist: 1 });
    assert.deepStrictEqual(TourLeaderboards.getAnnualTourPayout(10), { winner: 3, finalist: 1 });
    assert.deepStrictEqual(TourLeaderboards.getAnnualTourPayout(11), { winner: 5, finalist: 2 });

    const bot = new EventEmitter();
    bot.rooms = { testroom: { users: { bot: '*' } } };
    bot.formats = { gen9ou: { name: 'Gen 9 OU' } };
    bot.getBotNick = () => 'Bot';
    bot.sendTo = (room, message) => sentMessages.push({ room, message });
    let tour;

    const App = {
        config: {
            modules: {
                tourleaderboards: {
                    testroom: { onlyOfficial: false, winner: 5, finalist: 3, semifinalist: 0, battle: 0 },
                },
            },
        },
        dataDir: temporaryDirectory,
        dam: {
            getDataBase: () => ({
                data: Object.create(null),
                write: () => {},
            }),
        },
        bot,
        parser: {
            equalOrHigherGroup: () => true,
            getRoomTitle: room => room,
        },
        modules: { profile: { system: Profile } },
        userdata: { getLastSeen: user => ({ name: user }) },
        reportCrash: err => { throw err; },
        log: message => {
            throw new Error(message);
        },
    };

    Https.get = () => {
        let request = new EventEmitter();
        request.setTimeout = () => {};
        return request;
    };
    Profile.setup(App);
    tour = TourLeaderboards.setup(App);
    App.modules.tourleaderboards = { system: tour };
    tourCommands.annualpointsadd.call({
        arg: 'Winner, 7, testroom',
        cmd: 'annualpointsadd',
        room: 'testroom',
        setLangFile: () => {},
        can: () => true,
        restrictReply: () => {},
    }, App);
    assert(Profile.renderProfileCard('winner').includes('<b>Puntos anuales:</b> 7'));
    const players = ['Winner', 'Runner', 'Player3', 'Player4', 'Player5', 'Player6',
        'Player7', 'Player8', 'Player9', 'Player10', 'Player11'];
    const tourData = {
        format: 'gen9ou',
        generator: 'elimination',
        bracketData: {
            rootNode: {
                team: '',
                children: [
                    { team: 'Winner', state: 'finished' },
                    { team: 'Runner', state: 'finished' },
                    {
                        team: '',
                        children: players.slice(2).map(team => ({ team, state: '' })),
                    },
                ],
            },
        },
    };
    bot.emit('line', 'testroom', '', ['tournament', 'update', JSON.stringify(tourData)], false);
    const completedData = tour.tourData.testroom;
    bot.emit('line', 'testroom', '', ['tournament', 'end', JSON.stringify({ results: [['Winner']] })], false);

    const winnerMessage = sentMessages.find(entry => entry.message.startsWith('/adduhtml tour-winner-testroom, '));
    assert(winnerMessage);
    assert.strictEqual(winnerMessage.room, 'testroom');
    assert(winnerMessage.message.includes('Trainer Profile — winner'));
    assert(winnerMessage.message.includes('<b>Puntos anuales:</b> 12'));
    assert(winnerMessage.message.includes('<b>Tier Favorita:</b>'));
    assert(!winnerMessage.message.includes('\n'));
    assert.strictEqual(tour.getTotalAnnualPoints('winner'), 12);
    assert.strictEqual(tour.getTotalAnnualPoints('runner'), 2);
    assert(Profile.renderProfileCard('winner').includes('<b>Puntos anuales:</b> 12'));
    assert(sentMessages.some(entry => entry.message.includes('Tier Favorita:</strong> Gen 9 OU')));

    const sentCount = sentMessages.length;
    tour.parseTourResults('testroom', completedData);
    bot.emit('line', 'testroom', '', ['tournament', 'end',
        JSON.stringify(Object.assign({ results: [['Winner']] }, tourData))], false);
    assert.strictEqual(sentMessages.length, sentCount);
    assert.strictEqual(tour.getTotalAnnualPoints('winner'), 12);

    for (const [count, winnerPoints, finalistPoints] of [[5, 0, 0], [6, 3, 1], [10, 3, 1], [11, 5, 2]]) {
        const participants = Array.from({ length: count }, (_, index) => 'player' + count + 'x' + index);
        participants[0] = 'winner' + count;
        participants[1] = 'runner' + count;
        const roundRobin = {
            format: 'gen9ou',
            generator: 'roundrobin',
            bracketData: { tableHeaders: { cols: participants }, scores: participants.map(() => 1) },
            results: [[participants[0]], [participants[1]], []],
        };
        tour.parseTourResults('testroom', roundRobin);
        assert.strictEqual(tour.getTotalAnnualPoints('winner' + count), winnerPoints);
        assert.strictEqual(tour.getTotalAnnualPoints('runner' + count), finalistPoints);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[2]), 0);
    }

    tour.parseTourResults('testroom', {
        format: 'gen9ou',
        generator: 'elimination',
        results: [['ByeWinner']],
        bracketData: {
            rootNode: {
                team: 'ByeWinner',
                children: [
                    { team: 'ByeWinner', children: [{}, ...Array.from({ length: 8 }, (_, i) => ({ team: 'byeplayer' + i }))] },
                    { team: 'ByeRunner' },
                ],
            },
        },
    });
    assert.strictEqual(tour.getTotalAnnualPoints('byewinner'), 3);
    assert.strictEqual(tour.getTotalAnnualPoints('byerunner'), 1);

    tour.awardAnnualTourPoints('testroom', { winner: ['orphan'], finalist: [] }, 11);
    assert.strictEqual(tour.getTotalAnnualPoints('orphan'), 0);

    App.config.modules.tourleaderboards.officialonly = { onlyOfficial: true };
    App.config.modules.tourleaderboards.smallroom = { onlyOfficial: false };
    for (const [room, count, winnerPoints, finalistPoints] of [
        ['unconfigured', 11, 5, 2],
        ['officialonly', 6, 3, 1],
        ['smallroom', 4, 0, 0],
        ['nohtml', 11, 5, 2],
    ]) {
        const participants = Array.from({ length: count }, (_, i) => room + 'player' + i);
        const data = {
            format: room === 'unconfigured' ? 'unknownformat' : 'gen9ou',
            generator: 'roundrobin',
            bracketData: { tableHeaders: { cols: participants }, scores: participants.map(() => 1) },
            results: [[participants[0]], [participants[1]], []],
        };
        bot.rooms[room] = { users: room === 'nohtml' ? {} : { bot: '*' } };
        const before = sentMessages.length;
        bot.emit('line', room, '', ['tournament', 'end', JSON.stringify(data)], false);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[0]), winnerPoints);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[1]), finalistPoints);
        assert.strictEqual(sentMessages.slice(before).filter(entry =>
            entry.message.startsWith('/adduhtml tour-winner-' + room + ', ')).length, room === 'nohtml' ? 0 : 1);
        assert(!tour.data[room]);
        const after = sentMessages.length;
        bot.emit('line', room, '', ['tournament', 'end', JSON.stringify(data)], false);
        assert.strictEqual(sentMessages.length, after);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[0]), winnerPoints);
    }

    tourCommands.annualpointsadd.call({
        arg: 'Winner, 4, testroom',
        cmd: 'annualpointsadd',
        room: 'testroom',
        setLangFile: () => {},
        can: () => true,
        restrictReply: () => {},
    }, App);
    for (const command of ['profile', 'profileinfo']) {
        let output = '';
        const context = {
            arg: 'winner',
            byIdent: { id: 'viewer', name: 'Viewer' },
            room: 'testroom',
            isPM: false,
            can: () => true,
            send: message => { output = message; },
            errorReply: message => { throw new Error(message); },
        };
        profileCommands[command].call(context, App);
        assert(output.includes('<b>Puntos anuales:</b> 16'));
    }
    tour.setAnnualPoints('negative', -2, undefined, 'testroom');
    assert(Profile.renderProfileCard('negative').includes('<b>Puntos anuales:</b> -2'));
    tour.addAnnualPoints('winner', 100, new Date().getFullYear() - 1, 'testroom');
    assert(Profile.renderProfileCard('winner').includes('<b>Puntos anuales:</b> 16'));

    App.db = { write: () => {} };
    App.data = { temp: { createTempFile: () => 'backup' } };
    App.server = { getControlPanelLink: path => path };
    tourCommands.resettourleaderboards.call({
        arg: 'testroom',
        room: 'testroom',
        setLangFile: () => {},
        can: () => true,
        parseRoomAliases: room => room,
        parser: App.parser,
        addToSecurityLog: () => {},
        mlt: () => '',
        reply: () => {},
    }, App);
    assert.strictEqual(tour.getTotalAnnualPoints('winner'), 16);
    assert(Profile.renderProfileCard('winner').includes('<b>Puntos anuales:</b> 16'));

    let helpPage = '';
    tourCommands.lbhelp.call({
        token: '.',
        byIdent: { id: 'viewer' },
        send: message => { helpPage = message; },
    }, App);
    assert(helpPage.startsWith('/sendhtmlpage viewer, lbhelp, '));
    assert(helpPage.includes('annualtop5'));

    assert.strictEqual(tourCommands.annualtoph, 'annualtop5');
    assert.strictEqual(tourCommands.annualtop5h, 'annualtop5');
    let reply = '';
    const annualContext = {
        arg: '',
        token: '.',
        room: 'testroom',
        getRoomType: () => 'chat',
        restrictReply: message => { reply = message; },
        errorReply: message => { reply = message; },
    };
    const beforeTop = sentMessages.length;
    tourCommands.annualtop5.call(annualContext, App);
    const topMessage = sentMessages[beforeTop].message;
    assert(topMessage.startsWith('/adduhtml annual-top5-testroom, '));
    assert.strictEqual((topMessage.match(/<tr>/g) || []).length, 6);
    assert(topMessage.includes('<td>winner</td>'));
    annualContext.arg = String(new Date().getFullYear() - 1);
    tourCommands.annualtop5.call(annualContext, App);
    const previousYearMessage = sentMessages[sentMessages.length - 1].message;
    assert(previousYearMessage.includes('<td>winner</td><td>100</td>'));
    assert.strictEqual((previousYearMessage.match(/<tr>/g) || []).length, 2);
    annualContext.arg = '';
    annualContext.getRoomType = () => 'pm';
    tourCommands.annualtop5.call(annualContext, App);
    assert(reply.startsWith('Top 5 anual '));
    assert.strictEqual(reply.split(' (').length - 1, 5);
    annualContext.arg = 'not-a-year';
    tourCommands.annualtop5.call(annualContext, App);
    assert(reply.startsWith('Uso:'));
    annualContext.arg = '1';
    annualContext.getRoomType = () => 'chat';
    tourCommands.annualtop5.call(annualContext, App);
    assert(sentMessages[sentMessages.length - 1].message.includes('El ranking está vacío.'));

    delete bot.rooms.testroom.users.bot;
    annualContext.arg = '';
    tourCommands.annualtop5.call(annualContext, App);
    assert(reply.startsWith('Top 5 anual '));
    const beforeUnprivilegedTour = sentMessages.length;
    bot.emit('line', 'testroom', '', ['tournament', 'update', JSON.stringify(tourData)], false);
    bot.emit('line', 'testroom', '', ['tournament', 'end', JSON.stringify({ results: [['Winner']] })], false);
    assert(!sentMessages.slice(beforeUnprivilegedTour).some(entry =>
        entry.message.startsWith('/adduhtml tour-winner-testroom, ')));

    console.log('Tour payout and winner profile card assertions passed.');
} finally {
    Module._load = originalLoad;
    Https.get = originalHttpsGet;
    if (originalParseNoPrototype === undefined) {
        delete JSON.parseNoPrototype;
    } else {
        JSON.parseNoPrototype = originalParseNoPrototype;
    }
    FileSystem.rmSync(temporaryDirectory, { recursive: true, force: true });
}
