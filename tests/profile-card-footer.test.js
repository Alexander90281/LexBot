'use strict';

const assert = require('assert');
const EventEmitter = require('events');
const FileSystem = require('fs');
const Https = require('https');
const Module = require('module');
const Path = require('path');

const originalLoad = Module._load;
const originalHttpsGet = Https.get;
const database = {};
let origindbCalls = 0;

function getDatabase(name) {
    if (!database[name]) database[name] = {};
    return {
        get: (key, fallback) => database[name][key] === undefined ? fallback : database[name][key],
        set: (key, value) => {
            database[name][key] = value;
        },
    };
}

global.Tools = name => {
    if (name === 'text') {
        return {
            escapeHTML: value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'),
            mainRoom: () => 'lobby',
            parseUserIdent: user => ({ id: String(user).toLowerCase(), name: user }),
            toId: value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
        };
    }
    if (name === 'typechart') return {};
    if (name === 'inexact-pokemon') {
        return { safeResolve: (App, pokemon) => pokemon };
    }
    if (name === 'util') return { hashColor: () => '#123456' };
    throw new Error('Unexpected Tools dependency: ' + name);
};

Module._load = function (request, parent, isMain) {
    if (request === 'origindb') {
        return name => {
            origindbCalls++;
            assert.strictEqual(name, 'config/db');
            return getDatabase;
        };
    }
    if (request === '../../league/liga/league.js' || request === '../../clans/clan/clan.js') return {};
    return originalLoad.call(this, request, parent, isMain);
};

try {
    const Profile = require('../src/bot-modules/profile/profile/profiles.js');
    const commands = require('../src/bot-modules/profile/profile/commands.js');
    assert.strictEqual(origindbCalls, 2);
    assert.strictEqual(Profile.Db, getDatabase);

    const App = {
        bot: {
            getBotNick: () => 'Bot',
            rooms: { lobby: { users: {} } },
        },
        userdata: { getLastSeen: user => ({ name: user }) },
        reportCrash: err => {
            throw err;
        },
    };
    Https.get = (url, responseHandler) => {
        let request = new EventEmitter();
        request.setTimeout = () => {};
        let listeners = {};
        let response = {
            statusCode: 200,
            headers: {},
            on: (event, listener) => {
                listeners[event] = listener;
                return response;
            },
            resume: () => {},
        };
        responseHandler(response);
        listeners.data('<html></html>');
        listeners.end();
        return request;
    };
    Profile.setup(App);
    Https.get = originalHttpsGet;

    let profile = {
        data: { title: {}, music: {} },
        avatar: 'acetrainer-gen1rb',
        headerPrimary: '#112233',
        headerSecondary: '#eeeeee',
        tablePrimary: '#223344',
        tableSecondary: '#dddddd',
        footerColor: '#cf2bd0',
        footerSecondary: '#ffffff',
        favoriteFormat: 'gen9ou',
        team: ['pikachu', 'eevee', 'bulbasaur', 'charmander', 'squirtle', 'mew'],
    };
    Profile.Db('profile').set('tester', profile);
    let year = new Date().getFullYear();
    Profile.Db('annualTournamentPoints').set(String(year), {
        lobby: { tester: 20 },
        tours: { tester: 22 },
    });
    let card = Profile.renderProfileCard('tester', { name: 'Tester' });
    assert(card.includes('sprites/trainers/acetrainer-gen1rb.png'));
    assert(card.includes('width:460px;max-width:100%'));
    assert(card.includes('border-radius:8px;overflow:hidden;border:1px solid #112233'));
    assert(card.includes('bgcolor="#112233" style=') && card.includes('<td colspan="3"'));
    assert(card.includes('bgcolor="#cf2bd0" style=') && card.includes('<td colspan="3"'));
    assert(card.includes('<td width="64" align="center" valign="middle" style="padding:6px 4px 6px 8px;border:none;"><img src="https://'));
    assert(card.includes('" width="56" height="56" alt="Trainer avatar"'));
    assert.strictEqual((card.match(/height="32"/g) || []).length, 6);
    assert(!card.includes('border="1"'));
    assert(!card.includes('&#x2f;'));
    assert(card.includes('background-image:linear-gradient(90deg, #223344, #dddddd)'));
    assert(card.includes('<br><b>Tier Favorita:</b> gen9ou'));
    assert(card.includes('<br><b>Puntos anuales:</b> 42'));
    assert(card.includes('<b>Medallas:</b> Sin Medallas'));
    assert(card.includes('gen9ou'));
    for (let pokemon of profile.team) assert(card.includes('pokemon="' + pokemon + '"'));
    assert.strictEqual((card.match(/<psicon /g) || []).length, 6);

    Profile.Db('annualTournamentPoints').get(String(year)).tours.tester += 3;
    card = Profile.renderProfileCard('tester', { name: 'Tester' });
    assert(card.includes('<br><b>Puntos anuales:</b> 45'));

    delete profile.footerSecondary;
    Profile.Db('profile').set('tester', profile);
    card = Profile.renderProfileCard('tester', { name: 'Tester' });
    assert(card.includes('<font color="#000000"><b>Medallas:</b> Sin Medallas</font>'));

    let runEditor = function (argument) {
        let sent;
        let error;
        let context = {
            arg: argument,
            byIdent: { id: 'tester', name: 'Tester' },
            isPM: true,
            parser: { equalOrHigherGroup: () => false },
            send: message => {
                sent = message;
            },
            errorReply: message => {
                error = message;
                return false;
            },
        };
        commands.profileedit.call(context, App);
        return { html: sent || '', error };
    };

    assert(!runEditor('set, footer, #cf2bd0').error);
    assert.strictEqual(Profile.Db('profile').get('tester').footerColor, '#cf2bd0');
    assert.strictEqual(Profile.Db('profile').get('tester').footerSecondary, undefined);
    assert(!runEditor('set, footer, #cf2bd0, #ffffff').error);
    assert.strictEqual(Profile.Db('profile').get('tester').footerSecondary, '#ffffff');
    assert(!runEditor('set, footer, #abc, ').error);
    assert.strictEqual(Profile.Db('profile').get('tester').footerSecondary, '#ffffff');
    assert(runEditor('set, footer, invalid').error);
    assert(runEditor('set, footer, #123456, invalid').error);
    assert.strictEqual(Profile.Db('profile').get('tester').footerColor, '#abc');
    let footerTab = runEditor('footer').html;
    assert(footerTab.includes('<font color="#ffffff"><b>Medallas:</b> Sin Medallas</font>'));
    assert(footerTab.includes('Footer bg hex:'));
    assert(footerTab.includes('Text hex:'));
    assert(footerTab.includes('Black text color'));
    assert(footerTab.includes('White text color'));
    assert(footerTab.includes('set, footer, #abc, #000000'));
    assert(footerTab.includes('set, footer, #abc, #ffffff'));
    assert(!runEditor('clear, footer').error);
    assert.strictEqual(Profile.Db('profile').get('tester').footerColor, undefined);
    assert.strictEqual(Profile.Db('profile').get('tester').footerSecondary, undefined);
    assert(runEditor('format').html.includes('Tier Favorita: <input name="format"'));

    let commandsSource = FileSystem.readFileSync(Path.join(__dirname,
        '../src/bot-modules/profile/profile/commands.js'), 'utf8');
    assert(!commandsSource.includes("require('origindb')"));
    console.log('Profile database and footer assertions passed.');
} finally {
    Module._load = originalLoad;
    Https.get = originalHttpsGet;
}
