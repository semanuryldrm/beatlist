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
| `src/bina.js` | Katılım bilgisini ve cihaz kimliğini telefonda saklar | M4 |
| `src/katilim.js` | Binaya katılır, sunucu telefonu unutursa yeniden katılır | M4, M7 |
| `src/alarmYerleri.js` | Alarm ekranında dönen yerlerin yazıları ve resimleri | M6 |
| `src/sahneSaati.js` | Alarm videosu durursa resimlere kaldığı yerden geçer | M6 |
| `src/sesAyari.js` | Video açılınca iPhone'un sessiz ayarını korur | M6 |
| `src/kayit.js` | Hareket kaydını CSV dosyasına yazar | M8 |
| `src/binaAyari.js` | Binanın ortak eşiği ve bekleme süresi, yönetici değiştirir | M10, M11 |
| `src/ayarDeposu.js` | Geç kalan cevabın yeni ayarı ezmesini önler | M10, M11 |
| `src/algilama.js` | İvmeölçeri `algilama/` koduna bağlar | M11 |
| `src/kapaliykenDinleme.js` | Uygulama kapalıyken ölçen Android koduna bağlar | M11 |
| `modules/kapaliyken-dinleme/` | Uygulama kapalıyken ölçen Android kodu (Kotlin) | M11 |

Paketlerin hepsi kurulu gelir. Yeni paket gerekirse `npm install` yerine `npx expo install paket-adi` kullan, SDK 58'e uyan sürümü seçer.

## Uygulama kapalıyken dinleme (yalnızca Android)

Giriş ekranındaki **Kapalıyken de dinle** düğmesi açar, aynı düğme durdurur. Uygulama arkadayken ya da ekran kilitliyken telefon ölçmeyi sürdürür ve sarsıntıyı sunucuya haber verir. Üstte "BeatList dinliyor" bildirimi durur. Uygulama öndeyken bu kod ölçmez, ana ekran eskisi gibi ölçer.

- iPhone'da ve Expo Go'da düğme görünmez, APK gerekir.
- Bu kod yalnızca haber verir. Kapalı telefonu ntfy çaldırır, bkz. `sunucu/README.md`.
- Telefon yeniden başlarsa ya da uygulama ayarlardan zorla durdurulursa BeatList'i bir kez açmak gerekir.
- `Algilayici.kt`, `algilama/src` kodunun aynısıdır. Orada bir adım değişirse burada da değişmeli. Eşikler ve süreler `algilama/src/ayarlar.js` dosyasından gelir, onlar için bir şey yapmak gerekmez.

Telefondaki BeatList'e dokunmadan denemek için ayrı adla APK çıkar, "BeatList Deneme" olarak yanına kurulur:

```bash
npx eas-cli@latest build -p android --profile deneme
```
