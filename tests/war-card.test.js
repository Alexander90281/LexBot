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
    logo: 'https://example.com/' + name + '.png',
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
    reportCrash: err => { throw err; },
};
clans.setup(app);
wars.setup(app);
function command(fn, arg, room = 'hispano', token = '.') {
    fn.call({
        arg, room, token, byIdent: { id: 'mod', name: 'mod' },
        can: () => true,
        send: (message, target) => sent.push({ room: target, message }),
        reply: message => { throw new Error(message); },
        errorReply: message => { throw new Error(message); },
        replyAccessDenied: () => { throw new Error('access denied'); },
    }, app);
}
function cards() {
    return sent.filter(entry => entry.message.startsWith('/adduhtml lexbot,'));
}
const stadiumUrl = 'https://i.postimg.cc/SRQ75GNX/images.png';
function notice(message) {
    assert.ok(message.startsWith('/adduhtml lexbotnotice,<table width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3ead2" '));
    assert.ok(message.includes('style="border-collapse:collapse;background:#f3ead2 url(' + stadiumUrl + ') center/cover;">'));
    assert.ok(message.includes('padding:2px 8px;border-left:3px solid #2b6777;background-color:#fcf8ea99;' +
        'font-family:Verdana,sans-serif;font-size:10.5px;line-height:1.2;font-weight:normal;color:#132a33;'));
    assert.ok(!/<\/?(?:b|strong)\b|(?:^|[; "])border:|\/raw|rgba\(|display\s*:\s*(?:flex|grid)|(?:^|[; "])gap\s*:|object-fit|opacity|[\r\n]/i.test(message));
}
let coloredName = clans.nameColor('mod', true);
notice('/adduhtml lexbotnotice,' + render.notice('<strong>' + coloredName + '</strong>\r\njoined'));
assert.ok(render.notice(coloredName).includes(coloredName.replace(/<\/?b>/g, '')));
assert.ok(clans.nameColor('mod', true).startsWith('<b>'));
function stadium(html) {
    assert.ok(html.includes('bgcolor="#f3ead2"'));
    assert.ok(html.includes('background-image:url(' + stadiumUrl + ');background-size:cover;background-position:center;'));
    assert.ok(html.includes('background-color:#fcf8ea99;') && html.includes('border:1px solid #2b6777;'));
    assert.ok(!/bg-spl|linear-gradient|Personalizada|opacity|display\s*:\s*(?:flex|grid|inline-table)|(?:^|[; "])gap\s*:|rgba\s*\(|object-fit|[\r\n]/i.test(html));
}
function safe(html) {
    stadium(html);
    assert.ok(html.includes('max-width:520px') && html.includes('border-collapse:collapse'));
    assert.ok(!/#d9e8f5|#f0f5f8|overflow\s*:\s*hidden/i.test(html));
    assert.ok((html.match(/<hr style="border:0;border-top:1px solid #4d7782;/g) || []).length >= 3);
    assert.ok(html.includes('<b style="color:#a92a22;">&#9679; Perdió</b> &nbsp;&middot;&nbsp; <b style="color:#126b3a;">&#9679; Ganó</b>'));
    assert.ok(html.includes("font-family:'Trebuchet MS',sans-serif;") && html.includes('font-family:Verdana,sans-serif;'));
    assert.ok(html.includes('Publica el link de tu batalla en el chat') && html.includes('(Haz clic en tu rival para retarlo)'));
    assert.ok(html.includes('width="44%" align="right" style="vertical-align:middle;"'));
    assert.ok(html.includes('width="12%" align="center" style="vertical-align:middle;"'));
    assert.ok(html.includes('width="44%" align="left" style="vertical-align:middle;"'));
    assert.ok(html.includes('padding:10px 14px;background-color:#fcf8ea99;'));
    let finished = html.includes('height:8px;line-height:8px;font-size:1px;');
    assert.strictEqual(html.split('background-image:url(' + stadiumUrl + ')').length - 1, finished ? 2 : 1);
    if (finished) {
        assert.ok(html.indexOf('background-image:url(' + stadiumUrl + ')') <
            html.indexOf('<tr><td style="height:8px;line-height:8px;font-size:1px;">&nbsp;</td></tr>'));
        assert.ok(html.lastIndexOf('background-image:url(' + stadiumUrl + ')') >
            html.indexOf('<tr><td style="height:8px;line-height:8px;font-size:1px;">&nbsp;</td></tr>'));
        assert.strictEqual((html.match(/background-color:#fcf8ea99;/g) || []).length, 2);
    }
}
function headerScores(html, a, b) {
    assert.ok(html.includes('<b style="color:#132a33;font-size:14px;">[' + a + ']</b>'));
    assert.ok(html.includes('<b style="color:#132a33;font-size:14px;">[' + b + ']</b>'));
}
function announcement(html, groupchat) {
    stadium(html);
    let title = html.indexOf('¡Ha iniciado una Guerra de Clanes!');
    let matchup = html.indexOf('<td width="46%" align="right" valign="middle" style="vertical-align:middle;">');
    let center = html.indexOf('<td width="8%" align="center" valign="middle" style="vertical-align:middle;">');
    let right = html.indexOf('<td width="46%" align="left" valign="middle" style="vertical-align:middle;">');
    let details = html.indexOf('<ul style="margin:6px 0 8px 22px;padding:0;text-align:left;font-family:Verdana,sans-serif;font-size:12.5px;line-height:1.5;color:#132a33;">');
    let action = html.indexOf(groupchat ? 'Para participar:' : '>Join</button>');
    assert.ok(title !== -1 && !html.includes('Personalizada'));
    assert.ok(title < matchup && matchup < details && details < action);
    assert.ok(matchup < center && center < right && right < details);
    assert.ok(html.includes('style="border-collapse:collapse;table-layout:fixed;"'));
    assert.ok(html.includes("font-family:'Trebuchet MS',sans-serif;font-size:16px;font-weight:bold;color:#132a33;"));
    assert.ok((html.match(/<hr style="border:0;border-top:1px solid #4d7782;margin:6px 10px;" \/>/g) || []).length === 3);
    assert.ok(html.includes('<li><b style="color:#0b4f6c;">Host:</b> <font color='));
    assert.ok(html.includes('</font></li><li><b style="color:#0b4f6c;">Formato:</b> [Gen 9] OU</li>' +
        '<li><b style="color:#0b4f6c;">Modo:</b> Total</li><li><b style="color:#0b4f6c;">Jugadores:</b> 3 vs 3</li>'));
    assert.ok(html.includes('https://example.com/alfa.png'));
    assert.ok(html.includes('https://example.com/beta.png'));
    let alfa = html.indexOf('font-size:15px;font-weight:bold;color:#0b4f6c;">alfa</b>');
    let versus = html.indexOf('font-size:14px;color:#132a33;">VS</b>');
    let beta = html.indexOf('font-size:15px;font-weight:bold;color:#0b4f6c;">beta</b>');
    assert.ok(matchup < alfa && alfa < html.indexOf('alfa.png') && html.indexOf('alfa.png') < center);
    assert.ok(center < versus && versus < right);
    assert.ok(right < html.indexOf('beta.png') && html.indexOf('beta.png') < beta && beta < details);
    assert.strictEqual((html.match(/width:56px;height:56px;border-radius:50%;border:2px solid #0b4f6c;background:#fdfaf0 url\(/g) || []).length, 2);
    if (groupchat) {
        assert.ok(!html.includes('<button') && html.includes('Para participar: <b>.war join</b>'));
    } else {
        assert.strictEqual((html.match(/<button\b/g) || []).length, 1);
        assert.ok(html.includes('<button name="send" value="/msgroom hispano, /botmsg lexbot, .war join, hispano" ' +
            'style="font-size:13px;font-weight:bold;padding:4px 16px;">Join</button>'));
        assert.ok(!html.includes('value=".war join"'));
    }
}

command(commands.war, 'new, total, gen9ou, 3, alfa, beta, room');
assert.strictEqual(cards().length, 1);
announcement(cards()[0].message);
assert.strictEqual(wars.getTourData('hispano').host, 'mod');
assert.strictEqual(JSON.parse(fs.readFileSync('config/wars.json')).hispano.host, 'mod');
wars.wars.hispano.host = 'originalhost';
let configuredCard = render.announcement('mod', '[Gen 9] OU', 3, 'alfa', 'beta', null, undefined, false,
    { botRoom: 'Hispano', botNick: ' LexBot', warRoom: 'Groupchat-Hispano-Test', token: '!' });
assert.ok(configuredCard.includes('value="/msgroom hispano, /botmsg lexbot, !war join, groupchat-hispano-test"'));
assert.ok(!configuredCard.includes('border-radius:50%'));
configuredCard = render.announcement('mod', '[Gen 9] OU', 3, 'alfa', 'beta', null, null, false,
    { botRoom: 'his"pano', botNick: 'Lex"bot', warRoom: 'his<pano', token: '&' });
assert.ok(configuredCard.includes('value="/msgroom hispano, /botmsg lexbot, &amp;war join, hispano"'));
assert.ok(!render.announcement('mod', '', 3, 'a', 'b', null, null).includes('name="send"'));
let coloredHost = render.announcement('<mod>', '[Gen 9] OU', 3, 'alfa', 'beta', null, null, false,
    { hostHtml: clans.nameColor('<mod>') });
assert.ok(coloredHost.includes('<li><b style="color:#0b4f6c;">Host:</b> <font color=#') && coloredHost.includes('&lt;mod&gt;</font></li>'));
assert.ok(!coloredHost.includes('<mod>') && !/[\r\n]/.test(coloredHost));
let plainHost = render.announcement('<mod>', '[Gen 9] OU', 3, 'alfa', 'beta', null, null, false);
assert.ok(plainHost.includes('<li><b style="color:#0b4f6c;">Host:</b> &lt;mod&gt;</li>'));
assert.doesNotThrow(() => clans.nameColor(null));
sent = [];
command(commands.war, 'round');
announcement(cards()[0].message);
assert.ok(cards()[0].message.includes('originalhost</font>'));
wars.wars.hispano.teamAMembers.secret = 1;
sent = [];
command(commands.war, '');
announcement(cards()[0].message);
assert.ok(!cards()[0].message.includes('secret'));
wars.endTeamTour('hispano');
sent = [];
command(commands.war, 'new, total, gen9ou, 3, alfa, beta, room', 'other-room', '!');
assert.ok(cards()[0].message.includes('value="/msgroom hispano, /botmsg lexbot, !war join, other-room"'));
wars.endTeamTour('other-room');

sent = [];
command(commands.war, 'new, total, gen9ou, 3, alfa, beta, groupchat');
assert.strictEqual(cards().length, 2);
assert.ok(cards().find(item => item.room === 'hispano').message.includes('href="/groupchat-hispano-alfavsbeta"'));
safe(cards().find(item => item.room === 'hispano').message);
announcement(cards().find(item => item.room === 'groupchat-hispano-alfavsbeta').message, true);
sent = [];
command(commands.war, 'round', 'groupchat-hispano-alfavsbeta');
announcement(cards()[0].message, true);
wars.wars.groupchathispanoalfavsbeta.roomType = 'room';
sent = [];
command(commands.war, 'round', 'groupchat-hispano-alfavsbeta');
announcement(cards()[0].message, true);
wars.endTeamTour('groupchat-hispano-alfavsbeta');

// Exercise the actual parser with the /botmsg prefix received from Showdown.
const CommandParser = require(path.join(root, 'src/command-parser.js')).CommandParser;
app.config.parser = { tokens: ['.'] };
app.config.language = { default: 'en', rooms: {} };
app.dam = { getDataBase: () => ({ data: {} }) };
app.log = message => { throw new Error(message); };
app.bot.rooms = {};
app.bot.pm = (user, message) => sent.push({ user, message });
const parser = new CommandParser(tmp, app);
parser.addCommands(commands);
clans.clans.alfa.members.mod = 1;
wars.newTeamTour('hispano', 'total', '[Gen 9] OU', 1, 'alfa', 'beta', 'room');
sent = [];
parser.parse('/botmsg .war join, hispano', null, ' mod');
assert.ok(wars.getTourData('hispano').teamAMembers.mod);
assert.strictEqual(sent.length, 1);
assert.strictEqual(sent[0].room, 'hispano');
notice(sent[0].message);
assert.ok(sent[0].message.includes('se ha unido') && sent[0].message.includes('<font color='));
clans.clans.beta.members.other = 1;
sent = [];
parser.parse('.war join, hispano', null, ' other');
assert.strictEqual(wars.getTourData('hispano').tourRound, 1);
assert.strictEqual(sent.length, 2);
assert.ok(sent.every(item => item.room === 'hispano'));
notice(sent[0].message);
assert.ok(sent[0].message.includes('Inicia la guerra!') && sent[1].message.startsWith('/adduhtml lexbot,'));
sent = [];
command(commands.war, 'round');
safe(cards()[0].message);
assert.ok(cards()[0].message.includes('<span class="username">mod</span>'));
wars.endTeamTour('hispano');
wars.newTeamTour('groupchat-hispano-test', 'total', '[Gen 9] OU', 1, 'alfa', 'beta', 'groupchat');
sent = [];
parser.parse('/botmsg .war join, groupchat-hispano-test', null, ' mod');
assert.ok(wars.getTourData('groupchat-hispano-test').teamAMembers.mod);
assert.strictEqual(sent.length, 1);
assert.strictEqual(sent[0].room, 'groupchat-hispano-test');
notice(sent[0].message);
sent = [];
parser.parse('/botmsg .war join, groupchat-hispano-test', null, ' mod');
assert.ok(sent[0].user === 'mod' && sent[0].message.includes('inscrito'));
sent = [];
parser.parse('/botmsg .war join, missing-room', null, ' mod');
assert.ok(sent[0].user === 'mod' && sent[0].message.includes('sala indicada'));
sent = [];
parser.parse('.war join', null, ' mod');
assert.ok(sent[0].user === 'mod' && sent[0].message.includes('No había ninguna guerra'));
sent = [];
parser.parse('/botmsg .war join, groupchat-hispano-test', null, ' other');
assert.strictEqual(wars.getTourData('groupchat-hispano-test').tourRound, 1);
assert.strictEqual(sent.length, 2);
assert.ok(sent.every(item => item.room === 'groupchat-hispano-test'));
notice(sent[0].message);
assert.ok(sent[0].message.includes('Inicia la guerra!') && sent[1].message.startsWith('/adduhtml lexbot,'));
wars.endTeamTour('groupchat-hispano-test');

// Lineup joins and submissions use the real PM /botmsg parser without exposing a partial team.
for (let name of ['captaina', 'secretone', 'secrettwo']) clans.clans.alfa.members[name] = 1;
for (let name of ['captainb', 'rivalone', 'rivaltwo']) clans.clans.beta.members[name] = 1;
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room', 'captaina', 'captainb');
wars.wars.hispano.tierOrder = ['[Gen 9] OU', '[Gen 9] UU'];
sent = [];
command(commands.war, 'round');
let waitingCard = cards()[0].message;
stadium(waitingCard);
assert.ok(waitingCard.includes('<li><b style="color:#0b4f6c;">Modo:</b> Clásica</li>'));
assert.ok(waitingCard.includes('<li><b style="color:#0b4f6c;">Capitanes:</b> captaina y captainb</li>'));
assert.ok(waitingCard.includes('width:56px;height:56px;border-radius:50%'));
assert.ok(waitingCard.includes('/msgroom hispano, /botmsg lexbot, .war join, hispano'));
let groupCard = render.announcement('host', 'Multi-Tier', 2, 'alfa', 'beta', null, null, true,
    { type: 'lineups', authA: 'captaina', authB: 'captainb' });
stadium(groupCard);
assert.ok(groupCard.includes('.clansplay') && groupCard.includes('Mi clan') && !groupCard.includes('<button'));
sent = [];
parser.parse('/botmsg .war join, hispano', null, ' outsider');
assert.strictEqual(sent.length, 1);
assert.ok(sent[0].user === 'outsider' && sent[0].message.includes('capitanes designados'));
sent = [];
parser.parse('/botmsg .war join, hispano', null, ' captaina');
let page = sent.find(item => item.message.startsWith('/sendhtmlpage ')).message;
require('./html-page-assertions.js')(page, 'clansplay');
assert.ok(page.includes('Ingresa los nombres de los usuarios en el orden establecido de las tiers.'));
assert.ok(page.includes('Jugador 1 ([Gen 9] OU)') && page.includes('Jugador 2 ([Gen 9] UU)'));
assert.ok(page.includes('data-submitsend="/msgroom hispano, /botmsg lexbot, .war reg, hispano, {p1}, {p2}"'));
assert.strictEqual((page.match(/name="p[12]"/g) || []).length, 2);
sent = [];
parser.parse('/botmsg .war reg, hispano, "secretone",  secrettwo ', null, ' captaina');
assert.strictEqual(wars.getTourData('hispano').tourRound, 0);
assert.deepStrictEqual(wars.wars.hispano.lineupAOrder, ['secretone', 'secrettwo']);
assert.deepStrictEqual(JSON.parse(fs.readFileSync('config/wars.json')).hispano.lineupAOrder, ['secretone', 'secrettwo']);
assert.ok(sent.some(item => item.user === 'captaina' && item.message.includes('en secreto')));
assert.ok(!sent.some(item => item.message.startsWith('/addhtmlbox') || item.message.startsWith('/adduhtml') || item.message.startsWith('/modnote')));
assert.ok(sent.find(item => item.message.startsWith('/sendhtmlpage ')).message.includes('Registrada (oculta)'));
sent = [];
parser.parse('/botmsg .war reg, hispano, secretone, secretone', null, ' captaina');
assert.ok(sent.some(item => item.user === 'captaina' && item.message.includes('2 veces')));
assert.deepStrictEqual(wars.wars.hispano.lineupAOrder, ['secretone', 'secrettwo']);
sent = [];
parser.parse('/botmsg .war join, hispano', null, ' captainb');
page = sent.find(item => item.message.startsWith('/sendhtmlpage ')).message;
assert.ok(!page.includes('secretone') && !page.includes('secrettwo'));
sent = [];
command(commands.war, 'round');
assert.ok(!cards()[0].message.includes('secretone') && !cards()[0].message.includes('secrettwo'));
sent = [];
parser.parse('/botmsg .war reg, hispano, rivalone, rivaltwo', null, ' captainb');
assert.strictEqual(wars.getTourData('hispano').tourRound, 1);
assert.strictEqual(cards().length, 1);
let battle = cards()[0].message;
safe(battle);
assert.ok(battle.indexOf('secretone') < battle.indexOf('rivalone') && battle.indexOf('rivalone') < battle.indexOf('secrettwo'));
assert.ok(battle.includes('[Gen 9] OU') && battle.includes('[Gen 9] UU'));
assert.strictEqual((battle.match(/color:#132a33;"\s*><span class="username">/g) || []).length, 4);
assert.strictEqual((battle.match(/width:32px;height:32px;border-radius:50%;border:2px solid #0b4f6c/g) || []).length, 2);
assert.ok(sent.some(item => item.user === 'captainb' && item.message.includes('comenzado')));
sent = [];
command(commands.war, 'round');
assert.strictEqual(cards()[0].message.split(',').slice(1).join(','), wars.viewTourStatus('hispano'));
safe(cards()[0].message);
wars.endTeamTour('hispano');

// Numeric user IDs must retain their submitted order despite object key ordering.
for (let name of ['9', '2']) clans.clans.alfa.members[name] = 1;
for (let name of ['8', '1']) clans.clans.beta.members[name] = 1;
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room', 'captaina', 'captainb');
assert.strictEqual(wars.regParticipants('hispano', 'captaina', 'reg,9,2'), null);
assert.strictEqual(wars.regParticipants('hispano', 'captainb', 'reg,8,1'), null);
assert.ok(wars.startTeamTour('hispano'));
let ordered = wars.viewTourStatus('hispano');
assert.ok(ordered.indexOf('>9</span>') < ordered.indexOf('>8</span>'));
assert.ok(ordered.indexOf('>8</span>') < ordered.indexOf('>2</span>'));
assert.ok(ordered.indexOf('>2</span>') < ordered.indexOf('>1</span>'));
wars.endTeamTour('hispano');

// A room name that is also a player's name must not be consumed by an in-room command.
clans.clans.alfa.members.hispano = 1;
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room', 'captaina', 'captainb');
sent = [];
parser.parse('.war reg, hispano, secretone', 'hispano', ' captaina');
assert.deepStrictEqual(wars.wars.hispano.lineupAOrder, ['hispano', 'secretone']);
assert.ok(!sent.some(item => item.room === 'hispano'));
wars.endTeamTour('hispano');
delete clans.clans.alfa.members.mod;
delete clans.clans.beta.members.other;

// No public modnotes on creation or cancellation; every war box uses the stadium background
for (let [handler, teams] of [[commands.war, 'alfa, beta'], [customCommands.cwars, 'one, two']]) {
    for (let mode of handler === commands.war ? ['standard', 'total', 'lineups'] : ['standard', 'total']) {
        for (let location of ['room', 'groupchat']) {
            let target = location === 'room' ? 'hispano' : 'groupchat-hispano-' + teams.replace(', ', 'vs');
            sent = [];
            command(handler, 'new, ' + mode + ', !gen9ou, 3, ' + teams + ', ' + location);
            assert.strictEqual(wars.getTourData(target).format, '[Gen 9] OU');
            command(handler, 'end', target);
            assert.ok(!sent.some(item => item.message.startsWith('/modnote')));
            cards().forEach(item => stadium(item.message));
        }
    }
}
sent = [];
command(commands.war, 'new, total, gen9ou, 3, alfa, beta, room');
command(commands.war, 'size, 4');
clans.clans.alfa.members.mod = 1;
command(commands.war, 'join');
command(commands.war, 'leave');
notice(sent[sent.length - 2].message);
notice(sent[sent.length - 1].message);
assert.ok(sent[sent.length - 1].message.includes('ha salido de la guerra'));
delete clans.clans.alfa.members.mod;
for (let i = 0; i < 2; i++) {
    wars.wars.hispano.teamAMembers['a' + i] = 1;
    wars.wars.hispano.teamBMembers['b' + i] = 1;
}
wars.wars.hispano.teamAMembers.a2 = 1;
wars.wars.hispano.teamBMembers.b2 = 1;
sent = [];
command(commands.war, 'size, 3');
notice(sent[0].message);
assert.ok(sent[1].message.startsWith('/adduhtml lexbot,'));
sent.filter(item => item.message.startsWith('/addhtmlbox')).forEach(item => stadium(item.message));
wars.endTeamTour('hispano');
sent = [];
command(commands.war, 'search');
assert.strictEqual(sent.length, 1);
assert.ok(sent[0].message.startsWith('/addhtmlbox '));
stadium(sent[0].message);

// A missing clan profile must not prevent the announcement
let getProfile = clans.getProfile;
let calls = 0;
for (let missing of [null, undefined]) {
    // The first two calls are the existence check
    calls = 0;
    clans.getProfile = id => ++calls > 2 ? missing : getProfile(id);
    sent = [];
    command(commands.war, 'new, total, gen9ou, 3, alfa, beta, room');
    assert.strictEqual(cards().length, 1);
    assert.ok(!cards()[0].message.includes('border-radius:50%'));
    assert.ok(!wars.viewTourStatus('hispano').includes('border-radius:50%'));
    wars.endTeamTour('hispano');
}
clans.getProfile = getProfile;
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
headerScores(html, 1, 0);
assert.ok(html.includes('width="35%" align="right"') && html.includes('width="8%" align="center"') &&
    html.includes('width="35%" align="left"') && html.includes('width="22%" align="left"'));
assert.ok(/color:#132a33;[^>]*><span class="username">e</.test(html));
assert.ok(html.includes('&lt;a&gt;') && html.includes('b&amp;') && html.includes('[Gen 9] &lt;OU&gt;'));
assert.ok(!html.includes('<a>\n') && html.includes('Tier sin asignar'));
assert.ok(html.includes('href="/battle-gen9uu-123"') && html.includes('ha pasado a la siguiente ronda'));
assert.ok(/color:#126b3a;[^>]*><span class="username">&lt;a&gt;/.test(html));
assert.ok(/color:#a92a22;[^>]*><span class="username">b&amp;/.test(html));
war.matchups.second.battleLink = 'bad" onclick="x';
assert.ok(!wars.viewTourStatus('hispano').includes('onclick'));
war.matchups.second.result = 3;
war.matchups.third.result = 3;
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
html = cards()[0].message;
safe(html);
assert.ok(html.includes('¡FELICIDADES, CAMPEONES!'));
assert.ok(html.includes('<b style="color:#126b3a;">beta</b> ha ganado la Guerra Multi-Tier <span style="white-space:nowrap;">vs <b style="color:#a92a22;">alfa</b></span>'));
assert.ok(html.includes('font-size:17px;font-weight:bold;color:#a92a22;">alfa'));
assert.ok(html.includes('font-size:17px;font-weight:bold;color:#126b3a;">beta'));
assert.ok(html.includes('font-size:26px;line-height:1.1;color:#a92a22;">1</b>'));
assert.ok(html.includes('font-size:26px;line-height:1.1;color:#126b3a;">2</b>'));
assert.ok(html.includes('width:34px;height:34px;border-radius:50%;border:2px solid #a92a22;background:#fdfaf0 url(https://example.com/alfa.png)'));
assert.ok(html.includes('width:34px;height:34px;border-radius:50%;border:2px solid #126b3a;background:#fdfaf0 url(https://example.com/beta.png)'));
let log = JSON.parse(fs.readFileSync('config/warlog.json'));
assert.ok(html.includes('>alfa</div><b style="font-size:15px;color:#a92a22;white-space:nowrap;">' + log.alfa.warData[0].addPoints + '</b>'));
assert.ok(html.includes('>beta</div><b style="font-size:15px;color:#126b3a;white-space:nowrap;">+' + log.beta.warData[0].addPoints + '</b>'));
assert.ok(html.includes('>PRESTIGIO</div>') && html.includes('width="50%" style="border-right:1px solid #8ea8ad;text-align:center;"'));
assert.ok(!html.includes('+-') && !html.includes('--'));
assert.deepStrictEqual(JSON.parse(fs.readFileSync('config/wars.json')), {});

// A custom war must not alter clan prestige or emit a second message.
let rating = clans.clans.alfa.rating;
wars.newCustomTour('hispano', 'standard', '[Gen 9] OU', 1, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 2 } };
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
safe(cards()[0].message);
assert.ok(cards()[0].message.includes('<b style="color:#126b3a;">alfa</b> ha ganado la Guerra'));
assert.ok(!cards()[0].message.includes('PRESTIGIO'));
assert.strictEqual(clans.clans.alfa.rating, rating);

html = render.announcement('<host>\n', '<format>', 3, '<A>', 'B &', 'javascript:alert(1)', 'https://example.com/x.png?a=1&b=2');
assert.ok(html.includes('<li><b style="color:#0b4f6c;">Host:</b> &lt;host&gt;</li>') &&
    html.includes('<li><b style="color:#0b4f6c;">Formato:</b> &lt;format&gt;</li>'));
assert.ok(html.includes('&lt;A&gt;') && html.includes('B &amp;'));
assert.ok(!html.includes('javascript:') && !/[\r\n]/.test(html));
assert.strictEqual((html.match(/border-radius:50%/g) || []).length, 1);
assert.ok(html.includes('x.png?a=1&amp;b=2'));
html = render.announcement('host', 'OU', 1, 'a', 'b', 'https://example.com/x(1).png?a=1,b=2', null);
assert.ok(html.includes('url(https://example.com/x%281%29.png?a=1&#44;b=2)'));
assert.ok(!render.announcement('host', 'OU', 1, 'a', 'b', 'https://example.com/x.png");color:red', null).includes('border-radius:50%'));

// Ordered tiers, duplicates included, fill the announcement and unassigned slots.
let tiers = ['Gen7ou', 'Gen7ou', '<Gen9>'];
html = render.announcement('host', 'Multi-Tier', 3, 'alfa', 'beta', null, null, false, { type: 'lineups', tiers });
assert.ok(html.includes('<li><b style="color:#0b4f6c;">Tiers:</b> '));
assert.deepStrictEqual(html.match(/>Gen7ou<\/span>|>&lt;Gen9&gt;<\/span>/g), ['>Gen7ou</span>', '>Gen7ou</span>', '>&lt;Gen9&gt;</span>']);
assert.strictEqual((html.match(/border-radius:8px;background-color:#e6f3f5cc;border:1px solid #4d7782;color:#0b4f6c/g) || []).length, 3);
assert.ok(!render.announcement('host', 'OU', 3, 'alfa', 'beta', null, null, false, { type: 'total', tiers })
    .includes('Tiers:'));
html = render({ teamA: 'alfa', teamB: 'beta', type: 'lineups', format: 'Multi-Tier', tourRound: 1, tiers,
    matchups: { x: { from: 'x', to: 'y' }, z: { from: 'z', to: 'w' }, q: { from: 'q', to: 'r' } } });
assert.deepStrictEqual(html.match(/Gen7ou|&lt;Gen9&gt;|Tier sin asignar/g), ['Gen7ou', 'Gen7ou', '&lt;Gen9&gt;']);
assert.strictEqual((html.match(/border-radius:8px;background-color:#e6f3f5cc/g) || []).length, 3);

// Each DQ persists and refreshes the status before any final card.
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 0 }, c: { from: 'c', to: 'd', result: 0 } };
sent = [];
command(commands.war, 'dq, a');
notice(sent[0].message);
assert.ok(sent[0].message.includes('fue descalificado por') && sent[1].message.startsWith('/adduhtml lexbot,'));
assert.strictEqual(JSON.parse(fs.readFileSync('config/wars.json')).hispano.matchups.a.result, 3);
assert.strictEqual(cards().length, 1);
headerScores(cards()[0].message, 0, 1);
assert.ok(/color:#a92a22;[^>]*><span class="username">a</.test(cards()[0].message));
assert.ok(/color:#126b3a;[^>]*><span class="username">b</.test(cards()[0].message));
assert.ok(/color:#132a33;[^>]*><span class="username">c</.test(cards()[0].message));
assert.ok(/color:#132a33;[^>]*><span class="username">d</.test(cards()[0].message));
assert.ok(!sent.some(item => /\/changeuhtml|\/modnote/.test(item.message)));
wars.endTeamTour('hispano');

// Manual wins retain the final result flow when the last matchup is disqualified.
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
notice(sent[0].message);
assert.strictEqual(cards().length, 1);
headerScores(cards()[0].message, 2, 0);
sent = [];
command(commands.war, 'dq, e');
notice(sent[0].message);
assert.ok(sent[1].message.startsWith('/adduhtml lexbot,') && sent[2].message.startsWith('/adduhtml lexbot,'));
assert.strictEqual(cards().length, 2);
headerScores(cards()[0].message, 2, 1);
assert.ok(/color:#a92a22;[^>]*><span class="username">e</.test(cards()[0].message));
assert.ok(/color:#126b3a;[^>]*><span class="username">f</.test(cards()[0].message));
assert.ok(cards()[1].message.includes('<b style="color:#126b3a;">alfa</b> ha ganado la Guerra'));
assert.ok(cards()[1].message.includes('[Gen 9] UU') && cards()[1].message.includes('PRESTIGIO'));
cards().forEach(card => safe(card.message));

// Leaving a live war broadcasts a separate notice and refreshes the battle card.
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.teamAMembers.a = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 0 }, c: { from: 'c', to: 'd', result: 0 } };
sent = [];
assert.strictEqual(wars.leaveTeamTour('hispano', 'a'), 'Has salido de la guerra.');
notice(sent[0].message);
assert.ok(sent[0].message.includes('autodescalificado') && sent[1].message.startsWith('/adduhtml lexbot,'));
headerScores(sent[1].message, 0, 1);
wars.endTeamTour('hispano');

// Stored names and format fields are untrusted, including in the result section.
html = render({
    teamA: '<A>\r\n', teamB: 'B & "', type: 'total', format: '<tier>\n',
    tourRound: 1, matchups: { x: { from: '<user>', to: 'opponent', result: 2 } }, byes: {},
}, { A: 1, B: 0, points: { A: 10, B: -3 } });
safe(html);
assert.ok(html.includes('&lt;A&gt;') && html.includes('B &amp; &quot;'));
assert.ok(html.includes('&lt;tier&gt;') && html.includes('&lt;user&gt;'));
assert.ok(html.includes('<b style="color:#126b3a;">&lt;A&gt;</b> ha ganado la Guerra') &&
    html.includes('>&lt;A&gt;</div><b style="font-size:15px;color:#126b3a;white-space:nowrap;">+10</b>'));

let tieWar = { teamA: 'alfa', teamB: 'beta', type: 'standard', format: 'OU', tourRound: 1,
    matchups: { x: { from: 'a', to: 'b', result: 0 } } };
html = render(tieWar, { A: 1, B: 1, points: { A: 0, B: -3 } }, null, null, false,
    { A: 'https://example.com/a.png', B: 'https://example.com/b.png' });
safe(html);
assert.ok(html.includes('font-size:17px;font-weight:bold;color:#132a33;">alfa'));
assert.ok(html.includes('font-size:17px;font-weight:bold;color:#132a33;">beta'));
assert.strictEqual((html.match(/font-size:26px;line-height:1.1;color:#132a33;">1<\/b>/g) || []).length, 2);
assert.strictEqual((html.match(/width:34px;height:34px;border-radius:50%;border:2px solid #0b4f6c/g) || []).length, 2);
assert.ok(html.includes('<b>La guerra ha terminado en empate.</b>'));
assert.ok(html.includes('>alfa</div><b style="font-size:15px;color:#132a33;white-space:nowrap;">0</b>'));
assert.ok(html.includes('>beta</div><b style="font-size:15px;color:#a92a22;white-space:nowrap;">-3</b>'));
assert.ok(html.includes('width="45%" align="right"') && html.includes('width="10%" align="center"') &&
    html.includes('width="45%" align="left"'));
html = render(tieWar, { A: 2, B: 1, points: { A: '+77', B: '-97' } }, null, null, true);
assert.ok(!html.includes('background-image:') && !/[\r\n]/.test(html));
assert.ok(html.includes('>+77</b>') && html.includes('>-97</b>') && !html.includes('++') && !html.includes('--'));
html = render(tieWar, { A: 1, B: 2, points: { A: '-73', B: '+78' } });
assert.ok(html.includes('>alfa</div><b style="font-size:15px;color:#a92a22;white-space:nowrap;">-73</b>'));
assert.ok(html.includes('>beta</div><b style="font-size:15px;color:#126b3a;white-space:nowrap;">+78</b>'));

// Total-war completion retains its single format in the final message.
wars.newTeamTour('hispano', 'total', '[Gen 9] OU', 3, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
war.tourRound = 1;
war.matchups = { a: { from: 'a', to: 'b', result: 2 } };
sent = [];
wars.autoEnd('hispano');
assert.strictEqual(cards().length, 1);
assert.ok(cards()[0].message.includes('Total · [Gen 9] OU'));
assert.ok(cards()[0].message.includes('<b style="color:#126b3a;">alfa</b> ha ganado la Guerra') &&
    cards()[0].message.includes('PRESTIGIO'));
safe(cards()[0].message);
console.log('war card tests passed');
