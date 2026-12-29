'use strict';

const assert = require('assert');

module.exports = function (message, pageId) {
    let prefix = message.match(/^\/sendhtmlpage [^,]+, ([a-z0-9]+), /);
    assert.ok(prefix);
    assert.strictEqual(prefix[1], pageId);
    let html = message.slice(prefix[0].length);
    assert.ok(html.trim());
    assert.ok(Buffer.byteLength(html, 'utf8') <= 12000);
    assert.ok(html.length <= 12000);
    assert.doesNotMatch(html, /[\r\n]/);
    let voidTags = new Set(['br', 'hr', 'img', 'input', 'area', 'embed', 'source', 'track', 'wbr', 'col']);
    let stack = [];
    for (let match of html.matchAll(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi)) {
        let tag = match[1].toLowerCase();
        if (voidTags.has(tag)) continue;
        if (match[0].startsWith('</')) {
            assert.strictEqual(stack.pop(), tag, 'Mismatched closing tag ' + match[0]);
        } else {
            if (tag === 'form') assert.ok(!stack.includes('form'), 'Nested form');
            stack.push(tag);
        }
    }
    assert.deepStrictEqual(stack, []);
    // Same raw-string image checks as Showdown's checkHTML (entities are not decoded)
    for (let img of html.match(/<img\b[^>]*>/gi) || []) {
        assert.match(img, /width ?= ?(?:[0-9]+|"[0-9]+")/i);
        assert.match(img, /height ?= ?(?:[0-9]+|"[0-9]+")/i);
        assert.match(img, / src ?= ?["']?(?:https:\/\/|\/\/|data:)/, 'Showdown rejects ' + img);
    }
    for (let form of html.match(/<form\b[^>]*>[\s\S]*?<\/form>/gi) || []) {
        assert.match(form, /^<form data-submitsend="(?:\/msg [a-z0-9]+, \.|\/msgroom [a-z0-9-]+, \/botmsg [a-z0-9]+, \.)[^"]+">/);
        for (let button of form.match(/<button\b[^>]*>/gi) || []) {
            assert.match(button, /\btype="submit"/i);
            assert.doesNotMatch(button, /\bname="send"/i);
        }
    }
};
