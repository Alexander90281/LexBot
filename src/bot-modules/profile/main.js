/**
 * Bot Module: Profiles
 */

'use strict';

const Path = require('path');
const FileSystem = require('fs');

exports.setup = function (App) {
    const ProfileModule = {};

    ProfileModule.templates = {};

    let files = FileSystem.readdirSync(__dirname);
    files.forEach(file => {
        let mainFile = Path.resolve(__dirname, file, 'system.js');
        if (FileSystem.existsSync(mainFile) && FileSystem.statSync(mainFile).isFile()) {
            try {
                ProfileModule.templates[file] = require(mainFile);
                if (typeof ProfileModule.templates[file].setup === "function") {
                    ProfileModule.templates[file] = ProfileModule.templates[file].setup(App);
                }
            } catch (err) {
                App.reportCrash(err);
            }
        }
    });

    return ProfileModule;
};
