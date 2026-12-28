'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const root = path.resolve(__dirname, '..');
global.Tools = name => require(path.join(root, 'src/tools', name + '.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'war-card-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
process.chdir(tmp);
fs.mkdirSync('config');
const makeClan = name => ({
    name, compname: name, members: {}, leaders: {}, oficials: {}, rating: 1000, wins: 0, losses: 0, draws: 0,
});
fs.writeFileSync('config/clans.json', JSON.stringify({ alfa: makeClan('alfa'), beta: makeClan('beta') }));

const clans = require(path.join(root, 'src/bot-modules/clans/clan/clan.js'));
const wars = require(path.join(root, 'src/bot-modules/clans/wars/war.js'));
const commands = require(path.join(root, 'src/bot-modules/clans/wars/commands.js'));
const customCommands = require(path.join(root, 'src/bot-modules/clans/wars/customwar.js'));
const discord = require(path.join(root, 'src/bot-modules/discord/main.js'));
const render = require(path.join(root, 'src/bot-modules/clans/wars/war-card.js'));
discord.messageRoom = () => {};
let sent = [];
const app = {
    config: { modules: { discord: { mainroom: 'hispano' } } },
    bot: {
        formats: { gen9ou: { name: '[Gen 9] OU' } },
        getBotNick: () => ' Lexbot',
        sendTo: (room, message) => sent.push({ room, message }),
    },
    userdata: { getLastSeen: id => ({ name: id }) },
    logCommandAction: () => {},
};
clans.setup(app);
wars.setup(app);
function command(fn, arg, room = 'hispano') {
    fn.call({
        arg, room, token: '.', byIdent: { id: 'mod', name: 'mod' },
        can: () => true,
        send: (message, target) => sent.push({ room: target, message }),
        reply: message => { throw new Error(message); },
        errorReply: message => { throw new Error(message); },
        replyAccessDenied: () => { throw new Error('access denied'); },
    }, app);
}
function cards() {
    return sent.filter(entry => entry.message.startsWith('/adduhtml '));
}
function safe(html) {
    assert.ok(html.includes('<table ') && html.includes('bgcolor='));
    assert.ok(html.includes('max-width:480px') && html.includes('border-collapse:collapse'));
    assert.ok(!/<hr\b|display\s*:\s*flex|(?:^|[; "])gap\s*:|rgba\s*\(|object-fit|overflow\s*:\s*hidden|[\r\n]/i.test(html));
    assert.strictEqual((html.match(/<table\b/g) || []).length, 1);
}

command(commands.war, 'new, total, gen9ou, 3, alfa, beta, room');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('Total · [Gen 9] OU'));
safe(cards()[0].message);
sent = [];
command(commands.war, 'round');
assert.strictEqual(cards()[0].message.split(',').slice(1).join(','), wars.viewTourStatus('hispano'));
safe(cards()[0].message);
wars.endTeamTour('hispano');

sent = [];
command(commands.war, 'new, total, gen9ou, 3, alfa, beta, groupchat');
assert.strictEqual(cards().length, 2);
assert.ok(cards().find(item => item.room === 'hispano').message.includes('href="/groupchat-hispano-alfavsbeta"'));
cards().forEach(item => safe(item.message));
wars.endTeamTour('groupchat-hispano-alfavsbeta');
sent = [];
command(customCommands.cwars, 'new, total, gen9ou, 3, one, two, room');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('.cwar join, equipo'));
safe(cards()[0].message);
wars.endTeamTour('hispano');

wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 3, 'alfa', 'beta', 'room');
let war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = {
    first: { from: '<a>\n', to: 'b&', tier: '[Gen 9] <OU>', result: 2 },
    second: { from: 'c', to: 'd', tier: '[Gen 9] UU', result: 1, battleLink: 'battle-gen9uu-123' },
    third: { from: 'e', to: 'f', result: 0 },
};
war.byes = { other: 1 };
let html = wars.viewTourStatus('hispano');
safe(html);
assert.ok(html.includes('alfa [1] vs [0] beta'));
assert.ok(html.includes('&lt;a&gt;') && html.includes('b&amp;') && html.includes('[Gen 9] &lt;OU&gt;'));
assert.ok(!html.includes('<a>\n') && html.includes('Tier sin asignar'));
assert.ok(html.includes('href="/battle-gen9uu-123"') && html.includes('ha pasado a la siguiente ronda'));
assert.ok(/color:green;[^>]*><span class="username">&lt;a&gt;/.test(html));
assert.ok(/color:red;[^>]*><span class="username">b&amp;/.test(html));
war.matchups.second.battleLink = 'bad" onclick="x';
assert.ok(!wars.viewTourStatus('hispano').includes('onclick'));
war.matchups.second.result = 3;
war.matchups.third.result = 3;
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
html = cards()[0].message;
safe(html);
assert.ok(html.includes('¡Felicidades beta, han ganado la Guerra Multi-Tier vs alfa!'));
assert.ok(html.includes('alfa 1</b> - <b style="color:green;">2 beta'));
let log = JSON.parse(fs.readFileSync('config/warlog.json'));
assert.ok(html.includes('Prestigio: beta +' + log.beta.warData[0].addPoints +
    ' | alfa ' + log.alfa.warData[0].addPoints));
assert.deepStrictEqual(JSON.parse(fs.readFileSync('config/wars.json')), {});

// A custom war must not alter clan prestige or emit a second result card.
let rating = clans.clans.alfa.rating;
wars.newCustomTour('hispano', 'standard', '[Gen 9] OU', 1, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 2 } };
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
safe(cards()[0].message);
assert.ok(cards()[0].message.includes('¡Felicidades alfa,'));
assert.ok(!cards()[0].message.includes('Prestigio:'));
assert.strictEqual(clans.clans.alfa.rating, rating);

// Manual wins broadcast only the final card on completion, not a second status card.
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 3, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = {
    a: { from: 'a', to: 'b', tier: '[Gen 9] OU', result: 2 },
    c: { from: 'c', to: 'd', tier: '[Gen 9] UU', result: 0 },
    e: { from: 'e', to: 'f', tier: '[Gen 9] Ubers', result: 0 },
};
sent = [];
command(commands.war, 'gw, c');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('alfa [2] vs [0] beta'));
sent = [];
command(commands.war, 'dq, e');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('¡Felicidades alfa,'));
assert.ok(cards()[0].message.includes('[Gen 9] UU') && cards()[0].message.includes('Prestigio:'));
safe(cards()[0].message);

// Stored names and format fields are untrusted, including in the result section.
html = render({
    teamA: '<A>\r\n', teamB: 'B & "', type: 'total', format: '<tier>\n',
    tourRound: 1, matchups: { x: { from: '<user>', to: 'opponent', result: 2 } }, byes: {},
}, { A: 1, B: 0, points: { A: 10, B: -3 } });
safe(html);
assert.ok(html.includes('&lt;A&gt;') && html.includes('B &amp; &quot;'));
assert.ok(html.includes('&lt;tier&gt;') && html.includes('&lt;user&gt;'));
assert.ok(html.includes('¡Felicidades &lt;A&gt;,') && html.includes('Prestigio: &lt;A&gt; +10'));

// Total-war completion retains its single format in the unified final card.
wars.newTeamTour('hispano', 'total', '[Gen 9] OU', 3, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 2 } };
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('Total · [Gen 9] OU'));
assert.ok(cards()[0].message.includes('¡Felicidades alfa,') && cards()[0].message.includes('Prestigio:'));
safe(cards()[0].message);
console.log('war card tests passed');
