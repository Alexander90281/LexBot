'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assertPage = require('./html-page-assertions.js');
const sendPage = require('../src/bot-modules/clans/send-page.js');
const root = path.resolve(__dirname, '..');
for (let invalid of ['', ' \t', '<div>\n</div>', 'é'.repeat(6001)]) {
    let error = '';
    sendPage({ byIdent: { id: 'mod' }, send: () => { throw new Error('Invalid page sent'); },
        errorReply: message => { error = message; } }, 'warnew', invalid);
    assert.ok(error);
}
global.Tools = name => require(path.join(root, 'src/tools', name + '.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'warnew-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
process.chdir(tmp);
fs.mkdirSync('config');
const clan = (name, prefix) => ({
    name, compname: name, members: { [prefix + '1']: 1, [prefix + '2']: 1, [prefix + '3']: 1, [prefix + '4']: 1 },
    leaders: { [prefix + '1']: 1 }, oficials: { [prefix + '2']: 2 }, rating: 1000, wins: 0, losses: 0, draws: 0,
});
fs.writeFileSync('config/clans.json', JSON.stringify({ alfa: clan('alfa', 'a'), beta: clan('beta', 'b') }));
const clans = require(path.join(root, 'src/bot-modules/clans/clan/clan.js'));
const wars = require(path.join(root, 'src/bot-modules/clans/wars/war.js'));
const command = require(path.join(root, 'src/bot-modules/clans/wars/warnew.js')).warnew;
const build = require(path.join(root, 'src/bot-modules/clans/wars/war-command.js'));
require(path.join(root, 'src/bot-modules/discord/main.js')).messageRoom = () => {};
let sent = [];
const app = {
    config: { parser: { tokens: ['.'] }, modules: { discord: { mainroom: 'hispano' } } },
    bot: {
        rooms: { hispano: { users: { mod: '%', voiced: '+', regular: ' ' } } },
        formats: { gen9ou: { name: '[Gen 9] OU' }, gen9uu: { name: '[Gen 9] UU' },
            gen9randombattle: { name: '[Gen 9] Random Battle' } },
        getBotNick: () => ' Lexbot',
        sendTo: (room, message) => sent.push({ room, message }),
    },
    userdata: { getLastSeen: id => ({ name: String(id).trim() }) },
    logCommandAction: () => {},
};
clans.setup(app);
wars.setup(app);
function run(user, arg, room = null, group = ' ') {
    let denied = false;
    command.call({
        arg, room, token: '.', byIdent: { id: user, name: user, group },
        can: () => true,
        send: (message, dest) => {
            if (message.startsWith('/sendhtmlpage ')) {
                assertPage(message, 'warnew');
                let pageId = message.match(/^\/sendhtmlpage [^,]+, ([^,]+), /);
                assert.ok(pageId);
                assert.strictEqual(pageId[1], 'warnew');
                assert.match(pageId[1], /^[a-z0-9]+$/);
                assert.ok(message.includes('<h2>Gestión de Guerras — Hispano</h2>'));
                assert.ok(!/[\r\n]|display\s*:\s*flex|(?:^|[; "])gap\s*:|rgba\s*\(|object-fit|overflow\s*:\s*hidden/i.test(message));
                for (let form of message.match(/<form\b[^>]*>[\s\S]*?<\/form>/gi) || []) {
                    for (let button of form.match(/<button\b[^>]*>/gi) || []) {
                        assert.match(button, /\btype="submit"/i);
                        assert.doesNotMatch(button, /\bname="send"/i);
                    }
                }
            }
            sent.push({ room: dest, message });
        },
        replyAccessDenied: () => { denied = true; },
        reply: message => { throw new Error(message); },
        errorReply: message => { throw new Error(message); },
    }, app);
    return denied;
}
function html() {
    return sent.filter(item => item.message.startsWith('/sendhtmlpage ')).slice(-1)[0].message;
}
function setup(mode = 'lineups', location = 'room') {
    run('mod', 'next, alfa, beta, 3, ' + location + ', ' + mode, 'hispano');
    run('mod', 'savecap, a1, b1' + (mode === 'total' ? ', gen9ou, no' : ''));
    for (let i = 0; i < 3; i++) {
        run('mod', 'saverow, ' + i + ', a' + (i + 1) + ', b' + (i + 1) +
            (mode === 'lineups' ? ', ' + (i === 1 ? 'gen9uu' : 'gen9ou') : ''));
    }
}
for (let size = 3; size <= 7; size++) {
    for (let location of ['room', 'groupchat']) {
        let d = { mode: 'total', tier: 'gen9ou', size, clanA: 'alfa', clanB: 'beta', location };
        assert.strictEqual(build(d), '.war new, total, gen9ou, ' + size + ', alfa, beta, ' + location);
        d.allowRandom = true;
        assert.strictEqual(build(d), '.war new, total, !gen9ou, ' + size + ', alfa, beta, ' + location);
        d.mode = 'lineups';
        assert.strictEqual(build(d), '.war new, lineups, multitier, ' + size + ', alfa, beta, ' + location);
    }
}
assert.strictEqual(build({ mode: 'total', tier: 'ge,n\r\n9', size: 3, clanA: 'a,\nb', clanB: 'c\r,d', location: 'room' }),
    '.war new, total, gen9, 3, ab, cd, room');

assert.strictEqual(run('voiced', ''), true);
assert.strictEqual(run('regular', '', 'hispano'), true);
assert.strictEqual(run('mod', ''), false);
assert.strictEqual(run('mod', '', 'hispano'), false);
assert.strictEqual(run('mod', '', 'anotherroom', '@'), true);
assert.strictEqual(run('globalmod', '', null, '@'), false);
assert.strictEqual(run('globalmod', '', null, '+'), true);
run('mod', 'next, alfa, alfa, 3, room, total');
assert.ok(html().includes('clanes distintos'));
run('mod', 'next, alfa, beta, 8, room, total');
assert.ok(html().includes('entre 3 y 7'));
setup();
assert.ok(html().includes('.war new, lineups, multitier, 3, alfa, beta, room'));
run('mod', 'savecap, a3, b1');
run('mod', 'create');
assert.ok(html().includes('capitán o subcapitán'));
run('mod', 'savecap, a1, b1');
run('mod', 'saverow, 1, a1, b2, gen9uu');
run('mod', 'create');
assert.ok(html().includes('jugadores distintos'));
setup();
sent = [];
run('mod', 'send');
assert.ok(sent.some(item => item.room === 'hispano' && item.message === '.war new, lineups, multitier, 3, alfa, beta, room'));
sent = [];
run('voiced', 'send');
assert.ok(!sent.some(item => item.message.startsWith('.war new')));
let originalNew = wars.newTeamTour;
let created;
wars.newTeamTour = function (...args) {
    created = args;
    return originalNew.apply(this, args);
};
run('mod', 'create');
assert.deepStrictEqual(created.slice(0, 7), ['hispano', 'lineups', 'Multi-Tier', 3, 'alfa', 'beta', 'room']);
assert.ok(!sent.some(item => item.message.startsWith('.war new')));
wars.newTeamTour = originalNew;
let w = wars.getTourData('hispano');
assert.strictEqual(w.tourRound, 1);
assert.strictEqual(w.authA, 'a1');
assert.deepStrictEqual(Object.values(w.matchups).map(m => [m.from, m.to, m.tier]),
    [['a1', 'b1', '[Gen 9] OU'], ['a2', 'b2', '[Gen 9] UU'], ['a3', 'b3', '[Gen 9] OU']]);
assert.ok(wars.findTourFromMatchup('a2', 'b2', '[Gen 9] UU', ''));
assert.strictEqual(wars.findTourFromMatchup('a2', 'b2', '[Gen 9] OU', ''), null);
assert.ok(html().includes('Guerra creada: <code>.war new, lineups, multitier, 3, alfa, beta, room</code>'));
run('mod', 'tab, active');
run('mod', 'open, hispano');
run('mod', 'replace, hispano, a1, b4');
assert.ok(html().includes('mismo clan'));
run('mod', 'replace, hispano, a1, a4');
assert.strictEqual(w.matchups.a1.from, 'a4');
run('mod', 'tab, new');
run('mod', 'next, alfa, beta, 3, room, total');
assert.ok(html().includes('Ya hay una guerra'));
wars.endTeamTour('hispano');
setup('total', 'groupchat');
let originalRandom = Math.random;
Math.random = () => 0;
run('mod', 'shuffle');
Math.random = originalRandom;
run('mod', 'create');
w = wars.getTourData('groupchat-hispano-alfavsbeta');
assert.strictEqual(w.type, 'total');
assert.strictEqual(new Set(Object.values(w.matchups).map(m => m.to)).size, 3);
assert.deepStrictEqual(['a1', 'a2', 'a3'].map(id => w.matchups[id].to), ['b2', 'b3', 'b1']);
assert.ok(html().includes('.war new, total, gen9ou, 3, alfa, beta, groupchat'));
wars.endTeamTour('groupchat-hispano-alfavsbeta');
for (let i = 0; i < 3; i++) wars.newTeamTour('groupchat-hispano-other' + i, 'total', 'OU', 3, 'alfa', 'beta', 'groupchat');
run('mod', 'next, alfa, beta, 3, groupchat, total');
assert.ok(html().includes('límite de guerras'));
for (let i = 0; i < 3; i++) wars.endTeamTour('groupchat-hispano-other' + i);
setup('total');
run('mod', 'savecap, a2, b1, gen9randombattle, yes');
run('mod', 'send');
assert.ok(sent.some(item => item.message === '.war new, total, !gen9randombattle, 3, alfa, beta, room'));
app.bot.rooms.hispano.users.mod = '+';
let before = sent.length;
assert.strictEqual(run('mod', 'send'), true);
assert.strictEqual(sent.length, before);
app.bot.rooms.hispano.users.mod = '%';
clans.clans.alfa.name = '<script>\n&';
run('mod', 'back');
assert.ok(!html().includes('<script>'));
clans.clans.alfa.name = 'alfa';
for (let i = 0; i < 1000; i++) {
    app.bot.formats['format' + i] = { name: 'Format ' + i };
    clans.clans.alfa.members['member' + i] = 1;
    clans.clans.beta.members['player' + i] = 1;
}
run('mod', 'next, alfa, beta, 7, room, lineups');
assert.ok(html().includes('Paso 2') && html().includes('name="tier"'));
assert.ok(!html().includes('Format 999') && !html().includes('member999'));
run('mod', 'saverow, 6, member999, player999, format999');
assert.ok(html().includes('value="member999"') && html().includes('value="format999"'));
console.log('warnew tests passed');
