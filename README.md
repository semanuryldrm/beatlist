# BeatList

**Deprem sırasında bina sakinleri nasıl uyarılır?**

BeatList, telefonların kendi ivmeölçeriyle sarsıntıyı algılayan ve aynı binadaki herkese alarm gönderen bir mobil uygulamadır. Bitlis Eren Üniversitesi Millî Teknoloji Atölyesi'ndeki Teknoloji Yarışmaları Ar-Ge Kampı'nda (Aralık 2026) Takım 2 olarak geliştiriyoruz.

> Bu bir kamp prototipidir. Depremi önceden tahmin etmez ve AFAD uyarılarının yerine geçmez.

## Nasıl çalışıyor?

1. Telefon masada sabit dururken uygulama ivmeölçeri okur.
2. Deprem benzeri bir sarsıntı görürse sunucuya haber verir.
3. Aynı binadan **en az 2 farklı telefon 5 saniye içinde** haber verirse sunucu alarm kararı alır.
4. Uygulaması açık bütün telefonlarda alarm çalar, "Çök, kapan, tutun" ekranı açılır. Android telefonlara ayrıca push bildirimi gider.

**Hedefimiz:** uygulaması açık bütün telefonlarda 3 saniye içinde alarm.

## Klasörler

| Klasör | İçinde ne var? | Sorumlu |
|---|---|---|
| [`mobil/`](mobil) | Expo (React Native) uygulaması | K7, K8 |
| [`sunucu/`](sunucu) | Node.js sunucusu ve SQLite veritabanı | K5, K6 |
| [`algilama/`](algilama) | Sarsıntı algılama kodu, eşikler ve kayıtlar | K1, K2 |
| [`dokumanlar/`](dokumanlar) | Raporlar, test sonuçları, sunum, gelişim defteri | K2, K3, K4 |

Depoda şu an açılıp çalışan **boş iskelet** var. Dosyalardaki `YAPILACAK` notları o işin hangi kartta yapılacağını gösterir.

## Kurulum

Önce bilgisayara şunları kur:

- [Node.js 24 LTS](https://nodejs.org) (en az 22.13)
- [Git](https://git-scm.com)
- Telefona **Expo Go** (App Store veya Google Play)

Sonra depoyu indir:

```bash
git clone https://github.com/semanuryldrm/beatlist.git
cd beatlist
```

### Sunucuyu çalıştır

```bash
cd sunucu
npm install
npm start
```

Tarayıcıda <http://localhost:3000/saglik> adresini aç. `"durum":"çalışıyor"` yazısını görüyorsan sunucu hazırdır.

### Uygulamayı çalıştır

Yeni bir terminalde:

```bash
cd mobil
npm install
npm start
```

Terminalde çıkan QR kodu Android'de Expo Go ile, iPhone'da kamerayla okut. Telefon ve bilgisayar aynı Wi-Fi'da olmalı. Bağlanmazsa `npx expo start --tunnel` ile dene.

Uygulamanın sunucuyu bulması için `mobil/.env.example` dosyasını `mobil/.env` adıyla kopyala ve içine bilgisayarının yerel IP adresini yazın.

### Testleri çalıştır

```bash
cd algilama && npm test
cd sunucu && npm test
```

## Çalışma kuralları

1. **main'e doğrudan kod atılmaz.** Her iş kendi dalında yapılır ve PR ile eklenir.
2. Her işin bir kartı vardır. İşe başlayınca kartını **Yapılıyor** sütununa taşı.
3. Dal adı kartta hazır yazar, ör. `mobil/alarm-ekrani`.
4. PR'ı önce alt ekipteki eşin kontrol eder. **Son onayı K1 veya K2 verir ve main'e birleştirir.**
5. PR birleşince kart **Bitti** olur.
6. Şifre, anahtar ve `.env` dosyası depoya yüklenmez.
7. Kodda ve belgelerde gerçek isim yerine K1–K8 kodları kullanılır.
8. Expo sürümü **SDK 58**'dir, kamp boyunca yükseltilmez. Mağazadaki Expo Go bu sürümü açar.

### Bir işi baştan sona yapmak

```bash
git switch main
git pull
git switch -c mobil/alarm-ekrani      # karttaki dal adı

# ... işini yap, dene ...

git add .
git commit -m "Alarm ekranı eklendi"
git push -u origin mobil/alarm-ekrani
```

Sonra GitHub'da **Compare & pull request** düğmesine bas ve şablonu doldur.

## Takım

| Alt ekip | Üyeler |
|---|---|
| Algılama | K1 (Takım Kaptanı), K2 (Dokümantasyon) |
| Sunucu ve bildirim | K5, K6 |
| Mobil uygulama | K7, K8 |
| Rapor, sunum ve test | K3 (Sunum), K4 |
