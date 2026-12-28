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

let logs = [];
const App = {
    config: { parser: { tokens: ['.'] } },
    bot: {
        rooms: { hispano: { users: { mod: '@', owner: '#', admin: '~', driver: '%', botrank: '*', boss: ' ' } } },
        getBotNick: () => 'Lex Bot',
    },
    userdata: { getLastSeen: id => ({ name: id }) },
    logCommandAction: () => { },
    log: message => logs.push(message),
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

// Each role sees only the section it is authorized to open.
for (let arg of ['', 'view, clans', 'view, create', 'view, manage', 'view, bet']) {
    let html = run('newbie', arg).html;
    assert.ok(html.includes('Alfa') && !html.includes('bBeta'));
    assert.ok(!html.includes('Gestionar') && !html.includes('Crear clan'));
    assert.ok(!html.includes('Solicitar unirse') && !html.includes('Invitación de'));
}
let directory = run('outsider').html;
assert.ok(directory.includes('Alfa') && directory.includes('bBeta') && directory.includes('Solicitar unirse'));
assert.ok(!directory.includes('Mi clan') && !directory.includes('Gestionar') && !directory.includes('Crear clan'));
for (let user of ['boss', 'sub']) {
    let home = run(user).html;
    assert.ok(home.includes('Mi clan') && home.includes('Gestionar mi clan'));
    assert.ok(home.includes('Alfa') && !home.includes('bBeta') && !home.includes('Crear clan'));
    let manage = run(user, 'view, manage').html;
    assert.ok(manage.includes('Gestión de Alfa') && manage.includes('Solicitudes'));
    assert.ok(!manage.includes('bBeta') && !manage.includes('Crear clan'));
    for (let view of ['clans', 'create', 'bet']) {
        let forced = run(user, 'view, ' + view).html;
        assert.ok(!forced.includes('bBeta') && !forced.includes('Crear clan'));
    }
}
let staffList = run('mod').html;
assert.ok(staffList.includes('Gestionar clanes') && staffList.includes('Crear clan') && staffList.includes('Publicar ranking'));
assert.ok(staffList.includes('Alfa') && staffList.includes('bBeta') && !staffList.includes('Gestión de Alfa'));
let creation = run('mod', 'view, create').html;
assert.ok(creation.includes('<table>') && creation.includes('data-submitsend="/msg lexbot, .clansplay create'));
assert.ok(!creation.includes('Alfa') && !creation.includes('bBeta') && !creation.includes('Solicitudes'));
let management = run('mod', 'view, alf').html;
assert.ok(management.includes('Gestión de Alfa') && management.includes('← Volver a clanes'));
assert.ok(!management.includes('bBeta') && !management.includes('data-submitsend="/msg lexbot, .clansplay create'));
assert.ok(run('mod', 'view, clan, alf').html.includes('Gestión de Alfa'));
assert.ok(creation.includes('<button class="button" disabled><b>Crear clan</b></button>'));
App.bot.rooms.hispano.users.boss = '@';
assert.ok(run('boss').html.includes('Mi clan') && !run('boss').html.includes('bBeta'));
App.bot.rooms.hispano.users.boss = ' ';
denied('boss', 'points, alf, 999');
delete clanes.clans.alf.oficials.sub;
denied('sub', 'invite, alf, friend');
assert.ok(!run('sub', 'view, manage').html.includes('Gestionar'));
clanes.clans.alf.oficials.sub = 2;
assert.ok(run('chief').html.includes('1 miembro') && !run('chief').html.includes('1 miembros'));

// Rendering escapes stored values and validates image URLs.
clanes.clans.alf.lema = '<img src=x>\n"';
clanes.clans.alf.logo = 'javascript:alert(1)';
clanes.clans.alf.medals = { bad: { name: '<test>', logo: 'javascript:alert(1)', desc: '"oops"' } };
let general = run('outsider').html;
assert.ok(general.includes('&lt;img src=x&gt;') && !general.includes('<img src=x>'));
assert.ok(!general.includes('javascript:'));
assert.ok(!general.includes('.clansplay create') && !general.includes('.clansplay view'));

// Publishing goes to the room
let published = run('mod', 'publish, alf').sent[0];
assert.ok(published.data.startsWith('/addhtmlbox ') && published.room === 'hispano');
assert.ok(!published.data.includes('javascript:') && !/[\r\n]/.test(published.data));
assert.ok(logs.some(message => message.includes('Clanes:')));
assert.ok(!run('mod', 'points, alf, 1200').sent.some(item => item.data.startsWith('/modnote')));
assert.ok(run('boss', 'publish, alf').sent[0].data.startsWith('/addhtmlbox '));
denied('boss', 'publish, bet');
denied('newbie', 'publish, alf');
assert.ok(run('mod', 'publishrank').sent[0].data.includes('Ranking de Clanes'));

// Deleting needs confirmation
assert.ok(run('mod', 'delete, bet').html.includes('.clansplay delete, bet, confirm'));
assert.ok(clanes.clans.bet);
ok('mod', 'delete, bet, confirm');
assert.ok(!stored().bet);

console.log('clansplay tests passed');
