# algilama

Telefonun hareketine bakıp "bu deprem benzeri bir sarsıntı mı?" sorusunu cevaplayan kod. Hem mobil uygulama hem testler aynı kodu buradan kullanır. **Sorumlu: K1, K2**

| Dosya | Görevi | Kart |
|---|---|---|
| `src/yercekimi.js` | Üç eksenden yerçekimini çıkarır, titreşimi verir | A1 |
| `src/staLta.js` | Son 1 sn ile son 10 sn'nin ortalamasını oranlar | A1 |
| `src/sabitlik.js` | Telefon sabit mi diye bakar | A2 |
| `src/sure.js` | Titreşim en az 1 sn sürdü mü diye bakar | A3 |
| `src/ayarlar.js` | Eşikler ve süreler tek yerde | A5, A7 |
| `src/algilayici.js` | Hepsini birleştirir, uygulama bunu çağırır | A6 |
| `kayitlar/` | Test moduyla toplanan hareket kayıtları | A4 |

## Nasıl kullanılır?

Uygulama yalnızca `algilayiciOlustur` fonksiyonunu kullanır. Algılayıcı bir kez oluşturulur, sonra her ölçüm sırayla ona verilir:

```js
import { algilayiciOlustur } from '../../algilama/src/index.js';

const algilayici = algilayiciOlustur();
let oncekiSarsinti = false;
Accelerometer.setUpdateInterval(20);
Accelerometer.addListener(({ x, y, z }) => {
  const sonuc = algilayici.olcumEkle({ zaman: Date.now(), x, y, z });
  if (sonuc.sarsinti && !oncekiSarsinti) haberVer();
  oncekiSarsinti = sonuc.sarsinti;
});
```

Her ölçümde şu dört değer döner:

| Değer | Anlamı |
|---|---|
| `sabit` | Telefon son 3 saniyedir hareketsizse `true` |
| `titresim` | Yerçekimi çıkarılmış anlık titreşim (g), grafikte bu gösterilir |
| `oran` | STA/LTA oranı, ilk 10 saniye dolana kadar `null` |
| `sarsinti` | Deprem benzeri sarsıntı bulunduysa `true` |

Dikkat edilecekler:

- Algılayıcıyı her ölçümde yeniden oluşturma. Geçmişi içinde tutar, sıfırlanırsa hiçbir zaman karar veremez.
- `sarsinti` aynı sarsıntı boyunca art arda `true` dönebilir. Örnek yalnızca false → true geçişinde haber verir; aynı olayın tekrar bildirilmesini önleyen olay takibi/bekleme süresi M11'de tamamlanmalıdır.
- Geçersiz ölçüm, geri giden zaman veya 300 ms'den uzun ölçüm kesintisi geçmişi sıfırlar; yeni veriyle pencereler yeniden dolar. Aynı milisaniyede gelen ölçümler kabul edilir ve geçmiş sıfırlanmaz. Geçersiz ölçümde `sarsinti: false`, `sabit: false`, `oran: null`, `titresim: 0` döner.
- `oranEsigi` ve `titresimEsigi` A5'te seçilene kadar `sarsinti` hep `false` döner.

Telefon olmadan denemek için `algilama` klasöründe `node ornek.js` çalıştır. Örnek, geçici eşiklerle bir sallama ve bir vurma üretip sonucu yazar.

## Karar nasıl veriliyor?

`sarsinti` ancak üç koşul birlikte sağlanırsa `true` olur:

1. STA/LTA oranı `oranEsigi` değerine ulaştı.
2. Titreşim en az 1 saniye sürdü ve son eşik aşımı en fazla `enFazlaBoslukMs` (300 ms) önce gerçekleşti.
3. Telefon, sarsıntı başlamadan en fazla `sabitlikPayiMs` (2 sn) önce sabitti; sonradan kazanılan sabitlik kabul edilmez.

Böylece geçmişte tamamlanmış bir sarsıntı, daha sonra oluşan eşik altı hareketle tekrar alarm kararı üretmez.

**Bilinen sınır:** Masada sabit duran telefon ele alınıp hemen yürünürse üç koşul da sağlanabilir ve telefon haber verebilir. Sunucunun aynı binadan en az iki telefon beklemesi bu durumu azaltmak içindir.

## Ölçüm biçimi ve testler

Bir ölçüm her yerde aynı biçimdedir: `{ zaman, x, y, z }`. `zaman` milisaniye, `x`, `y`, `z` ise g cinsindendir. Duran telefon yaklaşık 1 g ölçer.

```bash
npm test
```
