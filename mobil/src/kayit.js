import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

/** Ölçümleri ilk satırı "zaman,x,y,z" olan CSV metnine çevirir. */
export function csvYap(olcumler) {
  const satirlar = olcumler.map(
    ({ zaman, x, y, z }) => `${zaman},${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)}`,
  );
  return ['zaman,x,y,z', ...satirlar].join('\n') + '\n';
}

/**
 * Kaydı "hareket-sıra-kişi.csv" adıyla dosyaya yazar, ör. sallama-01-K1.csv.
 * Sıra numarası telefonda saklanır, uygulama kapansa da kaldığı yerden devam eder.
 */
export async function kaydiYaz(hareket, kisi, olcumler) {
  const anahtar = `sira-${hareket}-${kisi}`;
  const sira = Number((await AsyncStorage.getItem(anahtar)) ?? 0) + 1;
  const ad = `${hareket}-${String(sira).padStart(2, '0')}-${kisi}.csv`;

  const dosya = new File(Paths.cache, ad);
  dosya.create({ overwrite: true });
  await dosya.write(csvYap(olcumler));

  await AsyncStorage.setItem(anahtar, String(sira));
  return { ad, adres: dosya.uri, adet: olcumler.length };
}
