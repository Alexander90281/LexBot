/**
 * Adapted from Showdown ChatBot 2.32.1 by Agustin San Roman (MIT; see LICENSE).
 */

'use strict';

const Path = require('path');
const HTTPS = require('https');

const BufferCache = Tools('cache').BufferCache;
const Text = Tools('text');
const Lang_File = Path.resolve(__dirname, 'wiki.translations');
const FAKE_USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36";
const wgetCache = new BufferCache(512, 5 * 60 * 1000);
const NO_RESULTS_ERROR = "No results found";
const MAX_SUMMARY_SIZE = 3000;
const AVAILABLE_LANGUAGES = ["en", "es"];
const LANGUAGE_ABBREVIATIONS = {
	english: "en",
	spanish: "es",
};

function wget(url, callback) {
	if (wgetCache.has(url)) return callback(wgetCache.get(url));

	HTTPS.get(url, {
		headers: {
			"accept": 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
			"accept-language": "en",
			"user-agent": FAKE_USER_AGENT,
			"sec-ch-ua": '"Google Chrome";v="147", "Not.A/Brand";v="8", "Chromium";v="147"',
			"sec-ch-ua-mobile": '?0',
			"sec-ch-ua-platform": "Linux",
			"sec-fetch-dest": "document",
			"sec-fetch-mode": "navigate",
			"sec-fetch-site": "none",
			"sec-fetch-user": "?1",
		},
	}, response => {
		if (response.statusCode !== 200) {
			return callback(null, new Error(response.statusCode === 404 ? "404 - Not found" : "" + response.statusCode));
		}

		let data = '';
		response.on('data', chunk => {
			data += chunk;
		});
		response.on('end', () => {
			wgetCache.cache(url, data);
			callback(data);
		});
		response.on('error', err => callback(null, err));
	}).on('error', err => callback(null, err));
}

function findWikiPage(topic, locale, callback) {
	const url = 'https://' + locale +
		'.wikipedia.org/w/api.php?action=query&format=json&list=search&srprop=&srlimit=1&srsearch=' +
		encodeURIComponent(topic) + '&srinfo=suggestion';

	wget(url, function (data, err) {
		if (err) return callback(null, err);

		try {
			const results = JSON.parse(data).query.search;
			if (!Array.isArray(results)) throw new Error("Search results is not an array");
			if (!results.length) return callback(null, new Error(NO_RESULTS_ERROR));

			const title = results[0].title;
			const pageId = results[0].pageid;
			if (typeof title !== "string" || (typeof pageId !== "string" && typeof pageId !== "number")) {
				throw new Error("Unexpected search result");
			}
			return callback({title: title, pageId: pageId});
		} catch (err) {
			return callback(null, new Error("Invalid response from Wikipedia API"));
		}
	});
}

function isValidHttpsUrl(url) {
	try {
		return new URL(url).protocol === "https:";
	} catch (err) {
		return false;
	}
}

function getWikiSummary(locale, title, pageId, callback) {
	const url = 'https://' + locale +
		'.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&pithumbsize=100&format=json&explaintext=&exintro=&exsentences=10&titles=' +
		encodeURIComponent(title);

	wget(url, function (data, err) {
		if (err) return callback(null, err);

		try {
			const pages = JSON.parseNoPrototype(data).query.pages;
			const page = pages[pageId];
			if (!page || typeof page !== "object" || typeof page.extract !== "string") {
				throw new Error("Unexpected response from Wikipedia API");
			}

			let image = null;
			if (page.thumbnail && typeof page.thumbnail.source === "string" &&
				isValidHttpsUrl(page.thumbnail.source) && typeof page.thumbnail.width === "number" &&
				typeof page.thumbnail.height === "number") {
				image = page.thumbnail.source;
			}

			return callback({summary: page.extract, image: image});
		} catch (err) {
			return callback(null, new Error("Invalid response from Wikipedia API"));
		}
	});
}

const downloadingUsers = Object.create(null);

function markDownload(userId, active) {
	if (active) {
		downloadingUsers[userId] = true;
	} else {
		delete downloadingUsers[userId];
	}
}

module.exports = {
	wiki: "wikipedia",
	wikipedia: function () {
		this.setLangFile(Lang_File);

		if (this.args.length === 0 || this.args.length > 2 || !this.args[0].trim()) {
			return this.errorReply(this.usage({desc: this.mlt('topic')}, {desc: this.mlt('lang'), optional: true}));
		}

		const topic = this.args[0].trim();
		let lang = Text.toId(this.args[1] || LANGUAGE_ABBREVIATIONS[this.lang] || 'en');
		if (LANGUAGE_ABBREVIATIONS[lang]) lang = LANGUAGE_ABBREVIATIONS[lang];
		if (!AVAILABLE_LANGUAGES.includes(lang)) {
			return this.errorReply(this.mlt('unavaillang') + ". " + this.mlt('availlangs') + ": " + AVAILABLE_LANGUAGES.join(", "));
		}

		if (downloadingUsers[this.byIdent.id]) return this.errorReply(this.mlt('busy'));
		markDownload(this.byIdent.id, true);

		findWikiPage(topic, lang, (page, findError) => {
			if (findError || !page) {
				markDownload(this.byIdent.id, false);
				const message = findError && findError.message === NO_RESULTS_ERROR ? this.mlt('notfound') :
					(findError ? findError.message : this.mlt('notfound'));
				return this.errorReply(this.mlt('errfind') + ": " + message);
			}

			const fullLink = 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(page.title);
			getWikiSummary(lang, page.title, page.pageId + "", (pageInfo, summaryError) => {
				markDownload(this.byIdent.id, false);
				if (summaryError) return this.errorReply(this.mlt('errfind') + ": " + summaryError.message);
				if (!pageInfo || !pageInfo.summary) return this.errorReply(this.mlt('errfind') + ": " + this.mlt('notfound'));

				let summary = pageInfo.summary;
				if (summary.length > MAX_SUMMARY_SIZE) {
					summary = summary.substring(0, MAX_SUMMARY_SIZE).trim();
					if (!summary.endsWith(".")) summary += "...";
				}

				const image = pageInfo.image ? "\n\n" + pageInfo.image : "";
				const response = "!code " + page.title + "\n\n" + summary + "\n\n" + fullLink + image;
				this.restrictReply(response, 'wikipedia');
			});
		});
	},
};
