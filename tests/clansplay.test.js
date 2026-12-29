'use strict';

const assert = require('assert');
const FileSystem = require('fs');
const Os = require('os');
const Path = require('path');
const assertPage = require('./html-page-assertions.js');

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
FileSystem.writeFileSync('config/clans.json', JSON.stringify({ alf: alf, ghost: null }));

const clanes = require(Path.join(root, 'src/bot-modules/clans/clan/clan.js'));
const wars = require(Path.join(root, 'src/bot-modules/clans/wars/war.js'));
const { clansplay } = require(Path.join(root, 'src/bot-modules/clans/clan/clansplay.js'));
const boxes = require(Path.join(root, 'src/bot-modules/clans/clan/boxes.js'));
const commands = require(Path.join(root, 'src/bot-modules/clans/clan/commands.js'));

let logs = [];
const App = {
    config: { parser: { tokens: ['.'] }, modules: { discord: { mainroom: 'hispano' } } },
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
    assertPage(page.data, 'clansplay');
    let pageId = page.data.match(/^\/sendhtmlpage [^,]+, ([^,]+), /);
    assert.ok(pageId);
    assert.strictEqual(pageId[1], 'clansplay');
    assert.match(pageId[1], /^[a-z0-9]+$/);
    assert.strictEqual(page.room, 'hispano');
    assert.ok(!/[\r\n]/.test(page.data));
    assert.ok(page.data.includes('<h2>Clanes Hispano</h2>'));
    return { html: page.data, sent: sent, error: page.data.includes('class="message-error"') };
}

const ok = (user, arg) => assert.ok(!run(user, arg).error, user + ' should be able to: ' + arg);
const denied = (user, arg) => {
    let before = JSON.stringify(clanes.clans);
    assert.ok(run(user, arg).error, user + ' should not be able to: ' + arg);
    assert.strictEqual(JSON.stringify(clanes.clans), before);
};
const stored = () => JSON.parse(FileSystem.readFileSync('config/clans.json').toString());

// A null record on disk does not break loading
assert.strictEqual(clanes.clans.ghost, null);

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

// Only staff can update a clan logo, and the URL is persisted.
for (let user of ['boss', 'sub', 'driver', 'botrank', 'outsider']) {
    denied(user, 'logo, alf, https://example.com/logo.png');
}
let logoUpdate = run('mod', 'logo, alf,  https://example.com/logo,a.png?x=1&y=2  ');
assert.ok(!logoUpdate.error && logoUpdate.html.includes('Logo actualizado.') && logoUpdate.html.includes('Gestión de Alfa'));
assert.strictEqual(clanes.clans.alf.logo, 'https://example.com/logo,a.png?x=1&y=2');
assert.strictEqual(stored().alf.logo, clanes.clans.alf.logo);
ok('owner', 'logo, alf, http://example.com/logo.png');
assert.strictEqual(stored().alf.logo, 'http://example.com/logo.png');
for (let invalid of ['', '   ', 'javascript:alert(1)', 'data:image/png;base64,abc', 'ftp://example.com/logo.png',
    'https://?no-host', 'https://example.com:invalid/logo.png', 'https://example.com/a b',
    'https://example.com/a\x01b', 'https://example.com/' + 'a'.repeat(181)]) {
    denied('mod', 'logo, alf, ' + invalid);
    assert.strictEqual(stored().alf.logo, 'http://example.com/logo.png');
}
ok('mod', 'logo, alf, ' + alf.logo);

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
for (let i = 0; i < 100; i++) {
    let id = 'clan' + i;
    clanes.clans[id] = Object.assign({}, clanes.clans.alf, { name: id, compname: id, rating: 1000 - i, requests: {}, invitations: {} });
}
assert.ok(run('outsider', 'view, clans, 0').html.includes('Siguiente'));
let lastDirectory = run('outsider', 'view, clans, 999').html;
assert.ok(lastDirectory.includes('clan99') && lastDirectory.includes('Anterior'));
for (let i = 0; i < 100; i++) delete clanes.clans['clan' + i];
for (let i = 0; i < 100; i++) clanes.clans.alf.members['member' + i] = 1;
for (let i = 0; i < 100; i++) {
    clanes.clans.alf.requests['request' + i] = 1;
    clanes.clans.alf.invitations['invite' + i] = 1;
}
assert.ok(run('boss').html.includes('Siguiente'));
assert.ok(run('boss', 'view, my, 999').html.includes('member99'));
let lastManagement = run('mod', 'view, clan, alf, 999').html;
assert.ok(lastManagement.includes('member99') && lastManagement.includes('request99') && lastManagement.includes('invite99'));
for (let i = 0; i < 100; i++) delete clanes.clans.alf.members['member' + i];
for (let i = 0; i < 100; i++) {
    delete clanes.clans.alf.requests['request' + i];
    delete clanes.clans.alf.invitations['invite' + i];
}
for (let user of ['boss', 'sub']) {
    let home = run(user).html;
    assert.ok(home.includes('Mi clan') && home.includes('Gestionar mi clan'));
    assert.ok(home.includes('Alfa') && !home.includes('bBeta') && !home.includes('Crear clan'));
    let manage = run(user, 'view, manage').html;
    assert.ok(manage.includes('Gestión de Alfa') && manage.includes('Solicitudes'));
    assert.ok(!manage.includes('.clansplay logo,') && !manage.includes('name="logo"'));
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
assert.ok(management.includes('data-submitsend="/msg lexbot, .clansplay logo, alf, {logo}"'));
assert.ok(management.includes('Logo (URL): <input name="logo" maxlength="200" />'));
assert.ok(management.includes('>Guardar logo</button>'));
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
assert.match(run('chief').html, /<center><b>Miembros<\/b><\/center><table [^>]*><tr><td [^>]*>chief</);

// One-shot editor is confined to the clan's captain and Hispano staff.
let editor = run('boss').html;
assert.ok(editor.includes('Vista previa primario') && editor.includes('Vista previa secundario'));
assert.strictEqual((editor.match(/<form data-submitsend=/g) || []).length, 1);
assert.ok(editor.includes('Primario hex:') && editor.includes('Secundario hex:') && editor.includes('Texto hex:'));
assert.ok(editor.includes('>Guardar</button>') && editor.includes('>Limpiar</button>'));
assert.match(editor, /<td bgcolor="#e8f4f2"><font color="#[0-9a-f]+">Vista previa primario<\/font>/i);
assert.match(editor, /<td bgcolor="#d9e8f5"><font color="#[0-9a-f]+">Vista previa secundario<\/font>/i);
let colorForm = editor.match(/<form data-submitsend="[^"]*\.clansplay colors,[\s\S]*?<\/form>/);
assert.ok(colorForm);
assert.ok(colorForm[0].includes('>Guardar</button>') && !colorForm[0].includes('Limpiar'));
assert.ok(editor.includes('</form><button class="button" name="send" value="/msg lexbot, .clansplay clearcolors, alf">Limpiar</button>'));
assert.ok(editor.includes('>Limpiar</button> <div style="margin-top:8px;"><b>Miembros</b></div>'));
assert.ok(editor.indexOf('</table><button class="button" name="send" value="/msg lexbot, .clansplay leave">Abandonar clan') > editor.indexOf('<div style="margin-top:8px;"><b>Miembros</b></div>'));

// The private roster fills columns vertically and paginates independently of management.
let savedMembers = clanes.clans.alf.members;
for (let count of [1, 2, 7, 24, 25]) {
    let names = ['boss'].concat(Array.from({ length: count - 1 }, (_, i) => 'roster' + String(i).padStart(2, '0')));
    clanes.clans.alf.members = Object.fromEntries(names.map(name => [name, 1]));
    let page = run('boss', 'view, my, 0').html;
    let roster = page.split('<div style="margin-top:8px;"><b>Miembros</b></div>')[1];
    let table = roster.match(/^<table width="100%" cellspacing="0" cellpadding="2" style="border-collapse:collapse;font-size:12px;">(.*?)<\/table>/);
    assert.ok(table);
    let cells = [...table[1].matchAll(/<td width="33%" valign="top" style="padding:2px 8px 2px 0;vertical-align:top;">(.*?)<\/td>/g)].map(match => match[1]);
    let pageNames = names.slice(0, 24).sort((a, b) => a.localeCompare(b));
    let rows = Math.ceil(pageNames.length / 3);
    let expected = [];
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 3; col++) {
            let name = pageNames[col * rows + row];
            expected.push(name ? name + ' <small>(' + (name === 'boss' ? 'Capitán' : 'Miembro') + ')</small> ' : '&nbsp;');
        }
    }
    assert.deepStrictEqual(cells, expected);
    assert.ok(!/display\s*:\s*(?:flex|grid)|column-count|gap\s*:|rgba\(/i.test(table[0]));
    assert.strictEqual(roster.includes('Página 1 de 2'), count > 24);
    assert.strictEqual(roster.includes('Siguiente'), count > 24);
    assert.ok(!roster.includes('Anterior') && !roster.includes('Página 1 de 1'));
    if (count > 24) {
        let next = run('boss', 'view, my, 1').html.split('<div style="margin-top:8px;"><b>Miembros</b></div>')[1];
        assert.ok(next.includes('roster23') && next.includes('Página 2 de 2') && next.includes('Anterior') && !next.includes('Siguiente'));
    }
}
clanes.clans.alf.members = savedMembers;
for (let user of ['newbie', 'sub']) {
    assert.ok(!run(user).html.includes('Vista previa primario'));
    denied(user, 'colors, alf, #123, #abcdef, #fff');
    denied(user, 'clearcolors, alf');
}
assert.ok(!run('chief').html.includes('.clansplay colors, alf'));
denied('chief', 'colors, alf, #123, #abcdef, #fff');
denied('chief', 'clearcolors, alf');
denied('boss', 'colors, bet, #123, #abcdef, #fff');
denied('boss', 'clearcolors, bet');
for (let user of ['mod', 'owner', 'admin']) {
    clanes.clans.alf.members[user] = 1;
    assert.ok(run(user).html.includes('Vista previa primario'));
    ok(user, 'colors, alf, #123, #abcdef, #fff');
    ok(user, 'clearcolors, alf');
    delete clanes.clans.alf.members[user];
}
for (let invalid of ['red', '#12', '#1234', '#12345678', 'url(x)', '#fff; color:red']) {
    denied('boss', 'colors, alf, ' + invalid + ', #fff, ');
    denied('boss', 'colors, alf, #fff, ' + invalid + ', ');
    denied('boss', 'colors, alf, #fff, #000, ' + invalid);
}
denied('boss', 'colors, alf, #fff, #000');
let savedColors = run('boss', 'colors, alf, #123, #ABCDEF, #456');
assert.ok(!savedColors.error && savedColors.html.includes('bgcolor="#123"') && savedColors.html.includes('bgcolor="#ABCDEF"'));
assert.ok(savedColors.html.includes('value="#456"'));
assert.strictEqual(stored().alf.primaryColor, '#123');
assert.strictEqual(stored().alf.secondaryColor, '#ABCDEF');
assert.strictEqual(stored().alf.textColor, '#456');

// The default view with custom colors and a logo passes /sendhtmlpage checks (asserted by run)
let myPage = run('boss').html;
assert.ok(myPage.includes('<b>Mi clan</b>') && myPage.includes('value="#ABCDEF"'));
assert.ok(myPage.includes('<img src="https://i.imgur.com/m6wMUiW.png"'));
clanes.clans.alf.logo = 'HTTP://example.com/a.png?x=1&y=2';
assert.ok(run('boss').html.includes('<img src="https://example.com/a.png?x=1&amp;y=2"'));
clanes.clans.alf.logo = alf.logo;

ok('boss', 'colors, alf, #000, #000, ');
assert.ok(!('textColor' in stored().alf));
assert.ok(run('boss').html.includes('<font color="#ffffff">'));
clanes.clans.alf.cardColor = '#abc';
ok('boss', 'clearcolors, alf');
assert.ok(!('cardColor' in stored().alf) && !('primaryColor' in stored().alf));
assert.ok(run('boss').html.includes('value="#e8f4f2"') && run('boss').html.includes('value="#d9e8f5"'));
clanes.clans.alf.cardColor = '#abc';
assert.ok(run('boss').html.includes('value="#abc"'));
ok('boss', 'clearcolors, alf');
clanes.clans.alf.primaryColor = '#fff; background:url(evil)';
clanes.clans.alf.secondaryColor = 'red';
clanes.clans.alf.textColor = 'inherit';
assert.ok(!run('boss').html.includes('background:url(evil)') && run('boss').html.includes('value="#e8f4f2"'));
ok('boss', 'clearcolors, alf');

// All command surfaces embed the same live card, expanded only in the page.
clanes.clans.bet.primaryColor = '#123';
clanes.clans.bet.secondaryColor = '#456789';
clanes.clans.bet.textColor = '#fff';
clanes.clans.bet.lema = '<hello>\r\n"';
clanes.clans.bet.rating = 1777;
let card = boxes.card('bet');
assert.ok(card.includes('Clan - bBeta &quot;x&quot;') && card.includes('Guerras: 0'));
assert.ok(!card.includes('Records:') && card.includes('Victorias: 0') &&
    card.includes('Empates: 0') && card.includes('Derrotas: 0'));
assert.ok(card.includes('<center><font color="#fff"><b>Clan - bBeta &quot;x&quot;</b></font></center>'));
assert.match(card, /<center><b>Miembros<\/b><\/center><table [^>]*><tr><td [^>]*>chief</);
assert.ok(card.includes('#123') && card.includes('#456789') && card.includes('#fff'));
assert.ok(!/[\r\n]/.test(card) && !card.includes('<ul>') && !card.includes('<li>'));
assert.ok(card.startsWith('<table width="100%" cellspacing="0" cellpadding="5" bgcolor="#123" ' +
    'style="background: linear-gradient(90deg, #123, #456789)"><tr>'));
assert.ok(card.includes('<td width="58%" valign="top" bgcolor="#123" style="background: transparent">'));
assert.ok(card.includes('<td width="42%" valign="top" bgcolor="#123" style="background: transparent">'));
assert.ok(card.includes('<tr><td colspan="2" bgcolor="#456789"><font color="#fff">LEMA: <i>"&lt;hello&gt;&quot;"</i></font></td></tr></table>'));
assert.ok(!/display\s*:\s*flex|grid|(?:^|[; "])gap\s*:|object-fit|rgba\s*\(|[\r\n]/i.test(card));
let ownPage = run('chief').html;
assert.ok(ownPage.includes(card) && !ownPage.includes('<details>'));
let chatCard = boxes.infoBox('bet');
assert.ok(chatCard.includes('<details><summary>Ficha de bBeta &quot;x&quot;</summary>') && chatCard.includes(card));
assert.ok(run('mod', 'publish, bet').sent[0].data.includes(chatCard));
function runCommand(name) {
    let output = '';
    commands[name].call({
        arg: 'bet', isPM: true, byIdent: { id: 'commandtester', name: 'commandtester' }, room: 'hispano',
        can: () => true, send: data => { output = data; },
        pmReply: message => { throw new Error(message); }, reply: message => { throw new Error(message); },
        errorReply: message => { throw new Error(message); },
    }, App);
    return output;
}
for (let name of ['clan', 'claninfo']) {
    let output = runCommand(name);
    assert.ok(output.includes(chatCard) && !/[\r\n]/.test(output));
}

// Explicit text colors apply throughout, even when they have low contrast.
let originalBet = clanes.clans.bet;
clanes.clans.bet = {
    compname: 'Amor <por>, Inteleon', members: { 'nick<one>': 1, 'nick,two': 1 },
    primaryColor: '#C8EDED', secondaryColor: '#F9EAC1', textColor: '#fff',
    wins: 3, draws: 2, losses: 1, logo: 'https://example.com/a,b.png?x=1&y=2',
    lema: 'Hola <mundo>, "clan"',
};
card = boxes.card('bet');
assert.ok(card.includes('Clan - Amor &lt;por&gt;&#44; Inteleon'));
assert.ok(card.includes('Guerras: 6<br>Victorias: 3<br>Empates: 2<br>Derrotas: 1'));
assert.match(card, />nick&lt;one&gt;<\/td><td [^>]*>nick&#44;two</);
let logoCell = '<td valign="top" style="background:transparent; border:0;">' +
    '<img src="https://example.com/a&#44;b.png?x=1&amp;y=2" width="80" height="80" border="0" alt="Clan logo" ' +
    'style="background:transparent; border:0;">';
// The logo container must not emit any white fill or border of its own
assert.doesNotMatch(logoCell, /bgcolor|white|#fff/i);
assert.ok(card.includes('<table cellspacing="0" cellpadding="4"><tr>' + logoCell +
    '</td><td valign="top"><font color="#fff">Guerras: 6<br>Victorias: 3<br>Empates: 2<br>Derrotas: 1</font>'));
assert.ok(card.includes('<center><font color="#fff"><b>Clan - Amor &lt;por&gt;&#44; Inteleon</b></font></center>'));
assert.match(card, /<font color="#fff"><center><b>Miembros<\/b><\/center><table .*nick&#44;two<\/td><\/tr><\/table><\/font>/);
assert.ok(card.includes('colspan="2" bgcolor="#F9EAC1"><font color="#fff">LEMA: <i>"Hola &lt;mundo&gt;&#44; &quot;clan&quot;"</i></font>'));
clanes.clans.bet.secondaryColor = '#000';
card = boxes.card('bet');
assert.ok(card.includes('bgcolor="#000"><font color="#fff">'));
clanes.clans.bet.textColor = ' #666 ';
card = boxes.card('bet');
assert.strictEqual((card.match(/<font color="#666">/g) || []).length, 4);
delete clanes.clans.bet.textColor;
card = boxes.card('bet');
assert.ok(card.includes('<center><font color="#000000"><b>Clan - '));
assert.ok(card.includes('bgcolor="#000"><font color="#ffffff">'));
clanes.clans.bet.textColor = 'invalid';
assert.strictEqual(boxes.card('bet'), card);
clanes.clans.bet.wars = 9;
assert.ok(boxes.card('bet').includes('Guerras: 9'));
clanes.clans.bet = Object.assign({}, originalBet);
delete clanes.clans.bet.wins;
delete clanes.clans.bet.draws;
delete clanes.clans.bet.losses;
delete clanes.clans.bet.logo;
assert.ok(run('chief').html.includes('Guerras: 0<br>Victorias: 0<br>Empates: 0<br>Derrotas: 0'));
clanes.clans.bet = { name: 'bet' };
card = boxes.card('bet');
assert.ok(card.includes('Guerras: 0<br>Victorias: 0<br>Empates: 0<br>Derrotas: 0'));
assert.ok(card.includes('<b>Miembros</b></center></font>') && !card.includes('<img'));
assert.ok(card.includes('LEMA: <i>""</i></font>'));
assert.ok(!card.includes('NaN') && !card.includes('undefined'));
clanes.clans.bet = originalBet;

// Rendering escapes stored values and validates image URLs.
clanes.clans.alf.lema = '<img src=x>\n"';
clanes.clans.alf.logo = 'javascript:alert(1)';
clanes.clans.alf.medals = { bad: { name: '<test>', logo: 'javascript:alert(1)', desc: '"oops"' } };
let general = run('outsider').html;
assert.ok(general.includes('&lt;img src=x&gt;') && !general.includes('<img src=x>'));
assert.ok(!general.includes('javascript:'));
clanes.clans.alf.logo = 'https://?no-host';
assert.ok(!boxes.card('alf').includes('<img'));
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

// Prestige ranking uses numeric ratings, wins as a tie-breaker, and then clan IDs.
const rankingFixtures = {
    '2': { name: 'Two', compname: 'Two', rating: '2000', wins: 1 },
    '10': { name: 'Ten', compname: 'Ten', rating: 3000, wins: 0 },
    rankbeta: { name: 'RankBeta', compname: 'RankBeta', rating: '2000', wins: 4 },
    rankalpha: { name: 'RankAlpha', compname: 'RankAlpha', rating: 2000, wins: 4 },
    rankmissing: { name: 'RankMissing', compname: 'RankMissing' },
};
Object.assign(clanes.clans, rankingFixtures);
const expectedRanking = ['Ten', 'RankAlpha', 'RankBeta', 'Two', 'bet', 'alf', 'RankMissing'];
function assertRanking(html) {
    let rows = [...html.matchAll(/<tr style="background-color: rgba\(242,247,250,\.98\)"><td>[\s\S]*?<font color=red>([^<]+)<\/font>/g)]
        .map(match => match[1]);
    assert.deepStrictEqual(rows, expectedRanking);
    assert.ok(!html.includes('NaN') && !html.includes('undefined'));
}
assertRanking(boxes.rankingBox('rank', 'Ranking de Clanes por Prestigio'));
let rankPage;
commands.clans.call({
    isPM: true, arg: 'prestigio', byIdent: { id: 'outsider' },
    send: (data, room) => { rankPage = { data: data, room: room }; },
}, App);
assert.ok(rankPage.data.startsWith('/sendhtmlpage outsider, Clans Ranking, '));
assert.strictEqual(rankPage.room, 'hispano');
assertRanking(rankPage.data);
let chatRank;
commands.clanslb.call({
    arg: 'points', room: 'hispano', byIdent: { id: 'ranktester' },
    can: () => true, send: (data, room) => { chatRank = { data: data, room: room }; },
}, App);
assert.ok(chatRank.data.startsWith('/addhtmlbox ') && chatRank.room === 'hispano');
assertRanking(chatRank.data);
let rankBox = run('mod', 'publishrank').sent[0];
assert.ok(rankBox.data.startsWith('/addhtmlbox ') && rankBox.room === 'hispano');
assertRanking(rankBox.data);
for (let id of Object.keys(rankingFixtures)) delete clanes.clans[id];

// Deleting needs confirmation
assert.ok(run('mod', 'delete, bet').html.includes('.clansplay delete, bet, confirm'));
assert.ok(clanes.clans.bet);
ok('mod', 'delete, bet, confirm');
assert.ok(!stored().bet);

// Malformed records do not blank the window
clanes.clans.broken = { members: { lost: 1 } };
clanes.clans.empty = {};
for (let [user, arg] of [['outsider', ''], ['lost', ''], ['mod', ''], ['mod', 'view, broken'], ['mod', 'view, empty']]) {
    let page = run(user, arg);
    assert.ok(!page.error, user + ' ' + arg);
    assert.ok(page.html.includes('broken') || page.html.includes('empty'));
}
assert.ok(run('outsider').html.includes('Alfa'));
assert.ok(run('mod', 'view, ghost').html.includes('Alfa'));
denied('mod', 'publish, ghost');
ok('mod', 'add, alf, recruit');

// Four maximum-size wars still fit the private HTML page and each has ordered fields.
for (let i = 0; i < 4; i++) {
    wars.newTeamTour('groupchat-hispano-size' + i, 'lineups', 'Multi-Tier', 7, 'alf', 'other', 'groupchat', 'boss', 'other');
}
let lineupPage = run('boss').html;
assert.strictEqual((lineupPage.match(/Registrar alineación<\/button>/g) || []).length, 4);
assert.strictEqual((lineupPage.match(/name="p[1-7]"/g) || []).length, 28);
assert.ok(lineupPage.includes('.war reg, groupchat-hispano-size0, {p1}'));
savedMembers = clanes.clans.alf.members;
clanes.clans.alf.members = Object.fromEntries(['boss'].concat(Array.from({ length: 23 }, (_, i) =>
    'rosterlongname' + String(i).padStart(2, '0'))).map(name => [name, 1]));
assert.ok(!run('boss').error);
clanes.clans.alf.members = savedMembers;
for (let i = 0; i < 4; i++) wars.setWarTiers('groupchat-hispano-size' + i, Array(7).fill('Gen9randombattle'));
assert.ok(!run('boss').error);
for (let i = 0; i < 4; i++) wars.endTeamTour('groupchat-hispano-size' + i);
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 3, 'alf', 'other', 'room', 'boss', 'other');
wars.setWarTiers('hispano', ['Gen7ou', 'Gen7ou', '<Gen9>']);
let tierPage = run('boss').html;
assert.ok(tierPage.includes('<b>Las tiers a jugarse son:</b> Gen7ou, Gen7ou, &lt;Gen9&gt; — Registre en ese orden a sus miembros.'));
assert.ok(tierPage.includes('1. Gen7ou: <input name="p1"') && tierPage.includes('2. Gen7ou: <input name="p2"') &&
    tierPage.includes('3. &lt;Gen9&gt;: <input name="p3"'));
wars.endTeamTour('hispano');

// Member table: two columns filled in order, font shrinking as the roster grows
for (let [count, font] of [[1, '12px'], [10, '12px'], [11, '11px'], [20, '10px'], [30, '9px'], [40, '8.5px']]) {
    let names = Array.from({ length: count }, (_, i) => 'm' + (i + 1) + 'x');
    clanes.clans.sized = { members: Object.fromEntries(names.map(name => [name, 1])) };
    let table = boxes.card('sized');
    assert.ok(table.includes('<table width="100%" cellspacing="0" cellpadding="0" style="font-size:' + font + ';'), count);
    let half = Math.ceil(count / 2);
    let right = names.slice(half).concat(count % 2 ? ['&nbsp;'] : []);
    assert.ok(table.includes('<tr><td width="50%" style="padding:1px 6px 1px 0;vertical-align:top;">' +
        names.slice(0, half).join('<br>') + '</td><td width="50%" style="padding:1px 0 1px 6px;vertical-align:top;">' +
        right.join('<br>') + '</td></tr></table>'), count);
    assert.ok(!/display\s*:|grid|column-count|gap\s*:|rgba\(|[\r\n]/.test(table));
}
delete clanes.clans.sized;

// Unexpected render or send errors are reported to the user
let crashes = [];
App.reportCrash = err => crashes.push(err.message);
function runFailing(context) {
    let replies = [];
    assert.doesNotThrow(() => clansplay.call(Object.assign({
        arg: '', byIdent: { id: 'boss', name: 'boss' }, send: () => { }, errorReply: message => replies.push(message),
    }, context), App));
    assert.strictEqual(replies.length, 1);
}
App.userdata.getLastSeen = () => { throw new Error('render failed'); };
runFailing({});
App.userdata.getLastSeen = id => ({ name: id });
runFailing({ send: () => { throw new Error('send failed'); } });
assert.deepStrictEqual(crashes, ['render failed', 'send failed']);

console.log('clansplay tests passed');
