/**
 * Bot Module: League System
 */

'use strict';

const Path = require('path');
const FileSystem = require('fs');

exports.setup = function (App) {
    const LeagueModule = {};

    LeagueModule.templates = {};

    let files = FileSystem.readdirSync(__dirname);
    files.forEach(file => {
        let mainFile = Path.resolve(__dirname, file, 'system.js');
        if (FileSystem.existsSync(mainFile) && FileSystem.statSync(mainFile).isFile()) {
            try {
                LeagueModule.templates[file] = require(mainFile);
                if (typeof LeagueModule.templates[file].setup === "function") {
                    LeagueModule.templates[file] = LeagueModule.templates[file].setup(App);
                }
            } catch (err) {
                App.reportCrash(err);
            }
        }
    });

    return LeagueModule;
};
