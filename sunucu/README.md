# sunucu

Telefonların haberlerini toplayan ve alarm kararını veren sunucu. Node.js, Express, SQLite ve WebSocket kullanır. **Sorumlu: K5, K6**

```bash
npm install
npm start      # http://localhost:3000/saglik
npm run dev    # dosya değişince kendini yeniden başlatır
npm test
```

| Dosya | Görevi | Kart |
|---|---|---|
| `src/index.js` | Sunucuyu başlatır | S1 |
| `src/uygulama.js` | Express uygulaması ve adresler | S1 |
| `src/veritabani.js` | SQLite tabloları | S1 |
| `src/ayarlar.js` | 5 sn, 2 telefon, 15 sn gibi sayılar | S5, S8 |
| `src/rotalar/binalar.js` | Bina kaydı, QR, bekleme süresi ve eşik | S2, S8 |
| `src/rotalar/telefonlar.js` | Telefon kaydı | S3 |
| `src/rotalar/sarsintilar.js` | "Sarsıntı algıladım" mesajı | S4 |
| `src/rotalar/yonetici.js` | Yönetici ekranının verileri | S11 |
| `src/servisler/cokluOnay.js` | Alarm kararı ve tekrar engeli | S5, S8 |
| `src/servisler/canliBaglanti.js` | WebSocket | S6 |
| `src/servisler/pushBildirimi.js` | Android push bildirimi | S7 |
| `src/servisler/ntfyAkisi.js` | BeatList kapalıyken Android'e uyarı (ntfy uygulaması) | S7 |
| `src/servisler/barkBildirimi.js` | BeatList kapalıyken iPhone'a uyarı (Bark uygulaması) | S7 |
| `src/servisler/gecikme.js` | Gecikme hesabı | S10 |
| `src/servisler/demoBinasi.js` | Kodu hep aynı olan demo binası | S12 |
| `src/servisler/uyanikTut.js` | Render'da sunucunun uyumasını önler | S12 |

Sunucu her açıldığında `BEAT26` kodlu **Demo Binası** hazır olur, QR'ı `GET /binalar/BEAT26` cevabındadır. Veritabanı sıfırlansa da kod ve QR değişmez.

Adreslerin ve mesajların biçimi [`dokumanlar/api.md`](../dokumanlar/api.md) dosyasındadır.

SQLite Node.js'in içinde hazır gelir, ayrıca kurulmaz. Sunucu açılırken çıkan "SQLite is an experimental feature" uyarısı hata değildir.

## Yayına alma

Sunucu Render'da yayındadır: https://beatlist.onrender.com/saglik

Render'ı seçme nedenimiz: ücretsiz planı kredi kartı istemiyor, Node.js 24 ve WebSocket destekliyor.

1. [render.com](https://render.com) adresine GitHub hesabıyla gir, **New > Web Service** seç ve `beatlist` deposunu bağla.
2. Ayarları gir:

| Alan | Değer |
|---|---|
| Language | `Node` |
| Branch | `main` |
| Region | `Frankfurt (EU Central)` |
| Root Directory | `sunucu` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | `Free` |
| Environment Variables | `NODE_VERSION` = `24` |

3. **Deploy web service** düğmesine bas, sonra `/saglik` sayfasını aç.

Uygulamada sunucu adresi `https://beatlist.onrender.com` olur, canlı bağlantı `wss://beatlist.onrender.com/canli` adresini kullanır.

**Uygulama kapalıyken uyarı**

- **Android:** Telefona ücretsiz ntfy uygulaması kurulur, sunucu adresi `https://beatlist.onrender.com`, konu `BEAT26` yazılır. Render'da ayar gerekmez.
- **iPhone:** Telefona ücretsiz Bark uygulaması kurulur. Uygulamadaki anahtarlar Render'da **Environment** bölümüne `BARK_ANAHTARLARI` adıyla, virgülle ayrılarak yazılır. Anahtarlar gizlidir, depoya yazılmaz. Yalnızca demo binasının alarmında çalar.

**Dikkat**

- Ücretsiz sunucu 15 dakika kullanılmazsa uyur, açılması yaklaşık bir dakika sürer. Demodan 10 dakika önce `/saglik` sayfasını aç.
- Uyuyunca veya yeni kod yüklenince bütün kayıtlar silinir. Bina yeniden oluşturulur, telefonlar yeniden katılır, bekleme süresi 15 saniyeye, eşik 0,08 g'ye döner. Test sonuçlarını hemen dışarı al.
- Test ve demo sırasında `main` dalına kod birleştirme, sunucu yeniden başlayabilir.
- Yedek plan: sunucu bilgisayarda çalışır, telefonlar aynı telefonun internet paylaşımına bağlanır.
