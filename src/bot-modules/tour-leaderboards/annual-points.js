'use strict';

const Db = require('origindb')('config/db');

exports.Db = Db;

exports.getTotal = function (userid, year) {
	const annual = Db('annualTournamentPoints').get(String(year), {});
	let total = 0;
	for (const room of Object.keys(annual)) {
		if (annual[room] && typeof annual[room][userid] === 'number') {
			total += annual[room][userid];
		}
	}
	return total;
};
