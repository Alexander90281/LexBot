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
const logs = [];
const databases = [];

function createDatabase(path) {
    const database = Object.create(null);
    databases.push({ path, database });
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
    const CustomLeaderboards = require('../src/bot-modules/tour-ldb-custom/main.js');
    const customCommands = require('../src/bot-modules/tour-ldb-custom/commands.js');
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
                tourldbcustom: {
                    hispano: { name: 'Hispano', room: 'testroom', aliases: 'testroom', winner: 5 },
                },
            },
            server: { url: '' },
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
            equalOrHigherGroup: ident => ident.group === 'allowed',
            getRoomTitle: room => room,
        },
        modules: { profile: { system: { templates: { profile: Profile } } } },
        multilang: {
            mlt: (file, language, key) => {
                assert.strictEqual(language, 'spanish');
                return { 28: 'Puntuaciones en torneos', user: 'Usuario', 19: 'Puntos',
                    20: 'Torneos ganados', 21: 'Finalista', 22: 'Semi-Finalista',
                    extra: 'Puntos extra', 31: 'Último reinicio' }[key];
            },
        },
        userdata: { getLastSeen: user => ({ name: user }) },
        reportCrash: err => { throw err; },
        log: message => logs.push(message),
    };

    for (const rank of ['*', '@', '#', '&', '~', '', undefined, 'allowed']) {
        bot.rooms.testroom.users.bot = rank;
        assert.strictEqual(TourLeaderboards.botCanHtml('testroom', App), true, String(rank));
    }
    delete bot.rooms.testroom.users;
    assert.strictEqual(TourLeaderboards.botCanHtml('testroom', App), true);
    assert.strictEqual(TourLeaderboards.botCanHtml('missingroom', App), true);
    bot.rooms.testroom.users = { bot: '+' };
    assert.strictEqual(TourLeaderboards.botCanHtml('testroom', App), false);
    bot.rooms.testroom.users.bot = '*';

    Https.get = () => {
        let request = new EventEmitter();
        request.setTimeout = () => {};
        return request;
    };
    Profile.setup(App);
    tour = TourLeaderboards.setup(App);
    App.modules.tourleaderboards = { system: tour };
    const custom = CustomLeaderboards.setup(App);
    App.modules.tourldbcustom = { system: custom };
    custom.data.hispano = { winner: ['Winner', 2, 1, 0, 3, 0] };
    const labels = { 28: 'Puntuaciones en torneos', user: 'Usuario', 19: 'Puntos',
        20: 'Torneos ganados', 21: 'Finalista', 22: 'Semi-Finalista',
        extra: 'Puntos extra', 31: 'Último reinicio' };
    let customCommandHtml = '';
    bot.rooms.testroom.users.bot = 'allowed';
    customCommands.tourldbcustom.call({
        args: ['top100', 'hispano'], room: 'testroom',
        setLangFile: () => {}, getRoomType: () => 'chat', can: () => true,
        mlt: key => labels[key], send: message => { customCommandHtml = message; },
    }, App);
    bot.rooms.testroom.users.bot = '*';
    App.config.modules.tourldbcustom.other = { name: 'Other', room: 'differentroom', aliases: 'missingroom' };
    custom.data.other = { wrong: ['Wrong', 1, 0, 0, 0, 0] };
    assert.strictEqual(custom.makeRoomChatTableHTML('missingroom'), '');
    App.config.modules.tourldbcustom.auto = { name: 'Auto', room: 'autoroom', automated: true, winner: 5 };
    custom.data.auto = { auto: ['AutoWinner', 1, 0, 0, 0, 0] };
    assert(custom.makeRoomChatTableHTML('autoroom').includes('Auto | Puntuaciones en torneos'));
    delete App.config.modules.tourldbcustom.auto;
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

    const winnerMessage = sentMessages.find(entry => entry.message.startsWith('/adduhtml tour-result-testroom, '));
    assert(winnerMessage);
    assert.strictEqual(winnerMessage.room, 'testroom');
    assert(winnerMessage.message.includes('¡Felicidades Winner por haber ganado el torneo!'));
    assert(winnerMessage.message.includes('Trainer Profile — winner'));
    assert(winnerMessage.message.includes('<b>Puntos anuales:</b> 12'));
    assert(winnerMessage.message.includes('<b>Tier Favorita:</b>'));
    assert(winnerMessage.message.includes(customCommandHtml.slice('/addhtmlbox '.length)));
    assert(winnerMessage.message.includes('Hispano | Puntuaciones en torneos'));
    assert(winnerMessage.message.includes('<th>#</th><th>Usuario</th><th>Puntos</th><th>Torneos ganados</th>' +
        '<th>Finalista</th><th>Semi-Finalista</th><th>Puntos extra</th>'));
    assert(winnerMessage.message.includes('<td><b>Winner</b></td><td>13</td><td>2</td><td>1</td><td>0</td><td>3</td>'));
    assert(!winnerMessage.message.includes('Victorias</th>'));
    assert(!winnerMessage.message.includes('\n'));
    assert.strictEqual(sentMessages.length, 1);
    assert.strictEqual(tour.getTotalAnnualPoints('winner'), 12);
    assert.strictEqual(tour.getTotalAnnualPoints('runner'), 2);
    assert(Profile.renderProfileCard('winner').includes('<b>Puntos anuales:</b> 12'));
    assert(winnerMessage.message.includes('Formato:</strong> Gen 9 OU'));
    assert(winnerMessage.message.includes('<p style="margin: 2px 0; line-height: 1.25;"><strong>Formato:'));
    assert(winnerMessage.message.includes('<p style="margin: 2px 0; line-height: 1.25;">¡Felicidades Winner'));
    assert(!winnerMessage.message.includes('Perfil del ganador no disponible.'));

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
        const sharedStore = databases.find(entry => entry.database.annualTournamentPoints);
        assert.strictEqual(sharedStore.path, 'config/db');
        const roomPoints = sharedStore.database.annualTournamentPoints[String(new Date().getFullYear())].testroom;
        assert.strictEqual(roomPoints['winner' + count] || 0, winnerPoints);
        assert.strictEqual(roomPoints['runner' + count] || 0, finalistPoints);
        assert(Profile.renderProfileCard('winner' + count).includes('<b>Puntos anuales:</b> ' + winnerPoints));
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
    assert.strictEqual(tour.getTotalAnnualPoints('orphan'), 5);
    let pointsReply = '';
    tourCommands.annualpoints.call({
        arg: 'winner11', byIdent: { id: 'viewer' }, token: '.',
        restrictReply: message => { pointsReply = message; },
        errorReply: message => { throw new Error(message); },
    }, App);
    assert(pointsReply.endsWith(': 5.'));
    tourCommands.annualtop.call({
        arg: '', token: '.',
        restrictReply: message => { pointsReply = message; },
        errorReply: message => { throw new Error(message); },
    }, App);
    assert(pointsReply.includes('winner11 (5)'));

    App.config.modules.tourleaderboards.officialonly = { onlyOfficial: true };
    App.config.modules.tourleaderboards.smallroom = { onlyOfficial: false };
    for (const [room, count, winnerPoints, finalistPoints] of [
        ['unconfigured', 11, 5, 2],
        ['officialonly', 6, 3, 1],
        ['smallroom', 3, 0, 0],
        ['nohtml', 11, 5, 2],
    ]) {
        const participants = Array.from({ length: count }, (_, i) => room + 'player' + i);
        const data = {
            format: room === 'unconfigured' ? 'unknownformat' : 'gen9ou',
            generator: 'roundrobin',
            bracketData: { tableHeaders: { cols: participants }, scores: participants.map(() => 1) },
            results: [[participants[0]], [participants[1]], []],
        };
        bot.rooms[room] = { users: { bot: room === 'nohtml' ? '+' : '*' } };
        const before = sentMessages.length;
        bot.emit('line', room, '', ['tournament', 'end', JSON.stringify(data)], false);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[0]), winnerPoints);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[1]), finalistPoints);
        const messages = sentMessages.slice(before);
        assert.strictEqual(messages.length, 1);
        assert(messages[0].message.startsWith('/adduhtml tour-result-' + room + ', '));
        assert(messages[0].message.includes('¡Felicidades ' + participants[0] + ' por haber ganado el torneo!'));
        assert(messages[0].message.includes('Trainer Profile — ' + toId(participants[0])));
        assert(messages[0].message.includes('Top 5 anual '));
        if (room === 'smallroom') {
            assert(messages[0].message.includes('<p style="margin: 2px 0; line-height: 1.25;">Este torneo fue de menos de 5 jugadores, no contará para el leaderboard.</p>' +
                '<p style="margin: 2px 0; line-height: 1.25;">¡Felicidades smallroomplayer0 por haber ganado el torneo!</p></div>'));
        }
        assert(!tour.data[room]);
        const after = sentMessages.length;
        bot.emit('line', room, '', ['tournament', 'end', JSON.stringify(data)], false);
        assert.strictEqual(sentMessages.length, after);
        assert.strictEqual(tour.getTotalAnnualPoints(participants[0]), winnerPoints);
    }
    const beforeWalkover = sentMessages.length;
    tour.parseTourResults('smallroom', {
        format: 'gen9ou',
        generator: 'elimination',
        results: [['WalkoverWinner']],
        bracketData: { rootNode: { team: 'WalkoverWinner', children: [{ team: 'WalkoverWinner' }, {}] } },
    });
    assert(sentMessages.slice(beforeWalkover).some(entry =>
        entry.message.startsWith('/adduhtml tour-result-smallroom, ') && entry.message.includes('WalkoverWinner')));
    const beforeDisqualification = sentMessages.length;
    bot.rooms.smallroom.users.bot = '+';
    App.config.modules.tourleaderboards.smallroom.onlyOfficial = true;
    tour.parseTourResults('smallroom', {
        format: 'gen9ou',
        generator: 'roundrobin',
        results: [['DqWinner'], [], []],
        bracketData: {
            tableHeaders: { cols: ['DqWinner', 'p1', 'p2'] },
            scores: [1, 0, 0],
        },
    });
    const dqMessages = sentMessages.slice(beforeDisqualification);
    assert.strictEqual(dqMessages.length, 1);
    assert(dqMessages[0].message.startsWith('/adduhtml tour-result-smallroom, '));
    assert(dqMessages[0].message.includes('¡Felicidades DqWinner por haber ganado el torneo!'));
    assert(dqMessages[0].message.includes('Trainer Profile — dqwinner'));
    assert(dqMessages[0].message.includes('Top 5 anual '));
    assert(!/[\r\n]/.test(dqMessages[0].message));
    assert.strictEqual(tour.getTotalAnnualPoints('dqwinner'), 0);
    const profile = App.modules.profile;
    const originalRender = Profile.renderProfileCard;
    let nestedCalls = 0;
    profile.system.templates.profile = {
        renderProfileCard(user, options) {
            nestedCalls++;
            assert.strictEqual(user, 'NestedWinner');
            assert.deepStrictEqual(options, { name: 'NestedWinner', room: 'smallroom' });
            return '\r\n' + originalRender(user, options) + '\n';
        },
    };
    profile.system.renderProfileCard = () => { throw new Error('Nested renderer should take precedence'); };
    tour.parseTourResults('smallroom', { generator: 'unknown', results: [['NestedWinner']] });
    assert.strictEqual(nestedCalls, 1);
    assert(sentMessages[sentMessages.length - 1].message.includes('Trainer Profile — nestedwinner'));
    assert(!/[\r\n]/.test(sentMessages[sentMessages.length - 1].message));
    assert(!sentMessages[sentMessages.length - 1].message.includes('Perfil del ganador no disponible.'));

    App.modules.profile = { system: Profile };
    tour.parseTourResults('smallroom', { generator: 'unknown', results: [['DirectWinner']] });
    assert(sentMessages[sentMessages.length - 1].message.includes('Trainer Profile — directwinner'));

    delete App.modules.profile;
    const logsBeforeFallback = logs.length;
    tour.parseTourResults('smallroom', {
        format: 'gen9ou',
        generator: 'roundrobin',
        bracketData: { tableHeaders: { cols: ['NoProfile'] }, scores: [0] },
        results: [['NoProfile'], [], []],
    });
    assert(sentMessages[sentMessages.length - 1].message.includes('Trainer Profile — noprofile'));
    assert(!sentMessages[sentMessages.length - 1].message.includes('Perfil del ganador no disponible.'));
    assert(!logs.slice(logsBeforeFallback).some(message => message.includes('profile card is empty')));
    App.modules.profile = profile;
    profile.system.templates.profile = { renderProfileCard: () => '\r\n' };
    tour.parseTourResults('smallroom', {
        generator: 'roundrobin',
        bracketData: { tableHeaders: { cols: ['EmptyCard'] }, scores: [0] },
        results: [['EmptyCard']],
    });
    assert(logs.some(message => message.includes('smallroom') && message.includes('profile card is empty')));
    assert(sentMessages[sentMessages.length - 1].message.includes('Perfil del ganador no disponible.'));
    profile.system.templates.profile = Profile;
    delete profile.system.renderProfileCard;

    delete App.modules.profile;
    delete Profile.renderProfileCard;
    tour.parseTourResults('smallroom', { generator: 'unknown', results: [['UnavailableCard']] });
    assert(logs.some(message => message.includes('smallroom') && message.includes('profile module is unavailable')));
    assert(sentMessages[sentMessages.length - 1].message.includes('Perfil del ganador no disponible.'));
    Profile.renderProfileCard = originalRender;
    App.modules.profile = profile;
    const savedSendTo = bot.sendTo;
    delete bot.sendTo;
    tour.parseTourResults('smallroom', { generator: 'unknown', results: [['NoSender']] });
    assert(logs.some(message => message.includes('smallroom') && message.includes('App.bot.sendTo is unavailable')));
    bot.sendTo = savedSendTo;
    tour.parseTourResults('unconfigured', { generator: 'unknown', results: [['UnknownBracket']] });
    assert(sentMessages[sentMessages.length - 1].message.includes('¡Felicidades UnknownBracket por haber ganado el torneo!'));
    assert(sentMessages[sentMessages.length - 1].message.includes('Top 5 anual '));
    const savedCustomData = custom.data.hispano;
    delete custom.data.hispano;
    tour.parseTourResults('testroom', { generator: 'unknown', results: [['NoCustomData']] });
    assert(sentMessages[sentMessages.length - 1].message.includes('Top 5 anual '));
    custom.data.hispano = savedCustomData;
    delete App.modules.tourldbcustom;
    tour.parseTourResults('testroom', { generator: 'unknown', results: [['NoCustomModule']] });
    assert(sentMessages[sentMessages.length - 1].message.includes('Top 5 anual '));
    App.modules.tourldbcustom = { system: custom };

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
    assert(!/[\r\n]/.test(topMessage));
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

    bot.rooms.testroom.users.bot = '+';
    annualContext.arg = '';
    tourCommands.annualtop5.call(annualContext, App);
    assert(reply.startsWith('Top 5 anual '));
    const beforeUnprivilegedTour = sentMessages.length;
    bot.emit('line', 'testroom', '', ['tournament', 'update', JSON.stringify(tourData)], false);
    bot.emit('line', 'testroom', '', ['tournament', 'end', JSON.stringify({ results: [['Winner']] })], false);
    assert.strictEqual(sentMessages.slice(beforeUnprivilegedTour).filter(entry =>
        entry.message.startsWith('/adduhtml tour-result-testroom, ')).length, 1);

    FileSystem.mkdirSync(Path.join(temporaryDirectory, 'tour-tables-custom'));
    const integrationBot = new EventEmitter();
    integrationBot.formats = bot.formats;
    const integrationMessages = [];
    integrationBot.sendTo = (room, message) => integrationMessages.push({ room, message });
    const integrationApp = Object.assign({}, App, {
        bot: integrationBot,
        modules: { profile: App.modules.profile },
        config: {
            server: { url: '' },
            modules: {
                tourleaderboards: {},
                tourldbcustom: { hispano: { name: 'Hispano', room: 'live', automated: true, silent: true, winner: 5 } },
            },
        },
    });
    integrationApp.modules.tourldbcustom = { system: CustomLeaderboards.setup(integrationApp) };
    integrationApp.modules.tourleaderboards = { system: TourLeaderboards.setup(integrationApp) };
    const livePlayers = ['LiveWinner', 'LiveRunner', 'LiveThird'];
    integrationBot.emit('line', 'live', '', ['tournament', 'end', JSON.stringify({
        format: 'gen9ou', generator: 'roundrobin',
        bracketData: { tableHeaders: { cols: livePlayers }, scores: [2, 1, 0] },
        results: [['LiveWinner'], ['LiveRunner'], []],
    })], false);
    assert.strictEqual(integrationMessages.length, 1);
    assert(integrationMessages[0].message.includes('<td><b>LiveWinner</b></td><td>1</td><td>1</td>'));

    const customSystem = integrationApp.modules.tourldbcustom.system;
    integrationApp.config.modules.tourldbcustom.hispano.finalist = 3;
    integrationApp.config.modules.tourldbcustom.hispano.semifinalist = 1;
    const smallBracket = {
        generator: 'elimination',
        results: [['CapWinner']],
        bracketData: { rootNode: {
            team: 'CapWinner', children: [
                { team: 'CapWinner', children: [{ team: 'CapWinner' }, { team: 'CapSemi1' }] },
                { team: 'CapRunner', children: [{ team: 'CapRunner' }, { team: 'CapSemi2' }] },
            ],
        } },
    };
    const smallResults = customSystem.applyTourResults('hispano', smallBracket);
    for (const [player, points] of [['CapWinner', 1], ['CapRunner', 0], ['CapSemi1', 0], ['CapSemi2', 0]]) {
        assert.strictEqual(customSystem.getUserPoints('hispano', player).points, points);
        assert.strictEqual(customSystem.getTop('hispano').find(entry => toId(entry[0]) === toId(player))[6], points);
    }
    assert.strictEqual(customSystem.getUserPoints('hispano', 'CapWinner').wins, 1);
    assert.strictEqual(customSystem.getUserPoints('hispano', 'CapRunner').finals, 1);
    assert.strictEqual(customSystem.getUserPoints('hispano', 'CapSemi1').semis, 1);
    integrationApp.config.language = { rooms: {}, default: 'spanish' };
    customSystem.sendResultsTable('live', 'hispano', smallResults);
    assert(integrationMessages[integrationMessages.length - 1].message.includes('<b>+1</b>'));
    assert(!integrationMessages[integrationMessages.length - 1].message.includes('<b>+3</b>'));

    const largeBracket = JSON.parse(JSON.stringify(smallBracket));
    largeBracket.bracketData.rootNode.children[0].children[1].children = [
        { team: 'CapSemi1' }, { team: 'Disqualified', state: 'finished' }, {},
    ];
    customSystem.applyTourResults('hispano', largeBracket);
    for (const [player, points] of [['CapWinner', 6], ['CapRunner', 3], ['CapSemi1', 1], ['CapSemi2', 1]]) {
        assert.strictEqual(customSystem.getUserPoints('hispano', player).points, points);
    }
    customSystem.applyTourResults('hispano', smallBracket, true);
    for (const [player, points] of [['CapWinner', 5], ['CapRunner', 3], ['CapSemi1', 1], ['CapSemi2', 1]]) {
        assert.strictEqual(customSystem.getUserPoints('hispano', player).points, points);
    }
    customSystem.applyTourResults('hispano', smallBracket);
    integrationApp.config.modules.tourldbcustom.hispano.winner = 7;
    integrationApp.config.modules.tourldbcustom.hispano.finalist = 4;
    integrationApp.config.modules.tourldbcustom.hispano.semifinalist = 2;
    for (const [player, points] of [['CapWinner', 8], ['CapRunner', 4], ['CapSemi1', 2], ['CapSemi2', 2]]) {
        assert.strictEqual(customSystem.getUserPoints('hispano', player).points, points);
    }

    for (const customFirst of [true, false]) {
        const eventBot = new EventEmitter();
        eventBot.formats = bot.formats;
        const messages = [];
        eventBot.sendTo = (room, message) => messages.push({ room, message });
        const eventApp = Object.assign({}, App, {
            bot: eventBot,
            modules: { profile: App.modules.profile },
            config: {
                server: { url: '' },
                language: { rooms: {}, default: 'english' },
                modules: {
                    tourleaderboards: {
                        hispano: { winner: 5, finalist: 2 },
                        elsewhere: { winner: 5, finalist: 2 },
                    },
                    tourldbcustom: {
                        hispano: { name: 'Hispano', room: 'hispano', automated: true, winner: 5, finalist: 2 },
                        elsewhere: { name: 'Elsewhere', room: 'elsewhere', automated: true, winner: 5, finalist: 2 },
                    },
                },
            },
            multilang: {
                mlt: (file, language, key) => language === 'spanish' ? labels[key] : String(key),
            },
        });
        if (customFirst) {
            eventApp.modules.tourldbcustom = { system: CustomLeaderboards.setup(eventApp) };
            eventApp.modules.tourleaderboards = { system: TourLeaderboards.setup(eventApp) };
        } else {
            eventApp.modules.tourleaderboards = { system: TourLeaderboards.setup(eventApp) };
            eventApp.modules.tourldbcustom = { system: CustomLeaderboards.setup(eventApp) };
        }
        const eventCustom = eventApp.modules.tourldbcustom.system;
        const eventTour = eventApp.modules.tourleaderboards.system;
        eventCustom.isOfficial.hispano = 'hispano';
        const eventPlayers = ['EventWinner', 'EventRunner', 'Event3', 'Event4', 'Event5', 'Event6'];
        const eventData = {
            format: 'gen9ou', generator: 'roundrobin',
            bracketData: { tableHeaders: { cols: eventPlayers }, scores: [5, 4, 3, 2, 1, 0] },
            results: [['EventWinner'], ['EventRunner'], []],
        };
        const annualBefore = eventTour.getAnnualPoints('hispano', 'EventWinner');
        eventBot.emit('line', 'hispano', '', ['tournament', 'end', JSON.stringify(eventData)], false);
        assert.strictEqual(messages.length, 1);
        assert(messages[0].message.includes('Resultados del Torneo'));
        assert(messages[0].message.includes('Trainer Profile — eventwinner'));
        assert(messages[0].message.includes('Hispano | Puntuaciones en torneos'));
        assert(messages[0].message.includes('<td><b>EventWinner</b></td><td>5</td><td>1</td>'));
        assert.strictEqual(eventCustom.data.hispano.eventwinner[1], 1);
        assert.strictEqual(eventCustom.data.hispano.eventrunner[2], 1);
        assert.strictEqual(eventTour.data.hispano, undefined);
        assert.strictEqual(eventTour.getAnnualPoints('hispano', 'EventWinner'), annualBefore + 3);
        assert.strictEqual(eventCustom.isOfficial.hispano, undefined);
        eventBot.emit('line', 'hispano', '', ['tournament', 'end', JSON.stringify(eventData)], false);
        assert.strictEqual(messages.length, 1);
        assert.strictEqual(eventCustom.data.hispano.eventwinner[1], 1);
        assert.strictEqual(eventTour.getAnnualPoints('hispano', 'EventWinner'), annualBefore + 3);

        const smallEventPlayers = ['SmallWinner', 'SmallRunner', 'SmallSemi', 'SmallFourth'];
        const smallEvent = {
            format: 'gen9ou', generator: 'roundrobin',
            bracketData: { tableHeaders: { cols: smallEventPlayers }, scores: [3, 2, 1, 0] },
            results: [['SmallWinner'], ['SmallRunner'], ['SmallSemi']],
        };
        eventBot.emit('line', 'hispano', '', ['tournament', 'create'], false);
        const smallAnnualBefore = eventTour.getAnnualPoints('hispano', 'SmallWinner');
        eventBot.emit('line', 'hispano', '', ['tournament', 'end', JSON.stringify(smallEvent)], false);
        const smallMessage = messages[messages.length - 1].message;
        assert(smallMessage.includes('Resultados del Torneo'));
        assert(smallMessage.includes('Trainer Profile — smallwinner'));
        assert(smallMessage.includes('Hispano | Puntuaciones en torneos'));
        assert(smallMessage.includes('<td><b>SmallWinner</b></td><td>1</td><td>1</td>'));
        assert.strictEqual(eventCustom.getUserPoints('hispano', 'SmallRunner').points, 0);
        assert.strictEqual(eventCustom.getUserPoints('hispano', 'SmallSemi').points, 0);
        assert.strictEqual(eventTour.getAnnualPoints('hispano', 'SmallWinner'), smallAnnualBefore);

        eventBot.emit('line', 'elsewhere', '', ['tournament', 'end', JSON.stringify(eventData)], false);
        assert.strictEqual(messages.filter(entry => entry.room === 'elsewhere').length, 2);
        assert.strictEqual(eventCustom.data.elsewhere.eventwinner[1], 1);
        assert.strictEqual(eventTour.data.elsewhere.eventwinner[1], 1);

        eventApp.config.modules.tourldbcustom.hispano.automated = false;
        eventBot.emit('line', 'hispano', '', ['tournament', 'create'], false);
        eventBot.emit('line', 'hispano', '', ['tournament', 'end', JSON.stringify(eventData)], false);
        assert.strictEqual(messages.filter(entry => entry.room === 'hispano').length, 3);
        assert.strictEqual(eventCustom.data.hispano.eventwinner[1], 1);
        assert.strictEqual(eventTour.data.hispano.eventwinner[1], 1);
    }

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
