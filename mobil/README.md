# mobil

BeatList'in Android ve iPhone uygulaması. Expo SDK 58 (React Native) kullanır. **Sorumlu: K7, K8**

```bash
npm install
npm start      # çıkan QR kodu Expo Go ile okut
```

Sunucuya bağlanmak için `.env.example` dosyasını `.env` adıyla kopyala ve bilgisayarının IP adresini yaz.

`npm test` alarm videosunun yedeğe geçişini ve ortak ayarların sırasını dener.

`app/` klasöründeki her dosya bir ekrandır.

| Dosya | Görevi | Kart |
|---|---|---|
| `app/index.js` | Giriş ekranı ve bildirim izni | M2 |
| `app/binaya-katil.js` | QR okutma veya kod yazma | M4 |
| `app/ana-ekran.js` | Durum bilgisi ve canlı grafik | M5 |
| `app/alarm.js` | Alarm ekranı | M6 |
| `app/test-modu.js` | Sensör kaydı | M8 |
| `app/yonetici.js` | Yönetici ekranları | M10 |
| `src/sunucu.js` | Sunucuya istek atar | M4 |
| `src/canliBaglanti.js` | WebSocket | M3, M7 |
| `src/bildirim.js` | Bildirim izni ve yerel bildirim | M2, M3 |
| `src/depremAlarmi.js` | Uygulama kapalıyken gelen alarm, Android koduna bağlanır | M7, M9 |
| `modules/deprem-alarmi/` | Kilitli ekranda alarmı tam ekran açan Android kodu (Kotlin) | M9 |
| `app.config.js` | Firebase dosyası varsa APK'ya ekler | M9 |
| `src/bina.js` | Katılım bilgisini ve cihaz kimliğini telefonda saklar | M4 |
| `src/katilim.js` | Binaya katılır, sunucu telefonu unutursa yeniden katılır | M4, M7 |
| `src/alarmYerleri.js` | Alarm ekranında dönen yerlerin yazıları ve resimleri | M6 |
| `src/sahneSaati.js` | Alarm videosu durursa resimlere kaldığı yerden geçer | M6 |
| `src/sesAyari.js` | Video açılınca iPhone'un sessiz ayarını korur | M6 |
| `src/kayit.js` | Hareket kaydını CSV dosyasına yazar | M8 |
| `src/binaAyari.js` | Binanın ortak eşiği ve bekleme süresi, yönetici değiştirir | M10, M11 |
| `src/ayarDeposu.js` | Geç kalan cevabın yeni ayarı ezmesini önler | M10, M11 |
| `src/algilama.js` | İvmeölçeri `algilama/` koduna bağlar | M11 |

## Uygulama kapalıyken alarm

- **Android:** Sunucu alarmı Firebase üzerinden yollar, `modules/deprem-alarmi` karşılar. Ekran kilitliyse alarm ekranı tam ekran açılır, telefon kullanılıyorsa üstten bildirim çıkar, dokununca açılır. Bunun için `google-services.json` dosyası `mobil/` klasöründe olmalı ve gizli Firebase anahtarı Expo hesabına yüklenmiş olmalı. Dosya yokken de APK derlenir, yalnızca kapalıyken alarm gelmez.
- **iPhone:** Bildirim ntfy uygulamasından gelir, ayarı sunucudadır (`sunucu/README.md`).
- Uygulama "Zorla durdur" ile durdurulduysa Android hiçbir bildirimi iletmez.
- Kapalı telefon yalnızca alarm alır, sarsıntı ölçmez. Alarm için en az iki telefonda uygulama açık olmalı.

Paketlerin hepsi kurulu gelir. Yeni paket gerekirse `npm install` yerine `npx expo install paket-adi` kullan, SDK 58'e uyan sürümü seçer.
