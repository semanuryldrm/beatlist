const { existsSync } = require('node:fs');
const path = require('node:path');

// Ayarlar app.json içindedir. Firebase dosyası varsa Android'e eklenir, yoksa APK yine derlenir.
module.exports = ({ config }) => {
  if (existsSync(path.join(__dirname, 'google-services.json'))) {
    config.android.googleServicesFile = './google-services.json';
  }
  return config;
};
