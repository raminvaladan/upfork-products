const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Packed ZIPs and check exports are not source.
config.resolver.blockList = [/[\/]dist[\/].*/, /[\/]\.kit[\/].*/];

module.exports = config;
