'use strict';

exports.normalizeHex = function (value, fallback) {
    if (typeof value !== 'string') return fallback;
    value = value.trim();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback;
};
