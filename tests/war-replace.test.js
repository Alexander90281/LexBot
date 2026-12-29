'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
global.Tools = name => require(path.join(root, 'src/tools', name + '.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'war-replace-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
process.chdir(tmp);
fs.mkdirSync('config');
fs.writeFileSync('config/clans.json', JSON.stringify({
    alfa: { name: 'alfa', members: { a: 1, reserve: 1, teammate: 1 }, leaders: {}, oficials: {} },
    beta: { name: 'beta', members: { b: 1, other: 1, reserveb: 1 }, leaders: {}, oficials: {} },
}));

const clans = require(path.join(root, 'src/bot-modules/clans/clan/clan.js'));
const wars = require(path.join(root, 'src/bot-modules/clans/wars/war.js'));
const app = { config: { modules: { discord: { mainroom: 'hispano' } } } };
clans.setup(app);
wars.setup(app);
wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 2, 'alfa', 'beta', 'room');
let war = wars.wars.hispano;
war.teamAMembers = { a: 1, teammate: 1 };
war.teamBMembers = { b: 1, other: 1 };
assert.ok(wars.replaceParticipant('hispano', 'a', 'reserve'));
war.tourRound = 1;
war.matchups = {
    a: { from: 'a', to: 'b', result: 0, tier: '[Gen 9] OU' },
    teammate: { from: 'teammate', to: 'other', result: 0 },
};
for (let replacement of ['teammate', 'b', 'other', 'nobody']) {
    assert.ok(wars.replaceParticipant('hispano', 'a', replacement));
}
war.matchups.a.result = 1;
assert.ok(wars.replaceParticipant('hispano', 'a', 'reserve'));
war.matchups.a.result = 2;
assert.ok(wars.replaceParticipant('hispano', 'a', 'reserve'));
war.matchups.a.result = 0;
war.byes.reserve = 1;
assert.ok(wars.replaceParticipant('hispano', 'a', 'reserve'));
delete war.byes.reserve;
assert.strictEqual(wars.replaceParticipant('hispano', 'A', 'Reserve'), null);
assert.deepStrictEqual(war.teamAMembers, { teammate: 1, reserve: 1 });
assert.strictEqual(war.matchups.a.from, 'reserve');
assert.strictEqual(war.matchups.a.tier, '[Gen 9] OU');
assert.strictEqual(wars.replaceParticipant('hispano', 'b', 'reserveb'), null);
assert.strictEqual(war.matchups.a.to, 'reserveb');
assert.ok(war.teamBMembers.reserveb);
wars.writeWarData();
assert.strictEqual(JSON.parse(fs.readFileSync('config/wars.json')).hispano.matchups.a.from, 'reserve');

wars.newTeamTour('hispano', 'lineups', 'Multi-Tier', 3, 'alfa', 'beta', 'room');
war = wars.wars.hispano;
wars.setWarTiers('hispano', [' Gen7ou ', '', 'Gen7ou', 'Gen9randombattle']);
assert.deepStrictEqual(war.tiers, ['Gen7ou', 'Gen7ou', 'Gen9randombattle']);
assert.deepStrictEqual(JSON.parse(fs.readFileSync('config/wars.json')).hispano.tiers, war.tiers);
war.teamAMembers = { a: 1, teammate: 1, reserve: 1 };
war.teamBMembers = { b: 1, other: 1, reserveb: 1 };
war.lineupAOrder = ['teammate', 'reserve', 'a'];
war.lineupBOrder = ['b', 'other', 'reserveb'];
assert.ok(wars.startTeamTour('hispano'));
assert.deepStrictEqual(war.matchupOrder.map(id => war.matchups[id].tier), war.tiers);
console.log('war replacement tests passed');
