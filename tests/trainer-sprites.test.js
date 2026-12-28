'use strict';

const assert = require('assert');
const EventEmitter = require('events');
const FileSystem = require('fs');
const Module = require('module');
const Os = require('os');
const Path = require('path');
const Https = require('https');

const temporaryDirectory = FileSystem.mkdtempSync(Path.join(Os.tmpdir(), 'trainer-sprites-'));
const originalDirectory = process.cwd();
const originalLoad = Module._load;
const originalHttpsGet = Https.get;
const originalSetInterval = global.setInterval;
const profileData = {};

function escapeHTML(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function visibleSprites(html) {
    return Array.from(html.matchAll(/alt="([a-z0-9_-]+)"/g), match => match[1]);
}

global.Tools = name => {
    if (name === 'text') {
        return {
            escapeHTML,
            mainRoom: () => 'lobby',
            parseUserIdent: user => ({ id: String(user).toLowerCase(), name: user }),
            toId: value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
        };
    }
    if (name === 'typechart') return {};
    if (name === 'inexact-pokemon') return {};
    if (name === 'util') return { hashColor: () => 'black' };
    throw new Error('Unexpected Tools dependency: ' + name);
};

Module._load = function (request, parent, isMain) {
    if (request === 'origindb') {
        return () => name => ({
            get: (key, fallback) => name === 'profile' ? (profileData[key] || fallback) : fallback,
            set: (key, value) => {
                if (name === 'profile') profileData[key] = value;
            },
        });
    }
    if (request === '../../league/liga/league.js' || request === '../../clans/clan/clan.js') return {};
    return originalLoad.call(this, request, parent, isMain);
};

try {
    FileSystem.mkdirSync(Path.join(temporaryDirectory, 'config'));
    FileSystem.writeFileSync(Path.join(temporaryDirectory, 'config/trainer-sprites.json'), JSON.stringify([
        'Aaron', 'aaron', 'acetrainer-gen1rb', 'acerola-masters3', 'tateandliza-gen3',
        'zirco-unite', 'invalid sprite', ...Array.from({ length: 40 }, (_, index) => 'extra-' + index),
    ]));
    process.chdir(temporaryDirectory);

    const Profile = require('../src/bot-modules/profile/profile/profiles.js');
    const commands = require('../src/bot-modules/profile/profile/commands.js');
    Profile.renderProfileCard = () => '';

    const catalog = Profile.getTrainerSprites();
    assert(catalog.includes('aaron'));
    assert(catalog.includes('acetrainer-gen1rb'));
    assert(!catalog.includes('invalid sprite'));
    assert.strictEqual(catalog.filter(sprite => sprite === 'aaron').length, 1);

    const App = {
        bot: {
            getBotNick: () => 'Bot',
            rooms: { lobby: { users: {} } },
        },
        reportCrash: err => {
            throw err;
        },
    };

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

    let gen1 = runEditor('trainer, gen1, 1').html;
    let gen3 = runEditor('trainer, gen3, 0').html;
    let masters = runEditor('trainer, masters, 0').html;
    let other = runEditor('trainer, other, 0').html;
    let otherSecondPage = runEditor('trainer, other, 1').html;
    let all = runEditor('trainer, all, 0').html;
    assert(gen1.includes('alt="acetrainer-gen1rb"'));
    assert(gen3.includes('alt="tateandliza-gen3"'));
    assert(masters.includes('alt="acerola-masters3"'));
    assert(other.includes('alt="aaron"'));
    assert(otherSecondPage.includes('alt="zirco-unite"'));
    assert(all.includes('alt="aaron"') && all.includes('alt="acetrainer-gen1rb"'));
    for (let html of [gen1, gen3, masters, other, otherSecondPage, all]) {
        let listedSprites = visibleSprites(html);
        assert.strictEqual(new Set(listedSprites).size, listedSprites.length);
    }
    for (let label of ['Default', 'Gen 1', 'Gen 9', 'Masters', 'Other', 'All']) {
        assert(all.includes('>' + label + '</button>'));
    }
    assert(!all.includes('Gen al') && !all.includes('Gen ot'));
    assert(!all.includes('&#x2f;'));
    assert(all.includes('src="https://play.pokemonshowdown.com/sprites/trainers/'));
    let spriteForms = visibleSprites(all);
    assert.strictEqual(spriteForms.length, 24);
    assert.strictEqual(new Set(spriteForms).size, spriteForms.length);
    assert(all.includes('Page 1 of '));
    let secondPage = runEditor('trainer, all, 1').html;
    assert(secondPage.includes('Page 2 of '));
    assert.strictEqual((secondPage.match(/data-submitsend="\/msg bot, \.profileedit set, trainer,/g) || []).length, 24);

    let crossCategorySearch = runEditor('trainer, gen1, 0, tateandliza').html;
    assert(crossCategorySearch.includes('alt="tateandliza-gen3"'));
    assert(crossCategorySearch.includes('name="query"'));
    assert(runEditor('trainer, all, 0, no-such-avatar').html.includes('No trainer sprites match your search.'));

    assert(!runEditor('set, trainer, acetrainer-gen1rb, gen1, 0').error);
    assert.strictEqual(profileData.tester.avatar, 'acetrainer-gen1rb');
    assert(runEditor('set, trainer, invalid sprite, gen1, 0').error);
    assert.strictEqual(profileData.tester.avatar, 'acetrainer-gen1rb');

    let intervalCallback;
    global.setInterval = callback => {
        intervalCallback = callback;
        return { unref: () => {} };
    };
    Https.get = (url, responseHandler) => {
        assert.strictEqual(url, 'https://play.pokemonshowdown.com/sprites/trainers/');
        let responseEvents = {};
        let response = {
            statusCode: 200,
            headers: {},
            on: (event, listener) => {
                responseEvents[event] = listener;
                return response;
            },
            resume: () => {},
        };
        let request = new EventEmitter();
        request.setTimeout = () => {};
        responseHandler(response);
        responseEvents.data('<a href="Zirco-Unite.png"><a href="AARON.png"><a href="tateandliza-gen3.png"><a href="bad sprite.png"><a href="AARON.png">');
        responseEvents.end();
        return request;
    };
    Profile.setup(App);
    let syncedCatalog = ['aaron', 'tateandliza-gen3', 'zirco-unite'];
    assert.deepStrictEqual(JSON.parse(FileSystem.readFileSync('config/trainer-sprites.json', 'utf8')), syncedCatalog);
    assert.deepStrictEqual(Profile.getSyncedTrainerSprites(), syncedCatalog);

    Https.get = (url, responseHandler) => {
        let responseEvents = {};
        let response = {
            statusCode: 200,
            headers: {},
            on: (event, listener) => {
                responseEvents[event] = listener;
                return response;
            },
            resume: () => {},
        };
        let request = new EventEmitter();
        request.setTimeout = () => {};
        responseHandler(response);
        responseEvents.data('<html>empty index</html>');
        responseEvents.end();
        return request;
    };
    intervalCallback();
    assert.deepStrictEqual(JSON.parse(FileSystem.readFileSync('config/trainer-sprites.json', 'utf8')), syncedCatalog);
    console.log('Trainer sprite assertions passed.');
} finally {
    Module._load = originalLoad;
    Https.get = originalHttpsGet;
    global.setInterval = originalSetInterval;
    process.chdir(originalDirectory);
    FileSystem.rmSync(temporaryDirectory, { recursive: true, force: true });
}
