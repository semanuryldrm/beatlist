import { Platform } from 'react-native';
import { bildirimAdresiAl } from './bildirim';
import { cihazIdGetir, katilimGetir, katilimSakla } from './bina';
import { binaSec } from './binaAyari';
import { telefonuTanit } from './canliBaglanti';
import { dinlemeyiYenile } from './kapaliykenDinleme';
import { istek } from './sunucu';

/** Sunucuya yollanan katılım isteği (POST /telefonlar) */
export async function katilimIstegi(binaKodu, rol = 'sakin') {
  return {
    binaKodu,
    tur: Platform.OS === 'ios' ? 'ios' : 'android',
    rol,
    bildirimAdresi: await bildirimAdresiAl(),
    cihazId: await cihazIdGetir(),
  };
}

/** Telefonu binaya kaydeder, bilgileri saklar ve canlı bağlantıya tanıtır. */
export async function binayaKatil(binaKodu, rol = 'sakin') {
  const veri = await katilimIstegi(binaKodu, rol);
  const sonuc = await istek('/telefonlar', veri);

  const katilim = { binaKodu, binaAdi: sonuc.binaAdi, telefonId: Number(sonuc.id), rol };
  await katilimSakla(katilim);
  binaSec(binaKodu);
  telefonuTanit(katilim.telefonId, veri.cihazId);
  dinlemeyiYenile(veri);
  return katilim;
}

let surenKatilma = null;

/**
 * Sunucu telefonu tanımıyorsa (yeniden başlayıp kayıtları sildiyse) saklanan bina koduyla
 * yeniden katılır. Aynı anda iki kez çağrılırsa tek istek gider.
 * Olmazsa hata fırlatır, çağıran katılma ekranını açar.
 */
export function yenidenKatil() {
  surenKatilma ??= yenidenDene().finally(() => {
    surenKatilma = null;
  });
  return surenKatilma;
}

async function yenidenDene() {
  const kayitli = await katilimGetir();
  if (!kayitli) throw new Error('Önce bir binaya katıl');
  try {
    return await binayaKatil(kayitli.binaKodu, kayitli.rol);
  } catch (hata) {
    if (hata.message === 'Bina bulunamadı') throw hata;
    // Sunucu daha yeni açılıyor olabilir, bir kez daha denenir
    await new Promise((bitti) => setTimeout(bitti, 2000));
    return binayaKatil(kayitli.binaKodu, kayitli.rol);
  }
}

/** Uygulama açılınca daha önce katılmış telefonu sunucuya yeniden tanıtır. */
export async function kayitliTelefonuTanit() {
  const kayitli = await katilimGetir();
  if (!kayitli) return;
  binaSec(kayitli.binaKodu);
  if (kayitli.telefonId === null) await yenidenKatil();
  else {
    const veri = await katilimIstegi(kayitli.binaKodu, kayitli.rol);
    telefonuTanit(kayitli.telefonId, veri.cihazId);
    dinlemeyiYenile(veri);
  }
}
