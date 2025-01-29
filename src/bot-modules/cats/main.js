/**
 * Bot Module: Random Commands
 */

'use strict';

const http = require('node:http');
const https = require('node:https');

exports.setup = function (App) {
	class CatsModule {
		constructor() {
            this.endpoint = "https://cataas.com/cat";
            this.port = 443;
            this.httpmod = this.port === 443 ? https : http;
		}

        async random() {
            const randId = await this.getRandomCatID();
            return `https://cataas.com/cat/${randId}`;
        }

        async getRandomCatID() {
            const res = await fetch(this.endpoint, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                },
            });
            const json = await res.json();
            return json._id;
        }
	}

	return new CatsModule();
};
