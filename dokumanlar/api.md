# Uygulama ile sunucu nasıl konuşur?

Mobil ve sunucu ekibi aynı anda çalışabilsin diye adresleri ve mesajları baştan yazdık. Bu bir başlangıç önerisidir. Değiştirmek gerekirse K5, K6, K7 ve K8 birlikte karar verir ve bu dosyayı günceller.

- Bütün veriler JSON biçimindedir.
- Bütün zamanlar milisaniyedir (`Date.now()`).
- Hata olursa cevap `{ "hata": "açıklama" }` olur.

## İstekler

| İstek | Gönderilen | Cevap | Kart |
|---|---|---|---|
| `GET /saglik` | – | `{ durum, zaman }` | hazır |
| `POST /binalar` | `{ ad }` | `201 { id, ad, kod, alarmBeklemeSn, esikG, ayarZamani, qr }` | S2 |
| `GET /binalar/:kod` | – | `{ id, ad, kod, alarmBeklemeSn, esikG, ayarZamani, qr }`, yoksa `404` | S2 |
| `PATCH /binalar/:kod` | `{ alarmBeklemeSn, esikG }`, ikisi birden ya da biri | güncel bina `{ id, ad, kod, alarmBeklemeSn, esikG, ayarZamani, qr }`, geçersiz değerde `400` | S8 |
| `POST /telefonlar` | `{ binaKodu, tur, rol, bildirimAdresi, cihazId }` | `201 { id, binaId, binaAdi }`, cihaz kayıtlıysa `200` | S3 |
| `POST /sarsintilar` | `{ telefonId, telefonZamani }` | `201 { id, alarm }` | S4, S5 |
| `GET /binalar/:kod/telefonlar` | – | `[{ id, tur, rol, bagli }]` | S11 |
| `GET /binalar/:kod/alarmlar` | – | `[{ id, kararZamani, gecikmeler }]` | S11 |

- `qr`: bina kodunu taşıyan resim (`data:image/png;base64,...`), uygulamada doğrudan `<Image>` ile gösterilir.
- `alarmBeklemeSn`: alarmdan sonra o binada kaç saniye yeni alarm başlamayacağı. 10 ile 60 arasında tam sayı, başta 15.
- `esikG`: telefonların kullandığı titreşim eşiği (g). 0,07 ile 0,30 arasında, başta 0,08. 0,07'nin altında telefon zaten sabit sayılır.
- `ayarZamani`: ayarın son değiştiği an, her değişiklikte büyür. Hiç değişmediyse binanın oluşturulma zamanıdır. Telefon aynı bina için elindekinden küçük `ayarZamani` ile gelen ayarı kullanmaz, çünkü o geç kalmış eski bir cevaptır.
- `alarmBeklemeSn` ve `esikG` bütün bina için geçerlidir. Render'da sunucu yeniden başlayınca kayıtlar silinir, ikisi de baştaki değere döner.
- `tur`: `android` veya `ios`. `rol`: `sakin` veya `yonetici`.
- `bildirimAdresi`: yalnızca Android'de doludur, iPhone'da `null` gönderilir.
- `cihazId`: isteğe bağlı. Uygulama ilk açılışta rastgele bir yazı üretip telefonda saklar ve hep aynısını yollar. Böylece aynı telefon yeniden katılınca ikinci kez kaydolmaz, `id` aynı kalır. Bina değiştiyse uygulama `baglan` mesajını yeniden yollar.
- `alarm`: bu haberle alarm başladıysa `true`.
- `gecikmeler`: `[{ telefonId, ilkHaberden, ikinciHaberden }]`, milisaniye. Cevap yollamayan telefonda ikisi de `null` olur, ekranda "cevap yok" yazılır.

## Canlı bağlantı

Adres: `ws://sunucu-adresi/canli`

| Yön | Mesaj | Ne zaman? | Kart |
|---|---|---|---|
| Sunucu → telefon | `{ tip: "merhaba" }` | Bağlantı açılınca | hazır |
| Telefon → sunucu | `{ tip: "baglan", telefonId, cihazId }`, `cihazId` isteğe bağlı | Bağlantı açılınca ve her yeniden bağlanmada | S6, M7 |
| Sunucu → telefon | `{ tip: "hata", hata }` | `baglan` ile gelen telefon kayıtlı değilse. Bu telefona alarm gelmez, uygulama yeniden kaydolmalıdır | S6, M7 |
| Sunucu → telefon | `{ tip: "yokla" }` | 20 saniyede bir. 50 saniye hiç mesaj gelmezse uygulama yeniden bağlanır | S6, M7 |
| Sunucu → telefon | `{ tip: "ayar", binaKodu, esikG, alarmBeklemeSn, ayarZamani }` | `baglan` kabul edilince ve yönetici ayarı değiştirince | S8 |
| Sunucu → telefon | `{ tip: "alarm", alarmId, kararZamani }` | Alarm kararı çıkınca | S6, M7 |
| Telefon → sunucu | `{ tip: "alarm-basladi", alarmId }` | Alarm çalmaya başlayınca | S10, M7 |
| Telefon → sunucu | `{ tip: "guvendeyim", alarmId }` | Düğmeye basılınca (ek hedef) | M12 |

## Gecikme

Bütün zamanlar sunucunun saatiyle tutulur, çünkü telefonların saatleri birbirinden farklı olabilir. Gecikme, `alarm-basladi` cevabının sunucuya geldiği an ile haberin geldiği an arasındaki süredir. 3 saniyelik hedefin ilk telefondan mı ikinci telefondan mı sayılacağına takım karar verecek, o yüzden ikisini de hesaplıyoruz.

## Uygulama kapalıyken

Alarm kararı çıkınca canlı bağlantıyla birlikte iki yoldan daha yollanır. Aynı alarm iki yoldan gelirse `kararZamani` ile ayırt edilir, ekran bir kez açılır.

| Telefon | Yol | Gönderilen |
|---|---|---|
| Android | Expo Push, Firebase | `data: { alarmId, kararZamani }`. Başlık ve metin yok, bildirimi uygulamanın kendisi gösterir |
| iPhone | ntfy.sh | `DEPREM UYARISI`, konu `NTFY_KONU-BİNAKODU`. Ayar boşsa yollanmaz |
