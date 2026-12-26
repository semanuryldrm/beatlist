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
| `src/ayarlar.js` | 5 sn, 2 telefon, 1 dk gibi sayılar | S5, S8 |
| `src/rotalar/binalar.js` | Bina kaydı ve QR | S2 |
| `src/rotalar/telefonlar.js` | Telefon kaydı | S3 |
| `src/rotalar/sarsintilar.js` | "Sarsıntı algıladım" mesajı | S4 |
| `src/rotalar/yonetici.js` | Yönetici ekranının verileri | S11 |
| `src/servisler/cokluOnay.js` | Alarm kararı ve tekrar engeli | S5, S8 |
| `src/servisler/canliBaglanti.js` | WebSocket | S6 |
| `src/servisler/pushBildirimi.js` | Android push bildirimi | S7 |
| `src/servisler/gecikme.js` | Gecikme hesabı | S10 |
| `src/servisler/demoBinasi.js` | Kodu hep aynı olan demo binası | S12 |
| `src/servisler/uyanikTut.js` | Render'da sunucunun uyumasını önler | S12 |

Sunucu her açıldığında `BEAT26` kodlu **Demo Binası** hazır olur, QR'ı `GET /binalar/BEAT26` cevabındadır. Veritabanı sıfırlansa da kod ve QR değişmez.

Adreslerin ve mesajların biçimi [`dokumanlar/api.md`](../dokumanlar/api.md) dosyasındadır.

SQLite Node.js'in içinde hazır gelir, ayrıca kurulmaz. Sunucu açılırken çıkan "SQLite is an experimental feature" uyarısı hata değildir.
