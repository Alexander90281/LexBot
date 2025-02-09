'use strict';

const iconsURL = 'https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png?v19';
const dexLimit = 1025;

function dexToX(dex) {
    if (dex < 1 || dex > dexLimit) return 0;
    return parseInt(dex % 12) * 40;
}

function dexToY(dex) {
    if (dex < 1 || dex > dexLimit) return 0;
    return parseInt(dex / 12) * 30;
}

function getHtmlIcon(coordX, coordY) {
    if (coordX > 0) coordX *= -1;
    if (coordY > 0) coordY *= -1;
    return `<span class="picon" style="background:transparent url(${iconsURL}) no-repeat scroll ${coordX}px ${coordY}px"></span>`;
}


function getHtmlIconFromDex(dex) {
    return getHtmlIcon(dexToX(dex), dexToY(dex));
}

function escapeHTML(str) {
    return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

module.exports = {
    picon: 'icon',
    pokeicon: 'icon',
    icon: function (App) {
        const target = this.arg.trim();
        if (!target) return this.pmReply('Uso: ' + this.token + 'icon [Dex] - Dex number from 1 to 1025.');
        let dexNumber = parseInt(target);
        if (Number.isNaN(dexNumber)) return this.pmReply('Uso: ' + this.token + 'icon [Dex] - Dex number from 1 to 1025.');
        if (dexNumber < 0) dexNumber *= -1;
        if (dexNumber > 1025) return this.pmReply('Uso: ' + this.token + 'icon [Dex] - Dex number from 1 to 1025.');
        const coord = {x: dexToX(dexNumber), y: dexToY(dexNumber)};
        const htmlSpan = getHtmlIconFromDex(dexNumber);
        let html = `<div class="infobox">${htmlSpan} <b>Dex</b> #${dexNumber} | <b>X</b> -${coord.x} | <b>Y</b> -${coord.y}</div>`;
        html += `<details><summary>HTML code</summary> <code>${escapeHTML(htmlSpan)}</code></details>`;
        this.send('!htmlbox ' + html, this.room);
    }
};
