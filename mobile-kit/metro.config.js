const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Packed ZIPs, check exports and products' working notes (work/) are not source.
config.resolver.blockList = [/[\/]dist[\/].*/, /[\/]\.kit[\/].*/, /[\\/]mobile-kit[\\/]work[\\/].*/];

module.exports = config;
