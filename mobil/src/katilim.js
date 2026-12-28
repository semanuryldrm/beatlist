import { Platform } from 'react-native';
import { bildirimAdresiAl } from './bildirim';
import { cihazIdGetir, katilimGetir, katilimSakla } from './bina';
import { binaSec } from './binaAyari';
import { telefonuTanit } from './canliBaglanti';
import { istek } from './sunucu';

/** Telefonu binaya kaydeder, bilgileri saklar ve canlı bağlantıya tanıtır. */
export async function binayaKatil(binaKodu, rol = 'sakin') {
  const cihazId = await cihazIdGetir();
  const bildirimAdresi = await bildirimAdresiAl();
  const sonuc = await istek('/telefonlar', {
    binaKodu,
    tur: Platform.OS === 'ios' ? 'ios' : 'android',
    rol,
    bildirimAdresi,
    cihazId,
  });

  const katilim = { binaKodu, binaAdi: sonuc.binaAdi, telefonId: Number(sonuc.id), rol, bildirimAdresi };
  await katilimSakla(katilim);
  binaSec(binaKodu);
  telefonuTanit(katilim.telefonId, cihazId);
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
  if (kayitli.telefonId === null) return void (await yenidenKatil());
  telefonuTanit(kayitli.telefonId, await cihazIdGetir());

  // Bildirim adresi yeni alındıysa ya da değiştiyse sunucu da öğrensin
  const adres = await bildirimAdresiAl();
  if (adres && adres !== kayitli.bildirimAdresi) await yenidenKatil().catch(console.warn);
}
