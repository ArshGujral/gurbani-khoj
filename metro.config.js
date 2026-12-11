const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle the prebuilt SQLite content database (assets/db/gurbani.db).
config.resolver.assetExts.push('db');

module.exports = config;
