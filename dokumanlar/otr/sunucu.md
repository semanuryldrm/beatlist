# Sunucu ve bildirim

Sunucu, telefonlardan gelen sarsıntı haberlerini toplar, alarm kararını verir ve alarmı aynı binadaki telefonlara ulaştırır. Node.js, Express, SQLite ve WebSocket ile çalışır.

## Sunucunun görevleri

1. **Bina kaydı:** Yönetici bina oluşturur. Sunucu 6 karakterlik bir bina kodu ve bu kodu taşıyan bir QR üretir.
2. **Telefon kaydı:** Sakin, QR'ı okutarak veya kodu yazarak binaya katılır.
3. **Sarsıntı haberi:** Telefon sarsıntı algılayınca sunucuya kısa bir mesaj yollar. Ham sensör verisi gönderilmez.
4. **Alarm kararı:** Sunucu haberleri çoklu onay kuralına göre değerlendirir.
5. **Alarmın iletilmesi:** Alarm, canlı bağlantı, ntfy, Bark ve push bildirimi ile gönderilir.
6. **Kayıt:** Haberler, alarmlar ve telefonların cevapları zamanlarıyla saklanır.

## Veritabanı

| Tablo | İçindeki bilgi |
|---|---|
| `binalar` | Bina adı, bina kodu, alarm bekleme süresi, titreşim eşiği |
| `telefonlar` | Hangi bina, telefon türü, rol, bildirim adresi, cihaz kimliği |
| `sarsintilar` | Hangi telefon, telefonun ve sunucunun saati |
| `alarmlar` | Hangi bina, ilk ve ikinci haberin zamanı, karar zamanı |
| `alarm_cevaplari` | Alarmın hangi telefonda ne zaman başladığı |

Güvendeyim ek hedefi için ayrılmış `guvendeyim` tablosu henüz kullanılmamaktadır.

## Çoklu onay

Tek telefon düşebilir veya masaya çarpabilir. Bu yüzden alarm için **aynı binadan en az 2 farklı telefonun 5 saniye içinde** haber vermesi gerekir.

- **Alarm başlar:** Telefon 1 haber verir, 2 saniye sonra aynı binadaki Telefon 2 de haber verir.
- **Alarm başlamaz:** Telefon 1 arka arkaya iki kez haber verir, başka telefondan haber gelmez.

Alarmdan sonra **15 saniye** boyunca aynı bina için yeni alarm başlatılmaz. Bu sürede gelen haberler yine kaydedilir. Engel diğer binaları etkilemez. Yönetici bu süreyi 10 ile 60 saniye arasında, telefonların titreşim eşiğini 0,07 ile 0,30 g arasında değiştirebilir. Eşik başta 0,08 g'dir. Yeni değerler binadaki telefonlara canlı bağlantıyla gönderilir.

## Alarmın telefona ulaşması

Uygulama açıkken alarm canlı bağlantıdan gelir. Uygulama sunucuya sürekli bağlı kalır ve alarmı doğrudan alır. Bağlantı boş kalıp kopmasın diye sunucu 20 saniyede bir kısa bir mesaj yollar.

Uygulama kapalıyken uyarı için telefona ücretsiz bir yardımcı uygulama kurulur. Android'de ntfy sunucumuza bağlı kalır ve alarmı doğrudan alır. iPhone'da sunucu, uyarıyı Bark üzerinden yollar. Bark şu an yalnızca demo binasında kullanılır.

Android için Expo ve Google üzerinden giden push bildiriminin sunucu kodu da hazırdır, uygulama tarafı henüz tamamlanmamıştır.

| Durum | Android | iPhone |
|---|---|---|
| Uygulama açık | Canlı bağlantı | Canlı bağlantı |
| Uygulama kapalı veya arka planda | ntfy uygulaması | Bark uygulaması, demo binasında |

Uygulaması açık olan telefonda yardımcı uygulama da varsa iki uyarı birlikte gelebilir. Her alarmın bir numarası vardır, uygulamamız aynı numara için alarm ekranını yalnızca bir kez açar. Yardımcı uygulamalar yalnızca uyarı verir, sarsıntı ölçmez.

## Gecikmenin ölçülmesi

Telefon alarmı başlatınca sunucuya "alarm başladı" cevabı yollar. Gecikme, bu cevabın geldiği an ile sarsıntı haberinin geldiği an arasındaki süredir. İki zaman da sunucunun saatiyle alınır, çünkü telefonların saatleri birbirinden farklı olabilir.

Süre hem ilk hem ikinci haberden itibaren hesaplanır. Cevabın sunucuya dönüş süresi de ölçüme dahildir.

Ölçüm, haber sunucuya geldiği anda başlar. Telefonun sarsıntıyı algılaması için geçen süre buna dahil değildir. Bu süre yaklaşık 1,5 saniyedir, çünkü masaya vurma ve telefonu elden alma yanlış alarm vermesin diye titreşimin en az 1,5 saniye sürmesi beklenir. Kullanıcının hissettiği toplam süre bu yüzden ölçülen gecikmeden daha uzundur. 1,5 saniyelik değer, deprem tablasında telefonla alınan tek bir sallama kaydı bilgisayarda çalıştırılarak ölçülmüştür.

**Test sonucu:** Güçlü sallama denemelerinin sunucu kayıtlarına göre, ilk haberden alarmın başlamasına kadar geçen süre 1. turda ortalama 0,90 saniye, 2. turda ortalama 1,24 saniyedir. İki değer de 3 saniyelik hedefin altındadır.

**İlk deneme (27 Aralık):** Üç telefonla yapılan denemede sunucu 18 alarm kararı verdi, 13'ünde en az bir telefonda alarm başladı. Cevap gelen 36 ölçümde ortalama gecikme ikinci haberden itibaren 0,19 saniye (en az 0,12, en çok 0,68), ilk haberden itibaren 0,95 saniyedir. Art arda 5 alarmda hiçbir telefondan cevap gelmedi. Olası neden, boşta kalan canlı bağlantının kopmasıdır. Bunun için 28 Aralık'ta sunucuya düzenli mesaj eklenmiştir.

## Yapılan testler

Sunucunun 33 otomatik testi geçmiştir. Testlerde çoklu onay, 5 saniye sınırı, alarmdan sonraki bekleme süresi, yönetici ayarları, alarmın yalnızca kendi binasına gitmesi, kopan telefonun yeniden bağlanması, aynı cihazın iki kez kaydolmaması, tanınmayan telefona hata yollanması, demo binası, sunucunun uyanık tutulması, bağlantının düzenli mesajla açık tutulması ve yardımcı uygulamalara uyarı gönderilmesi denenmiştir. Uygulama kapalıyken ntfy uyarısının kilitli bir Android telefona ulaştığı 28 Aralık'ta görülmüştür. iPhone'daki Bark uyarısı ve push bildirimi gerçek telefonda henüz doğrulanmamıştır.

## Sınırlar

- Telefonların ve sunucunun internete bağlı olması gerekir.
- Uygulama kapalıyken uyarı için telefonda ntfy veya Bark kurulu olmalıdır.
- Bark ve push bildirimlerinin ulaşma süresi dış hizmetlere bağlıdır, garanti edilemez.
- Yönetici ayarları şifre istemez. Bina kodunu bilen biri bekleme süresini ve eşiği değiştirebilir. Gerçek kullanımdan önce yönetici yetkisi eklenmelidir.
- Sunucuya gelen isteklerde kimlik kontrolü yoktur. Sunucunun adresini ve bir telefonun numarasını bilen biri, o telefon adına haber yollayabilir. Gerçek kullanımdan önce kimlik doğrulama eklenmelidir.
- Çoklu onay için binada uygulaması açık ve sabit duran en az iki telefon bulunmalıdır.
