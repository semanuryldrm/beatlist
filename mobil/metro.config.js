const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// algilama/ klasörü mobil/ klasörünün dışında, Metro'nun onu da görmesi gerekir.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../algilama')];

module.exports = config;
