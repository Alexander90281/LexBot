'use strict';

const assert = require('assert');
const FileSystem = require('fs');
const Os = require('os');
const Path = require('path');

const root = Path.resolve(__dirname, '..');
global.Tools = name => require(Path.join(root, 'src/tools', name + '.js'));

// The clan module reads and writes config/ relative to the working directory
const tmp = FileSystem.mkdtempSync(Path.join(Os.tmpdir(), 'clansplay-'));
process.on('exit', () => FileSystem.rmSync(tmp, { recursive: true, force: true }));
process.chdir(tmp);
FileSystem.mkdirSync('config');

const alf = {
    name: 'alf', compname: 'Alfa', members: { boss: 1, sub: 1, pleb: 1 }, leaders: { boss: 1 }, oficials: { sub: 2 },
    invitations: {}, wins: 1, losses: 2, draws: 0, rating: 1100, logo: 'https://i.imgur.com/m6wMUiW.png',
    lema: 'Hola', medals: {}, searchingWar: null,
};
FileSystem.writeFileSync('config/clans.json', JSON.stringify({ alf: alf }));

const clanes = require(Path.join(root, 'src/bot-modules/clans/clan/clan.js'));
const wars = require(Path.join(root, 'src/bot-modules/clans/wars/war.js'));
const { clansplay } = require(Path.join(root, 'src/bot-modules/clans/clan/clansplay.js'));

const App = {
    config: { parser: { tokens: ['.'] } },
    bot: {
        rooms: { hispano: { users: { mod: '@', owner: '#', admin: '~', driver: '%', botrank: '*', boss: ' ' } } },
        getBotNick: () => 'Lex Bot',
    },
    userdata: { getLastSeen: id => ({ name: id }) },
    logCommandAction: () => { },
};
clanes.setup(App);
wars.setup(App);

function run(userid, arg) {
    let sent = [];
    clansplay.call({
        arg: arg || '',
        byIdent: { id: userid, name: userid },
        send: (data, room) => sent.push({ data: data, room: room }),
        sendPM: () => { },
    }, App);
    let page = sent[sent.length - 1];
    assert.ok(page.data.startsWith('/sendhtmlpage ' + userid + ', Clanes Hispano, '));
    assert.strictEqual(page.room, 'hispano');
    assert.ok(!/[\r\n]/.test(page.data));
    return { html: page.data, sent: sent, error: page.data.includes('class="message-error"') };
}

const ok = (user, arg) => assert.ok(!run(user, arg).error, user + ' should be able to: ' + arg);
const denied = (user, arg) => {
    let before = JSON.stringify(clanes.clans);
    assert.ok(run(user, arg).error, user + ' should not be able to: ' + arg);
    assert.strictEqual(JSON.stringify(clanes.clans), before);
};
const stored = () => JSON.parse(FileSystem.readFileSync('config/clans.json').toString());

// Legacy records are loaded untouched, plus an empty requests object
assert.deepStrictEqual(clanes.clans.alf, Object.assign({ requests: {} }, alf));

// Join, cancel, reject, accept
ok('newbie', 'join, alf');
assert.ok(stored().alf.requests.newbie);
assert.ok(run('newbie').html.includes('.clansplay cancel, alf'));
ok('newbie', 'cancel, alf');
assert.ok(!clanes.clans.alf.requests.newbie);
ok('newbie', 'join, alf');
for (let user of ['newbie', 'pleb', 'driver', 'botrank']) denied(user, 'accept, alf, newbie');
ok('sub', 'reject, alf, newbie');
ok('newbie', 'join, alf');
ok('sub', 'accept, alf, newbie');
assert.ok(clanes.clans.alf.members.newbie);
assert.deepStrictEqual(clanes.clans.alf.requests, {});
denied('newbie', 'join, alf');

// Staff create, captain assignment and scores
for (let user of ['boss', 'driver', 'botrank']) {
    denied(user, 'create, bet, Beta, , Lema');
    denied(user, 'points, alf, 5000');
    denied(user, 'delete, alf, confirm');
    denied(user, 'captain, alf, pleb');
    denied(user, 'publishrank');
}
denied('mod', 'create, constructor, Bad');
denied('mod', 'create, bet, Beta, javascript:alert(1)');
ok('mod', 'create, bet, <b>Beta "x", https://example.com/a.png, Uno, dos');
assert.strictEqual(clanes.clans.bet.compname, 'bBeta "x"');
assert.strictEqual(clanes.clans.bet.lema, 'Uno,dos');
ok('owner', 'captain, bet, chief');
assert.ok(clanes.clans.bet.members.chief && clanes.clans.bet.leaders.chief);
denied('admin', 'captain, bet, boss');
ok('admin', 'points, bet, 1500');
denied('admin', 'points, bet, -1');
assert.strictEqual(stored().bet.rating, 1500);

// Clan leadership is limited to its own clan
for (let arg of ['invite, bet, someone', 'kick, bet, chief', 'view, bet']) denied('boss', arg);
denied('sub', 'promote, alf, pleb');
denied('sub', 'kick, alf, boss');
denied('pleb', 'invite, alf, friend');
ok('boss', 'promote, alf, pleb');
assert.strictEqual(clanes.clans.alf.oficials.pleb, 2);
denied('sub', 'kick, alf, pleb');
denied('sub', 'demote, alf, pleb');
ok('boss', 'demote, alf, pleb');
ok('sub', 'kick, alf, pleb');
assert.ok(!clanes.clans.alf.members.pleb);

// Invitations
ok('sub', 'invite, alf, friend');
assert.ok(run('friend').html.includes('.clansplay acceptinvite, alf'));
ok('friend', 'acceptinvite, alf');
assert.ok(clanes.clans.alf.members.friend);
ok('friend', 'leave');
assert.ok(!clanes.clans.alf.members.friend);

// War participants and clans at war are protected
wars.wars['groupchat-hispano-war'] = { teamA: 'alf', teamB: 'bet', teamAMembers: { newbie: 1 }, teamBMembers: {} };
denied('boss', 'kick, alf, newbie');
denied('mod', 'delete, alf, confirm');
delete wars.wars['groupchat-hispano-war'];

// Rendering escapes stored values and hides staff controls
clanes.clans.alf.lema = '<img src=x>\n"';
let general = run('outsider').html;
assert.ok(general.includes('&lt;img src=x&gt;') && !general.includes('<img src=x>'));
assert.ok(!general.includes('.clansplay create') && !general.includes('.clansplay view'));
assert.ok(run('mod').html.includes('data-submitsend="/msg lexbot, .clansplay create'));

// Publishing goes to the room
let published = run('mod', 'publish, alf').sent[0];
assert.ok(published.data.startsWith('/addhtmlbox ') && published.room === 'hispano');
assert.ok(run('mod', 'publishrank').sent[0].data.includes('Ranking de Clanes'));

// Deleting needs confirmation
assert.ok(run('mod', 'delete, bet').html.includes('.clansplay delete, bet, confirm'));
assert.ok(clanes.clans.bet);
ok('mod', 'delete, bet, confirm');
assert.ok(!stored().bet);

console.log('clansplay tests passed');
