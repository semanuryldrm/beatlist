import AsyncStorage from '@react-native-async-storage/async-storage';

const ANAHTAR = 'binaKodu';

/** Katılınan binanın kodunu telefona kaydeder. */
export async function binaKoduSakla(kod) {
  await AsyncStorage.setItem(ANAHTAR, kod);
}

/** Kayıtlı bina kodunu verir, yoksa null döner. */
export async function binaKoduGetir() {
  return AsyncStorage.getItem(ANAHTAR);
}
