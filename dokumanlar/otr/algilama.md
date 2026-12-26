# Algılama yöntemi

> Taslak — A9 (#45). Yöntem mevcut uygulama koduna göre hazırlanmıştır. A7 (#40) deprem tablası kalibrasyonu tamamlandığında son eşik tablosu, grafikler ve test sonuçları eklenecektir.

## Amaç ve yaklaşım

BeatList, ayrı bir sensör modülü yerine akıllı telefonun üç eksenli ivmeölçerini kullanarak deprem benzeri sarsıntıları tespit etmeyi amaçlar. Algılayıcı, herhangi bir hareketi doğrudan deprem olarak kabul etmez. Telefonun olay öncesinde sabit olması, titreşimin büyüklüğü, arka plan hareketine göre artışı ve devam süresi birlikte değerlendirilir. Algılama yerel olarak telefonda yapılır; sunucuya aday sarsıntı haberi iletilir. Bu yöntem bir prototiptir ve gerçek deprem erken uyarı sistemi olarak doğrulanmış değildir.

## Algılama adımları

### 1. Sabitlik kontrolü

Telefonun sabit bir yüzey üzerinde bulunması ön koşuldur. Yerçekimi etkisi çıkarıldıktan sonra son üç saniyelik pencere içindeki bütün titreşim örnekleri sabitlik eşiğinin altında ise telefon sabit kabul edilir. Son sabit zaman ve o andaki yerçekimi yönü saklanır. Hareket başladığında telefon artık sabit görünmeyeceği için karar, sarsıntının hemen öncesindeki sabitlik durumuna göre verilir. Hafif başlayıp kesintisiz olarak güçlenen titreşimlerde öncül hareketin başlangıcındaki sabitliğe de bakılır; bu istisna güçlü titreşimin süre ve oran koşullarını kaldırmaz.

### 2. İvme verisinin alınması (50 Hz)

Mobil uygulama ivmeölçerden nominal olarak saniyede 50 ölçüm, yani 20 ms aralıkla üç eksenli (x, y, z) ivme verisi alır. Ölçümler g birimindedir; zaman bilgisi milisaniye cinsinden tutulur. Sensörün gerçek örnekleme aralığı değişebileceğinden hareketli pencereler örnek sayısına değil zaman damgalarına göre oluşturulur. Geçersiz ölçüm, geriye giden zaman ya da belirlenen toleransı aşan sensör kesintisi geçmişi sıfırlar. Aynı milisaniyede gelen geçerli ölçümler kabul edilir.

### 3. Yerçekimi bileşeninin çıkarılması

Hareketsiz telefonda ham ivme vektörünün büyüklüğü yaklaşık 1 g'dir. Dinamik hareketi ayırmak için son bir saniyedeki ölçümlerin her eksende ortanca değeri alınarak yerçekimi vektörü (gx, gy, gz) yaklaşık olarak hesaplanır. Kısa darbelerin ortalama üzerindeki etkisini azaltmak için ortanca kullanılmıştır. Her yeni ölçümde bu vektör ham ölçümden çıkarılır; kalan üç eksenli ivmenin Öklid normu titreşim büyüklüğü olarak kullanılır:

**v(t) = √[(x − gx)² + (y − gy)² + (z − gz)²]** (g)

Bu işlem yatay ve dikey hareketleri aynı büyüklük üzerinden değerlendirmeye imkân verir. Yerçekimi tahmininin son sabit yönle yaptığı açı ayrıca izlenir; belirgin yön değişiminde telefon tekrar sabit kalana kadar alarm kararı engellenir.

### 4. STA/LTA oranı

Kısa zaman ortalaması (STA), son bir saniyenin; uzun zaman ortalaması (LTA), son on saniyenin titreşim büyüklüğü ortalamasıdır. Oran, mevcut hareketin yakın geçmişteki arka plan titreşimine göre ne kadar arttığını gösterir:

**R(t) = STA(t) / max(LTA(t), ε)**

ε, LTA sıfıra yaklaştığında sıfıra bölmeyi engelleyen küçük pozitif değerdir. LTA penceresi dolmadan oran hesaplanmaz ve aday sarsıntı kararı verilmez. Tek başına yüksek STA/LTA oranı yeterli değildir; kısa bir darbe de oranı geçici olarak yükseltebilir.

### 5. Titreşim süre ve darbe kontrolü

Titreşim eşiğini aşan ölçümlerin başlangıç ve bitiş zamanları bulunur. Belirlenen kısa boşluk toleransı içindeki eşik altı örnekler aynı olayın devamı sayılır; daha uzun bir boşluk yeni bir olay başlatır. Minimum süre doğrudan titreşim üzerinden kontrol edilir, STA/LTA oranından ölçülmez. Son eşik aşımının güncel olması da aranır; böylece eski bir sarsıntı yeni, eşik altı hareketle yeniden karar üretemez.

Yakın geçmişte sert bir darbe bulunuyorsa (örneğin düşürme veya masaya vurma), aday alarm engellenir. Sabitlik, eğim, sert darbe, titreşim süresi ve STA/LTA koşulları birlikte sağlandığında algılayıcı sarsıntı kararı döndürür.

### 6. Sunucuya haber verme

Mobil uygulama tek bir algılayıcı örneği oluşturur; her sensör ölçümünü bu örneğe aktarır. Çıktıda sabitlik durumu, titreşim büyüklüğü, STA/LTA oranı ve sarsıntı kararı bulunur. Sarsıntı kararı ilk kez doğru olduğunda sunucuya haber verilmesi hedeflenir. Aynı olayın tekrar bildirilmesini önleme mobil entegrasyon kapsamında tamamlanacaktır. Sunucu, aynı binadan gelen farklı kayıtlı telefonların haberlerini belirlenen zaman penceresi içinde değerlendirir; tek telefonun haberi ortak alarma tek başına yeterli değildir.

## Eşik seçimi ve deneysel değerlendirme

A4/A5 kapsamında sallama, masaya vurma, telefonu düşürme ve telefonu alıp yürüme kayıtları (ayrıca sabit kontrol kaydı) kullanılmıştır. Sallama kayıtlarında hedef, sürekli hareketi yakalamak; diğer hareketlerde yanlış alarmı engellemektir. İlk denemelerde ardışık vuruşların süre koşulunu karşılaması ve hafif öncül titreşimin telefonu sabitlik dışına çıkarması gözlenmiştir. Bu nedenle sabitlik ve titreşim eşikleri yeniden değerlendirilmiş; sert darbe engeli ile yön değişimi kontrolü kullanılmıştır.

- Sallama: Süre, oran ve öncesindeki sabitliğin birlikte değerlendirilmesi.
- Vurma: Kısa darbelerin veya ardışık sert darbelerin alarmdan ayrılması.
- Düşürme: Sert darbe ve yön değişimiyle yanlış alarmın azaltılması.
- Yürüme: Öncesinde sabitlik ve yön değişiminin değerlendirilmesi.

**Grafikler (A7 sonrası):** Gerçek kayıtlardan bir sallama ve bir vurma örneğinin zaman (s)–titreşim (g) grafikleri, eşik çizgileri ve karar anları ile eklenecektir. Kullanılan CSV ve cihaz kodu şekil altında belirtilecektir. Ölçüm olmayan temsilî şekiller gerçek veri olarak sunulmayacaktır.

**Son eşik tablosu:** A7 kalibrasyonu sonrası algilama/src/ayarlar.js ile birebir uyumlu değerler, birimleri ve seçim gerekçeleri eklenecektir. Tablo; sabitlik, titreşim, STA/LTA, minimum süre, eğim, darbe ve ilgili zaman pencerelerini içerecektir.

**Test sonuçları:** A7 kayıtları ve npm test çıktısı tamamlandıktan sonra hareket türlerine göre doğru/yanlış alarm sayıları ve algılama süreleri raporlanacaktır. Eşik seçiminde kullanılan kayıtlar ile yeni doğrulama kayıtları ayrı değerlendirilecektir.

## Sınırlılıklar

- İvmeölçer verisinin sürekli alınabilmesi için uygulamanın açık ve sensör akışının etkin olması gerekir. İşletim sistemi arka plan kısıtları ayrıca değerlendirilmelidir.
- Telefonun sarsıntı öncesinde sabit bir yüzeyde bulunması gerekir. Elde ya da cepte taşınan telefonun hareketi deprem bilgisinden güvenilir şekilde ayrılamayabilir.
- Çok düşük genlikli, kesintili veya uzun süre hafif seyreden sarsıntılar kaçabilir. Sert darbe engeli gerçek sarsıntıyı geçici olarak da engelleyebilir. Farklı cihaz, zemin ve yerleşim koşulları eşikleri etkileyebilir.
- Veri başlangıcında uzun pencere dolana kadar algılayıcı hazır değildir; sensör kesintileri de yeniden hazırlık gerektirir.
- Gerçek bir depremde denenmemiştir. Laboratuvar kayıtları, gerçek deprem algılama başarısını, tüm telefonlarda güvenilir çalışmayı veya uyarı süresini tek başına kanıtlamaz. Prototip resmî afet uyarılarının yerine kullanılmamalıdır.

## Kaynak ve izlenebilirlik

- [Algılama modülü açıklaması](../../algilama/README.md)
- [Algılama kaynak kodu](../../algilama/src)
- [A4 hareket kayıtları](../../algilama/kayitlar)
- [A7 kalibrasyon kartı](https://github.com/semanuryldrm/beatlist/issues/40)
- Proje önerisi raporu Bölüm 5 ve literatür taraması: birleştirme öncesi ilgili kaynaklar ve atıflar ekip raporuna göre tamamlanacaktır.
