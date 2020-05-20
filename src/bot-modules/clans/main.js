/**
 * Bot Module: Clan-War System
 */

'use strict';

const Path = require('path');
const FileSystem = require('fs');

exports.setup = function (App) {
    const ClanModule = {};

    ClanModule.templates = {};

    let files = FileSystem.readdirSync(__dirname);
    files.forEach(file => {
        let mainFile = Path.resolve(__dirname, file, 'system.js');
        if (FileSystem.existsSync(mainFile) && FileSystem.statSync(mainFile).isFile()) {
            try {
                ClanModule.templates[file] = require(mainFile);
                if (typeof ClanModule.templates[file].setup === "function") {
                    ClanModule.templates[file] = ClanModule.templates[file].setup(App);
                }
            } catch (err) {
                App.reportCrash(err);
            }
        }
    });

    return ClanModule;
};
