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
        formats: { gen7ou: { name: '[Gen 7] OU' }, gen9ou: { name: '[Gen 9] OU' }, gen9uu: { name: '[Gen 9] UU' },
            gen9randombattle: { name: '[Gen 9] Random Battle' } },
        getBotNick: () => ' Lexbot',
        sendTo: (room, message) => sent.push({ room, message }),
    },
    userdata: { getLastSeen: id => ({ name: String(id).trim() }) },
    logCommandAction: () => {},
};
clans.setup(app);
wars.setup(app);
let permission = true;
let permissionChecks = [];
function run(user, arg, room = null, group = ' ') {
    let denied = false;
    command.call({
        arg, room, token: '.', byIdent: { id: user, name: user, group },
        can: function (perm, target) {
            permissionChecks.push({ perm, room: target, group: this.byIdent.group });
            return permission;
        },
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
        sendPM: (userId, message) => sent.push({ user: userId, message }),
        replyAccessDenied: () => { denied = true; },
        reply: message => { throw new Error(message); },
        errorReply: message => { throw new Error(message); },
    }, app);
    return denied;
}
function html() {
    return sent.filter(item => item.message.startsWith('/sendhtmlpage ')).slice(-1)[0].message;
}
function launch(mode = 'lineups', location = 'room', tier = '', captains = ', ') {
    run('mod', 'launch, alfa, beta, 3, ' + location + ', ' + mode + ', ' + tier + ', no, ' + captains);
}
const inputCount = () => (html().match(/name="t\d"/g) || []).length;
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
assert.ok(html().includes('Tier / Formato (Total)'));
assert.ok(html().includes('name="tier"'));
assert.ok(html().includes('Crear y enviar guerra'));
run('mod', 'launch, alfa, alfa, 3, room, total, gen7ou, no, , ');
assert.ok(html().includes('clanes distintos'));
run('mod', 'launch, alfa, beta, 8, room, total, gen7ou, no, , ');
assert.ok(html().includes('entre 3 y 7'));
launch('total', 'room', 'invalid');
assert.ok(html().includes('formato válido'));
launch('total', 'room', 'gen9randombattle');
assert.ok(html().includes('formatos aleatorios'));
run('mod', 'launch, alfa, beta, 3, room, lineups, , no, a1, ');
assert.ok(html().includes('ambos capitanes'));
run('mod', 'launch, alfa, beta, 3, room, lineups, , no, b1, a1');
assert.ok(html().includes('pertenezca a cada clan'));

permission = false;
sent = [];
launch('total', 'room', 'gen7ou');
assert.ok(html().includes('Acceso denegado'));
assert.ok(!wars.getTourData('hispano'));
assert.ok(!sent.some(item => item.message.startsWith('.war new')));
permission = true;
sent = [];
launch('total', 'room', 'gen7ou');
assert.ok(sent.some(item => item.room === 'hispano' && item.message === '.war new, total, gen7ou, 3, alfa, beta, room'));
let w = wars.getTourData('hispano');
assert.strictEqual(w.type, 'total');
assert.strictEqual(w.format, '[Gen 7] OU');
assert.strictEqual(w.tourRound, 0);
assert.ok(html().includes('Guerra creada: <code>.war new, total, gen7ou, 3, alfa, beta, room</code>'));
assert.ok(html().includes('Cancelar guerra'));
assert.ok(html().includes('warnew cancel, hispano'));
assert.ok(permissionChecks.some(check => check.perm === 'war' && check.room === 'hispano' && check.group === '%'));
launch('total', 'room', 'gen7ou');
assert.ok(html().includes('Ya hay una guerra'));
run('mod', 'tab, active');
assert.ok(html().includes('Mostrar en sala (.war)'));
sent = [];
run('mod', 'show, hispano');
assert.ok(sent.some(item => item.room === 'hispano' && item.message.includes('¡Ha iniciado una Guerra de Clanes!')));
run('mod', 'open, hispano');
for (let i = 1; i <= 3; i++) {
    wars.joinTeamTour('hispano', 'a' + i, 'alfa');
    wars.joinTeamTour('hispano', 'b' + i, 'beta');
}
wars.startTeamTour('hispano');
w = wars.getTourData('hispano');
run('mod', 'open, hispano');
assert.ok(html().includes('Reemplazar'));
assert.ok(html().includes('placeholder="Usuario a descalificar"') && html().includes('Descalificar'));
permission = false;
run('mod', 'replace, hispano, a1, a4');
assert.ok(html().includes('Acceso denegado'));
run('mod', 'cancel, hispano');
assert.ok(html().includes('Acceso denegado'));
assert.ok(wars.getTourData('hispano'));
permission = true;
run('mod', 'replace, hispano, a1, b4');
assert.ok(html().includes('mismo clan'));
run('mod', 'replace, hispano, a1, a4');
assert.ok(Object.values(w.matchups).some(match => match.from === 'a4'));
sent = [];
let seenLookup = app.userdata.getLastSeen;
let dqLookups = [];
app.userdata.getLastSeen = id => { dqLookups.push(id); return seenLookup(id); };
run('mod', 'dq, hispano, " a4 "');
app.userdata.getLastSeen = seenLookup;
assert.strictEqual(dqLookups[0].trim(), 'a4');
assert.ok(html().includes('Usuario descalificado.'));
assert.strictEqual(w.matchups[wars.findMatchup('hispano', 'a4')].result, 3);
assert.ok(sent.some(item => item.room === 'hispano' && item.message.startsWith('/adduhtml ') &&
    /color:#a92a22;[^>]*><span class="username">a4</.test(item.message)));
assert.ok(!sent.some(item => item.message.includes('.war dq, "')));
run('mod', 'dq, hispano, a4');
assert.ok(html().includes('No se pudo descalificar'));
sent = [];
run('voiced', 'cancel, hispano');
assert.ok(wars.getTourData('hispano'));
assert.ok(!sent.some(item => item.message === '.war end'));
run('mod', 'cancel, hispano');
assert.ok(sent.some(item => item.room === 'hispano' && item.message === '.war end'));
assert.strictEqual(wars.getTourData('hispano'), null);
assert.ok(html().includes('Guerra cancelada'));
sent = [];
run('mod', 'cancel, hispano');
assert.ok(!sent.some(item => item.message === '.war end'));

run('mod', 'tab, new');
sent = [];
launch('lineups', 'room', '', 'a1, b1');
assert.strictEqual(wars.getTourData('hispano'), null);
assert.ok(html().includes('Paso 2: Tiers de la guerra') && html().includes('Confirmar y crear guerra') &&
    html().includes('← Volver') && html().includes('Capitanes: a1'));
assert.strictEqual(inputCount(), 3);
assert.ok(html().includes('warnew tiers, {t1};{t2};{t3}"'));
run('mod', 'tiers, Gen7ou;;Gen9uu');
assert.ok(html().includes('Completa las 3 tiers') && html().includes('value="Gen7ou"'));
assert.strictEqual(wars.getTourData('hispano'), null);
run('mod', 'tab, new');
assert.ok(html().includes('Paso 1') && html().includes('value="a1"'));
run('mod', 'tiers, Gen7ou;Gen7ou;Gen9uu');
assert.strictEqual(wars.getTourData('hispano'), null);
for (let size = 4; size <= 7; size++) {
    run('mod', 'launch, alfa, beta, ' + size + ', room, lineups, , no, , ');
    assert.strictEqual(inputCount(), size);
}
launch('lineups', 'room', '', 'a1, b1');
sent = [];
run('mod', 'tiers,  Gen7ou ; Gen7,ou ;Gen9randombattle');
w = wars.getTourData('hispano');
assert.deepStrictEqual(w.tiers, ['Gen7ou', 'Gen7ou', 'Gen9randombattle']);
let announcement = sent.find(item => item.message.startsWith('/adduhtml ')).message;
assert.ok(announcement.includes('<li><b style="color:#0b4f6c;">Tiers:</b>'));
assert.deepStrictEqual(announcement.match(/>Gen7ou<\/span>|>Gen9randombattle<\/span>/g),
    ['>Gen7ou</span>', '>Gen7ou</span>', '>Gen9randombattle</span>']);
assert.ok(html().includes('Guerra creada: <code>.war new, lineups, multitier, 3, alfa, beta, room, a1, b1</code>'));
assert.ok(html().includes('Editar tiers') && html().includes('Guardar tiers'));
assert.strictEqual(inputCount(), 3);
assert.strictEqual(w.type, 'lineups');
assert.strictEqual(w.tourRound, 0);
assert.strictEqual(w.authA, 'a1');
assert.strictEqual(w.authB, 'b1');
assert.ok(sent.some(item => item.message === '.war new, lineups, multitier, 3, alfa, beta, room, a1, b1'));
assert.ok(['a1', 'b1'].every(user => sent.some(item => item.user === user && item.message.includes('.war reg'))));
assert.ok(html().includes('Mi clan'));
assert.strictEqual(wars.regParticipants('hispano', 'a1', 'reg,a1,a2,a3'), null);
run('mod', 'open, hispano');
assert.ok(html().includes('Registrada (oculta)') && !html().includes('<span class="username">a2'));
sent = [];
run('mod', 'show, hispano');
assert.ok(sent.some(item => item.room === 'hispano' && item.message.startsWith('/adduhtml ') &&
    item.message.includes('¡Ha iniciado una Guerra de Clanes!') && !item.message.includes('<span class="username">a2')));
assert.strictEqual(wars.regParticipants('hispano', 'b1', 'reg,b1,b2,b3'), null);
wars.startTeamTour('hispano');
assert.deepStrictEqual(['a1', 'a2', 'a3'].map(id => wars.wars.hispano.matchups[id].tier),
    ['Gen7ou', 'Gen7ou', 'Gen9randombattle']);
run('mod', 'open, hispano');
assert.ok(html().includes('Asignar formato'));
sent = [];
run('mod', 'edittiers, hispano, Gen9ou;Ubers;Ubers');
assert.ok(html().includes('Tiers guardadas.'));
assert.deepStrictEqual(['a1', 'a2', 'a3'].map(id => wars.wars.hispano.matchups[id].tier), ['Gen9ou', 'Ubers', 'Ubers']);
assert.ok(sent.some(item => item.room === 'hispano' && item.message.startsWith('/adduhtml ') &&
    item.message.includes('Ubers')));
// Free-text labels do not block battle detection, real formats still do
assert.ok(wars.findTourFromMatchup('a2', 'b2', 'gen9ou', ''));
assert.ok(!wars.findTourFromMatchup('a1', 'b1', 'gen9uu', ''));
permission = false;
run('mod', 'edittiers, hispano, a;b;c');
assert.ok(html().includes('Acceso denegado'));
permission = true;
run('mod', 'tier, hispano, a1, gen9randombattle');
assert.ok(html().includes('formatos aleatorios'));
run('mod', 'tier, hispano, a1, gen9uu');
let matchId = wars.findMatchup('hispano', 'a1');
assert.strictEqual(wars.getTourData('hispano').matchups[matchId].tier, '[Gen 9] UU');
assert.ok(wars.findTourFromMatchup('a1', wars.getTourData('hispano').matchups[matchId].to, '[Gen 9] UU', ''));
run('mod', 'cancel, hispano');

app.bot.rooms['groupchat-hispano-alfavsbeta'] = { users: { mod: '%' } };
launch('lineups', 'groupchat');
run('mod', 'tiers, OU;OU;UU');
w = wars.getTourData('groupchat-hispano-alfavsbeta');
assert.deepStrictEqual(w.tiers, ['OU', 'OU', 'UU']);
assert.strictEqual(w.type, 'lineups');
assert.strictEqual(w.authA, undefined);
assert.ok(html().includes('.war auth, capitán 1'));
run('mod', 'tab, active');
sent = [];
run('mod', 'show, groupchathispanoalfavsbeta');
assert.ok(sent.some(item => item.room === 'groupchat-hispano-alfavsbeta' &&
    item.message.includes('¡Ha iniciado una Guerra de Clanes!') && !item.message.includes('>Join</button>')));
wars.wars.groupchathispanoalfavsbeta.tourRound = 1;
wars.wars.groupchathispanoalfavsbeta.matchups = {
    a1: { from: 'a1', to: 'b1', result: 0 },
    a2: { from: 'a2', to: 'b2', result: 0 },
};
run('mod', 'open, groupchathispanoalfavsbeta');
sent = [];
run('mod', 'dq, groupchathispanoalfavsbeta, \'b1\'');
assert.strictEqual(wars.getTourData('groupchat-hispano-alfavsbeta').matchups.a1.result, 2);
assert.ok(sent.some(item => item.room === 'groupchat-hispano-alfavsbeta' && item.message.startsWith('/adduhtml ')));
permission = false;
sent = [];
run('mod', 'cancel, groupchathispanoalfavsbeta');
assert.ok(wars.getTourData('groupchat-hispano-alfavsbeta'));
assert.ok(!sent.some(item => item.message === '.war end'));
permission = true;
sent = [];
run('mod', 'cancel, groupchathispanoalfavsbeta');
assert.ok(sent.some(item => item.room === 'groupchat-hispano-alfavsbeta' && item.message === '.war end'));
assert.ok(sent.some(item => item.room === 'groupchat-hispano-alfavsbeta' && item.message === '/deletegroupchat'));
assert.strictEqual(wars.getTourData('groupchat-hispano-alfavsbeta'), null);
assert.ok(permissionChecks.some(check => check.room === 'groupchat-hispano-alfavsbeta' && check.group === '%'));

for (let i = 0; i < 3; i++) wars.newTeamTour('groupchat-hispano-other' + i, 'total', 'OU', 3, 'alfa', 'beta', 'groupchat');
launch('total', 'groupchat', 'gen9ou');
assert.ok(html().includes('límite de guerras'));
for (let i = 0; i < 3; i++) wars.endTeamTour('groupchat-hispano-other' + i);
run('mod', 'launch, alfa, beta, 3, room, total, gen9randombattle, yes, , ');
assert.ok(sent.some(item => item.message === '.war new, total, !gen9randombattle, 3, alfa, beta, room'));
run('mod', 'cancel, hispano');
sent = [];
run('mod', 'launch, alfa, beta, 3, room, total, !gen7ou, yes, , ');
assert.ok(sent.some(item => item.message === '.war new, total, gen7ou, 3, alfa, beta, room'));
assert.strictEqual(build({ mode: 'total', tier: '!gen7ou', size: 3, clanA: 'a', clanB: 'b', location: 'room' }),
    '.war new, total, gen7ou, 3, a, b, room');
app.bot.rooms.hispano.users.mod = '+';
let before = sent.length;
assert.strictEqual(run('mod', 'cancel, hispano'), true);
assert.strictEqual(sent.length, before);
app.bot.rooms.hispano.users.mod = '%';
run('mod', 'cancel, hispano');
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 7, 'alfa', 'beta', 'room', 'a1', 'b1');
wars.wars.hispano.tourRound = 1;
for (let i = 1; i <= 7; i++) {
    wars.wars.hispano.matchups['a' + i] = { from: 'a' + i, to: 'b' + i, result: 0 };
}
wars.setWarTiers('hispano', Array(7).fill('Gen9randombattle long tier xx'));
run('mod', 'open, hispano');
assert.strictEqual(inputCount(), 7);
assert.strictEqual((html().match(/Asignar formato/g) || []).length, 7);
assert.strictEqual((html().match(/Reemplazar/g) || []).length, 14);
run('mod', 'cancel, hispano');
for (let id of ['hispano', 'groupchat-hispano-one', 'groupchat-hispano-two', 'groupchat-hispano-three']) {
    wars.newTeamTour(id, 'total', '[Gen 9] OU', 7, 'alfa', 'beta', id === 'hispano' ? 'room' : 'groupchat');
    for (let i = 1; i <= 7; i++) {
        wars.wars[id.replace(/-/g, '')].matchups['a' + i] = { from: 'PlayerNumber' + i, to: 'OpponentNumber' + i, result: 0 };
    }
}
run('mod', 'tab, active');
assert.strictEqual((html().match(/Ver guerra/g) || []).length, 4);
assert.strictEqual((html().match(/Mostrar en sala \(\.war\)/g) || []).length, 4);
for (let id of Object.keys(wars.wars)) wars.endTeamTour(id);
clans.clans.alfa.name = '<script>\n&';
run('mod', 'tab, new');
assert.ok(!html().includes('<script>'));
clans.clans.alfa.name = 'alfa';
for (let i = 0; i < 1000; i++) {
    app.bot.formats['format' + i] = { name: 'Format ' + i };
    clans.clans.alfa.members['member' + i] = 1;
    clans.clans.beta.members['player' + i] = 1;
}
run('mod', 'tab, new');
assert.ok(html().includes('Paso 1') && html().includes('name="tier"'));
assert.ok(!html().includes('Format 999') && !html().includes('member999'));
console.log('warnew tests passed');
