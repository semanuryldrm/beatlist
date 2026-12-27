# Sunucu ve bildirim

Sunucu, telefonlardan gelen sarsıntı haberlerini toplar, alarm kararını verir ve alarmı aynı binadaki telefonlara ulaştırır. Node.js, Express, SQLite ve WebSocket ile çalışır.

## Sunucunun görevleri

1. **Bina kaydı:** Yönetici bina oluşturur. Sunucu 6 karakterlik bir bina kodu ve bu kodu taşıyan bir QR üretir.
2. **Telefon kaydı:** Sakin, QR'ı okutarak veya kodu yazarak binaya katılır.
3. **Sarsıntı haberi:** Telefon sarsıntı algılayınca sunucuya kısa bir mesaj yollar. Ham sensör verisi gönderilmez.
4. **Alarm kararı:** Sunucu haberleri çoklu onay kuralına göre değerlendirir.
5. **Alarmın iletilmesi:** Alarm, canlı bağlantı ve push bildirimi ile gönderilir.
6. **Kayıt:** Haberler, alarmlar ve telefonların cevapları zamanlarıyla saklanır.

## Veritabanı

| Tablo | İçindeki bilgi |
|---|---|
| `binalar` | Bina adı, bina kodu |
| `telefonlar` | Hangi bina, telefon türü, rol, bildirim adresi, cihaz kimliği |
| `sarsintilar` | Hangi telefon, telefonun ve sunucunun saati |
| `alarmlar` | Hangi bina, ilk ve ikinci haberin zamanı, karar zamanı |
| `alarm_cevaplari` | Alarmın hangi telefonda ne zaman başladığı |

Güvendeyim ek hedefi için ayrılmış `guvendeyim` tablosu henüz kullanılmamaktadır.

## Çoklu onay

Tek telefon düşebilir veya masaya çarpabilir. Bu yüzden alarm için **aynı binadan en az 2 farklı telefonun 5 saniye içinde** haber vermesi gerekir.

- **Alarm başlar:** Telefon 1 haber verir, 2 saniye sonra aynı binadaki Telefon 2 de haber verir.
- **Alarm başlamaz:** Telefon 1 arka arkaya iki kez haber verir, başka telefondan haber gelmez.

Alarmdan sonra **1 dakika** boyunca aynı bina için yeni alarm başlatılmaz. Bu sürede gelen haberler yine kaydedilir. Engel diğer binaları etkilemez.

## Alarmın telefona ulaşması

Alarm iki yoldan gönderilir. Canlı bağlantıda uygulama sunucuya sürekli bağlı kalır ve alarmı doğrudan alır. Push bildirimi ise Expo ve Google üzerinden gider, bu yüzden uygulama kapalıyken de ulaşabilir.

| Durum | Android | iPhone |
|---|---|---|
| Uygulama açık | Canlı bağlantı ve push | Canlı bağlantı |
| Uygulama kapalı veya arka planda | Push | Uyarı gelmez |

Android'de aynı alarm iki yoldan da gelebilir. Her alarmın bir numarası vardır, uygulama aynı numara için alarm ekranını yalnızca bir kez açar.

## Gecikmenin ölçülmesi

Telefon alarmı başlatınca sunucuya "alarm başladı" cevabı yollar. Gecikme, bu cevabın geldiği an ile sarsıntı haberinin geldiği an arasındaki süredir. İki zaman da sunucunun saatiyle alınır, çünkü telefonların saatleri birbirinden farklı olabilir.

Süre hem ilk hem ikinci haberden itibaren hesaplanır. Cevabın sunucuya dönüş süresi de ölçüme dahildir.

Ölçüm, haber sunucuya geldiği anda başlar. Telefonun sarsıntıyı algılaması için geçen süre buna dahil değildir. Bu süre yaklaşık 1,5 saniyedir, çünkü masaya vurma ve telefonu elden alma yanlış alarm vermesin diye titreşimin en az 1,5 saniye sürmesi beklenir. Kullanıcının hissettiği toplam süre bu yüzden ölçülen gecikmeden daha uzundur. 1,5 saniyelik değer, deprem tablasında telefonla alınan tek bir sallama kaydı bilgisayarda çalıştırılarak ölçülmüştür, tabla testlerinden sonra güncellenecektir.

**Ölçülen değer (ilk deneme, 27 Aralık):** Üç telefonla yapılan denemede sunucu 18 alarm kararı verdi, 13'ünde en az bir telefonda alarm başladı. Cevap gelen 36 ölçümde ortalama gecikme ikinci haberden itibaren 0,19 saniye (en az 0,12, en çok 0,68), ilk haberden itibaren 0,95 saniyedir. Art arda 5 alarmda hiçbir telefondan cevap gelmedi. Olası neden, boşta kalan canlı bağlantının kopmasıdır. Bu değerler 2. tur sonuçlarıyla güncellenecektir.

## Yapılan testler

Sunucunun 23 otomatik testi geçmiştir. Testlerde çoklu onay, 5 saniye sınırı, 1 dakika engeli, alarmın yalnızca kendi binasına gitmesi, kopan telefonun yeniden bağlanması, aynı cihazın iki kez kaydolmaması, tanınmayan telefona hata yollanması, demo binası ve sunucunun uyanık tutulması denenmiştir. Push bildiriminin gerçek telefona ulaşması henüz denenmemiştir.

## Sınırlar

- Telefonların ve sunucunun internete bağlı olması gerekir.
- iPhone'da uyarı için uygulama ekranda açık olmalıdır.
- Push bildiriminin ulaşma süresi Expo ve Google'a bağlıdır, garanti edilemez.
- Sunucuya gelen isteklerde kimlik kontrolü yoktur. Sunucunun adresini ve bir telefonun numarasını bilen biri, o telefon adına haber yollayabilir. Gerçek kullanımdan önce kimlik doğrulama eklenmelidir.
- Çoklu onay için binada uygulaması açık ve sabit duran en az iki telefon bulunmalıdır.
