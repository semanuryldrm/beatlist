# algilama

Telefonun hareketine bakıp "bu deprem benzeri bir sarsıntı mı?" sorusunu cevaplayan kod. Hem mobil uygulama hem testler aynı kodu buradan kullanır. **Sorumlu: K1, K2**

| Dosya | Görevi | Kart |
|---|---|---|
| `src/yercekimi.js` | Üç eksenden yerçekimini çıkarır, titreşimi verir | A1 |
| `src/staLta.js` | Son 1 sn ile son 10 sn'nin ortalamasını oranlar | A1 |
| `src/sabitlik.js` | Telefon sabit mi diye bakar | A2 |
| `src/sure.js` | Titreşim en az ayardaki süre kadar sürdü mü diye bakar | A3 |
| `src/ayarlar.js` | Eşikler ve süreler tek yerde | A5, A7 |
| `src/algilayici.js` | Hepsini birleştirir, uygulama bunu çağırır | A6 |
| `kayitlari-incele.js` | Kayıtların tablosunu yazdırır | A5 |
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
| `sabit` | Telefon son 3 saniyedir 0,07 g altında kaldıysa `true` |
| `titresim` | Yerçekimi çıkarılmış anlık titreşim (g), grafikte bu gösterilir |
| `oran` | STA/LTA oranı, ilk 10 saniye dolana kadar `null` |
| `sarsinti` | Deprem benzeri sarsıntı bulunduysa `true` |

Dikkat edilecekler:

- Algılayıcıyı her ölçümde yeniden oluşturma. Geçmişi içinde tutar, sıfırlanırsa hiçbir zaman karar veremez.
- `sarsinti` aynı sarsıntı boyunca art arda `true` dönebilir. Örnek yalnızca false → true geçişinde haber verir; aynı olayın tekrar bildirilmesini önleyen olay takibi/bekleme süresi M11'de tamamlanmalıdır.
- Geçersiz ölçüm, geri giden zaman veya 300 ms'den uzun ölçüm kesintisi geçmişi sıfırlar; yeni veriyle pencereler yeniden dolar. Aynı milisaniyede gelen ölçümler kabul edilir ve geçmiş sıfırlanmaz. Geçersiz ölçümde `sarsinti: false`, `sabit: false`, `oran: null`, `titresim: 0` döner.
- A5 için güncellenen deneysel eşikler: `oranEsigi: 3`, `titresimEsigi: 0.08` g, `sabitlikEsigi: 0.07` g, `enAzSureMs: 1500`, `enFazlaAci: 20` derece, `darbeEsigi: 2` g, `darbeSuresiMs: 3000`. Oran veya titreşim eşiği null ise alarm üretilmez. Eşik tablosu ve doğrulama durumu aşağıdadır.

Telefon olmadan denemek için `algilama` klasöründe `node ornek.js` çalıştır. Örnek, A5 için önerilen eşiklerle bir sallama ve bir vurma üretip sonucu yazar.

## Karar nasıl veriliyor?

`sarsinti` ancak beş koşul birlikte sağlanırsa `true` olur:

1. STA/LTA oranı `oranEsigi` (3) değerine ulaştı.
2. 0,08 g üzerindeki titreşim en az 1,5 saniye sürdü ve son eşik aşımı en fazla `enFazlaBoslukMs` (300 ms) önce gerçekleşti.
3. Telefon, sarsıntı başlamadan en fazla `sabitlikPayiMs` (2 sn) önce sabitti; sonradan kazanılan sabitlik kabul edilmez. Hafif titreşim (0,07 g üzeri) kesintisiz güçleniyorsa, en fazla 6 saniyelik öncülün başlangıcına bakılır. 300 ms boşluk toleransı, güçlü titreşimin 1,5 saniye sürmesi ve oran eşiği korunur. 6 saniye deneysel bir sınırdır; gerçek kayıtlarla doğrulanmalıdır.
4. Yerçekimi medyanı ile son sabit yön arasındaki fark 20 dereceyi aşmadı. Aşılırsa telefon yeniden sabit kalana kadar alarm engellenir. Geçersiz yön vektörü kabul edilmez.
5. Son 3000 ms içinde yerçekimi çıkarılmış anlık titreşim 2 g'yi aşmadı. Tam 2 g engel değildir; 3000 ms sınırı dahildir. Süre dolunca diğer koşullar sağlanıyorsa karar yeniden verilebilir.

Böylece geçmişte tamamlanmış bir sarsıntı, daha sonra oluşan eşik altı hareketle tekrar alarm kararı üretmez.

**Bilinen sınırlar:** Son 3 saniyede sert darbe varsa gerçek bir sarsıntı da geçici olarak engellenebilir; hafif art arda vuruşlar yine yanlış alarma yol açabilir. 0,08 g altındaki sarsıntılar kaçabilir. Eğim kontrolü, yönü fazla değişmeden taşınan telefonu veya kısa süreli eğilmeleri her zaman ayıramaz. Kesintili/çok uzun hafif hareketler ya da STA/LTA oranı 3’e ulaşmayan sarsıntılar kaçabilir. Sunucunun aynı binadan en az iki telefon beklemesi yanlış alarm olasılığını azaltmak içindir. Bu bir deprem benzeri sarsıntı prototipidir; gerçek erken uyarı aracı olarak doğrulanmış değildir.

## A5 eşik seçim deneyi

K1 (Xiaomi 15T Pro) ve K2 (Samsung Galaxy S23 FE) tarafından toplanan 21 kaydın bildirilen sonuçları aşağıdaki tabloda özetlendi. Önerilen değerler deneysel olup gerçek deprem uyarısını doğrulamaz.

### Önerilen değerler

| Ayar | Önceki | Yeni | Neden |
|---|---|---|---|
| `titresimEsigi` | 0,05 g | 0,08 g | Tabla, dokunduktan sonra bir süre 0,05 g civarında salınıyor. Sallamaların ilk 1,5 saniyedeki ortalaması bunun üstünde. |
| `sabitlikEsigi` | 0,02 g | 0,07 g | Lastikli tablada telefon 0,02 g'nin altına her zaman inmiyor. Bu yüzden iki sallama kaçtı. |
| `darbeEsigi` (yeni) | yok | 2 g | Sallamalarda en yüksek titreşim 0,9 g, vurma ve düşürmelerde en az 3 g. |
| `darbeSuresiMs` (yeni) | yok | 3000 ms | Sert bir darbeden sonra 3 saniye alarm verilmez. |
| `oranEsigi` | 3 | 3 | Alarm anında oran 3,9 ile 5,5 arasında. 4 yapınca bir sallama kaçıyor. |
| `enAzSureMs` | 1500 ms | 1500 ms | 1000 ms'de bir vurma yanlış alarm veriyor, 2000 ms'de bir sallama kaçıyor. |
| `enFazlaAci` | 20° | 20° | Masadan alınıp cebe konan telefonu eliyor. Bu kural olmayınca dört yürüme yanlış alarm veriyor. |

### Sonuçlar (K1/K2'nin 21 kayıt deneyi)

"Sakin süre", hareketten önce titreşimin 0,07 g'nin altında kaldığı en uzun süredir. Alarm süresi hareketin başından ölçüldü.

| Kayıt | Sakin süre | En yüksek titreşim | Önceki ayarlar | Yeni ayarlar |
|---|---|---|---|---|
| sallama-01-K1 | 13,9 sn | 0,4 g | 1,5 sn | 1,5 sn |
| sallama-01-K2 | 11,9 sn | 0,4 g | 1,4 sn | 1,6 sn |
| sallama-02-K1 | 12,1 sn | 0,5 g | **kaçtı** | 1,6 sn |
| sallama-04-K1 | 5,4 sn | 0,9 g | **kaçtı** | 1,5 sn |
| sallama-05-K1 | 13,0 sn | 0,7 g | 1,5 sn | 1,5 sn |
| vurma-01-K1 | 12,9 sn | 7,3 g | **yanlış alarm** (1,5 sn) | yok |
| vurma-01-K2 | 11,0 sn | 3,0 g | yok | yok |
| vurma-02-K1 | 10,1 sn | 7,6 g | **yanlış alarm** (1,5 sn) | yok |
| vurma-03-K1 | 12,9 sn | 7,8 g | **yanlış alarm** (2,0 sn) | yok |
| vurma-04-K1 | 14,2 sn | 7,8 g | **yanlış alarm** (1,5 sn) | yok |
| dusurme-01-K1 | 7,0 sn | 9,5 g | yok | yok |
| dusurme-02-K2 | 13,8 sn | 6,4 g | yok | yok |
| dusurme-03-K2 | 12,4 sn | 8,1 g | yok | yok |
| dusurme-04-K2 | 9,0 sn | 5,4 g | yok | yok |
| dusurme-05-K2 | 13,2 sn | 3,8 g | yok | yok |
| yurume-01-K1 | yok, baştan cepte | 1,7 g | yok | yok |
| yurume-02-K1 | 12,8 sn | 2,3 g | yok | yok |
| yurume-03-K2 | 13,1 sn | 1,7 g | yok | yok |
| yurume-04-K2 | 12,5 sn | 1,8 g | yok | yok |
| yurume-05-K2 | 12,9 sn | 1,8 g | yok | yok |
| sabit-01-K2 | 16,9 sn | 0,2 g | yok | yok |

K1/K2'nin bildirdiği deneyde önceki kod 21 kaydın 15'inde, öneri 21'inde de doğru sonuç verdi. Bu sonuçlar eşik seçiminde kullanılan aynı kayıtlar üzerindedir; bağımsız doğrulama değildir. 21 kaydın hepsi repoda ve `npm test` ile kontrol ediliyor. En yüksek titreşim, oran ve süre tablosu `node kayitlari-incele.js` ile yazdırılır. Yeni kayıtlarla deneme A7'de yapılacak.

## Ölçüm biçimi ve testler

Bir ölçüm her yerde aynı biçimdedir: `{ zaman, x, y, z }`. `zaman` milisaniye, `x`, `y`, `z` ise g cinsindendir. Duran telefon yaklaşık 1 g ölçer.

```bash
npm test
```
