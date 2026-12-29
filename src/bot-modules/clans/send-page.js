'use strict';

const MAX_PAGE_BYTES = 12000;

module.exports = function (context, pageId, html) {
    if (!html || !html.trim() || /[\r\n]/.test(html) || Buffer.byteLength(html, 'utf8') > MAX_PAGE_BYTES) {
        return context.errorReply('No se pudo mostrar la página: contenido vacío, inválido o demasiado grande.');
    }
    return context.send('/sendhtmlpage ' + context.byIdent.id + ', ' + pageId + ', ' + html, 'hispano');
};
