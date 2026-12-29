'use strict';

module.exports = function buildCommand(draft) {
    let fields = [draft.mode, draft.mode === 'lineups' ? 'multitier' : (draft.allowRandom ? '!' : '') + String(draft.tier || '').replace(/^\s*!+/, ''),
        draft.size, draft.clanA, draft.clanB, draft.location];
    return '.war new, ' + fields.map(value => String(value || '').replace(/[,\r\n]/g, '')).join(', ');
};
