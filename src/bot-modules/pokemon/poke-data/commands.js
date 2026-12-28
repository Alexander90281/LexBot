/**
 * Commands File
 *
 * gen: gets generation of pokemon, moves, items...
 * randommoves: gets moves used in Random Battle format
 * priority: gets priority moves a pokemon can learn
 * boosting: gets boosting moves a pokemon can learn
 * recovery: gets recovery moves a pokemon can learn
 * hazards: gets hazards moves a pokemon can learn
 */

'use strict';

const Path = require('path');
const Text = Tools('text');
const Chat = Tools('chat');
const PokemonMoves = require('./moves.js');

const Lang_File = Path.resolve(__dirname, 'commands.translations');

module.exports = {
	gen: function (App) {
		this.errorReply(this.deprecated('/details [Pokémon/item/move/ability/nature]'));
	},

	viablemoves: 'randommoves',
	randommoves: function (App) {
		this.errorReply(this.deprecated('/randbats [pokemon], [gen]'));
	},

	priority: function (App) {
		this.errorReply(this.deprecated('/ms [pokemon], priority'));
	},

	boosting: function (App) {
		this.errorReply(this.deprecated('/ms [pokemon], boosts [atk | def | spa | spd | spe]'));
	},

	recovery: function (App) {
		this.errorReply(this.deprecated('/ms [pokemon], recovery'));
	},

	hazards: function (App) {
		this.setLangFile(Lang_File);

		const pokemon = Text.toId(this.arg);
		if (!pokemon) return this.errorReply(this.usage({ desc: this.mlt(5) }));

		let moves;
		try {
			moves = PokemonMoves.getHazardsMoves(pokemon, App);
		} catch (err) {
			App.reportCrash(err);
			return this.errorReply(this.mlt('error'));
		}

		if (moves === null) {
			return this.errorReply(this.mlt(1) + " " + Chat.italics(this.arg) + " " + this.mlt(2));
		}
		if (!moves.length) return this.restrictReply(this.mlt(15), 'pokemon');

		this.restrictReply(this.mlt(16) + " " + Chat.bold(PokemonMoves.getPokeName(pokemon, App)) + ": " + moves.join(', '), 'pokemon');
	},
};
