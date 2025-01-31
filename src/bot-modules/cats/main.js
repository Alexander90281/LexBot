/**
 * Bot Module: Random Commands
 */

'use strict';

const http = require('node:http');
const https = require('node:https');
const url_obj = require('url');

exports.setup = function (App) {
	class CatsModule {
		constructor() {
            this.endpoint = 'https://cataas.com/cat?json=true';
            this.errorCat = 'https://http.cat/404';
		}

        async random() {
            const randId = await this.getRandomCatID();
            if (randId === '') return this.errorImg;
            return `https://cataas.com/cat/${randId}`;
        }

        async getRandomCatID() {
            const res = await request(this.endpoint, 'GET', {headers: {'Accept': 'application/json'}});
            const json = JSON.parse(res);
            return json._id || '';
        }
	}

	return new CatsModule();
};

async function request(url_string, method = 'GET', opts = {headers: {}, postData: null}) {
    if (!opts) opts = {};
    if (!opts.postData) opts.postData = null;
    if (!opts.headers) opts.postData = {};

    const url = new url_obj.URL(url_string);
    const lib = url.protocol === 'https:' ? https : http;
    const params = {
        method: method,
        host: url.host,
        port: url.port || url.protocol === 'https:' ? 443 : 80,
        path: url.pathname + url.search || '/',
        headers: opts.headers
    };

    return new Promise((resolve, reject) => {
        const req = lib.request(params, res => {
            if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`Status Code: ${res.statusCode}`));

            const data = [];
            res.on('data', chunk => {
                data.push(chunk);
            });

            res.on('end', () => resolve(Buffer.concat(data).toString()));
        });

        req.on('error', reject);
        if (opts.postData) {
            req.write(opts.postData);
        }

        req.end();
    });
}
