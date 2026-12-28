import AsyncStorage from '@react-native-async-storage/async-storage';

const ANAHTAR = 'binaKodu';
const KATILIM_ANAHTARI = 'katilim';
const CIHAZ_ANAHTARI = 'cihazId';

/** Katılımı telefona kaydeder: { binaKodu, binaAdi, telefonId, rol, bildirimAdresi } */
export async function katilimSakla(katilim) {
  await AsyncStorage.setItem(ANAHTAR, katilim.binaKodu);
  await AsyncStorage.setItem(KATILIM_ANAHTARI, JSON.stringify(katilim));
}

/** Kayıtlı katılımı verir, yoksa null döner. telefonId sayı olarak saklanır, sunucu yazı kabul etmez. */
export async function katilimGetir() {
  const kayitli = await AsyncStorage.getItem(KATILIM_ANAHTARI);
  if (kayitli) return JSON.parse(kayitli);

  // Uygulamanın eski sürümü yalnızca bina kodunu saklıyordu
  const binaKodu = await binaKoduGetir();
  return binaKodu ? { binaKodu, binaAdi: null, telefonId: null, rol: 'sakin' } : null;
}

/** Kayıtlı bina kodunu verir, yoksa null döner. */
export async function binaKoduGetir() {
  return AsyncStorage.getItem(ANAHTAR);
}

let cihazIdSozu = null;

/**
 * Bu telefona özel rastgele yazı. İlk açılışta üretilir, sonra hep aynısı kullanılır.
 * Sunucu yeniden katılan telefonu bununla tanır, ikinci kez kaydetmez.
 */
export function cihazIdGetir() {
  // Aynı anda iki yerden istenirse iki ayrı kimlik üretilmesin diye tek söz tutulur
  cihazIdSozu ??= cihazIdOkuVeyaUret().catch((hata) => {
    cihazIdSozu = null;
    throw hata;
  });
  return cihazIdSozu;
}

async function cihazIdOkuVeyaUret() {
  const kayitli = await AsyncStorage.getItem(CIHAZ_ANAHTARI);
  if (kayitli) return kayitli;

  const parca = () => Math.random().toString(36).slice(2, 12);
  const yeni = `${Date.now().toString(36)}-${parca()}-${parca()}`;
  await AsyncStorage.setItem(CIHAZ_ANAHTARI, yeni);
  return yeni;
}
