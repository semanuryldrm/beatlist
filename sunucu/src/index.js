import { createServer } from 'node:http';
import { AYARLAR } from './ayarlar.js';
import { veritabaniAc } from './veritabani.js';
import { uygulamaOlustur } from './uygulama.js';
import { canliBaglantiKur } from './servisler/canliBaglanti.js';
import { demoBinasiOlustur } from './servisler/demoBinasi.js';
import { uyanikTut } from './servisler/uyanikTut.js';

const db = veritabaniAc(AYARLAR.veritabani);
demoBinasiOlustur(db);
const sunucu = createServer(uygulamaOlustur(db));
canliBaglantiKur(sunucu, db);

sunucu.listen(AYARLAR.port, () => {
  console.log(`BeatList sunucusu çalışıyor: http://localhost:${AYARLAR.port}/saglik`);
  uyanikTut(process.env.RENDER_EXTERNAL_URL);
});
