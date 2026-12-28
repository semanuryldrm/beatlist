// Ayarlar app.json içindedir. eas.json'daki "deneme" profili uygulamayı ayrı adla derler,
// böylece deneme sürümü telefondaki BeatList'in yanına kurulur, onun yerine geçmez.
module.exports = ({ config }) => {
  if (process.env.BEATLIST_DENEME === '1') {
    config.name = 'BeatList Deneme';
    config.android.package = 'com.beatlist.app.deneme';
  }
  return config;
};
