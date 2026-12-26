# Özet ve Giriş

BeatList (Takım 2) · Kart: R5 · Yazan: K3 · Kontrol eden: K4

## Özet

Deprem sırasında uyuyan, kulaklık takan veya başka bir işle uğraşan biri sarsıntıyı geç fark edebilir ve korunmak için kullanabileceği birkaç saniyeyi kaybeder. BeatList, bina sakinlerinin telefonlarını sarsıntı algılayıcısı olarak kullanan ve binadakileri uyaran bir mobil uygulamadır.

Üç alternatifi karşılaştırdık: telefon tabanlı çözüm, ESP32 ve sensör, Arduino ve titreşim anahtarı. Telefon tabanlı çözümü seçtik. Ek donanım istemiyor, alarmı binadaki herkesin telefonuna ulaştırıyor ve en az iki telefonun onayı yanlış alarmı azaltıyor.

Sabit duran telefon deprem benzeri bir sarsıntı algılayınca sunucuya haber verir. Aynı binadan en az iki farklı telefon 5 saniye içinde haber verirse uygulaması açık bütün telefonlarda alarm çalar. Hedefimiz, alarmın 3 saniye içinde başlamasıdır.

Testlerde doğru alarm oranı **[%...]**, yanlış alarm oranı **[%...]**, ortalama gecikme **[... saniye]** ölçüldü. **[Hedefe ne kadar ulaşıldı?]**

## 1.1 Problem sorusu ve kapsam

**Problem sorusu:** Aynı binaya kayıtlı ve BeatList uygulaması açık olan bina sakinleri, deprem benzeri bir sarsıntı algılandığında en fazla 3 saniye içinde telefonlarından nasıl uyarılabilir?

**Kullanıcı kim?** Binada yaşayan sakinler ve binayı uygulamada oluşturan yönetici. Uyuyan, kulaklık takan veya başka bir işle uğraşan kişiler sarsıntıyı geç anlayabilir.

**Neden önemli?** Birkaç saniye binayı boşaltmaya yetmeyebilir. Ancak çök-kapan-tutun hareketini yapmaya ve pencereden uzaklaşmaya yetebilir. Türkiye'deki iki deprem, telefonla uyarının işe yarayabildiğini ama iki eksik bulunduğunu gösteriyor:

- **Uyarı yeterince kişiye ulaşmıyor.** 6 Şubat 2023 Pazarcık depreminde telefon tabanlı Earthquake Network, kuvvetli sarsıntı bölgesindeki kullanıcılara 58 saniyeye kadar uyarı süresi kazandırdı. O bölgede uyarıyı alan yalnızca 382 kullanıcı vardı [1].

- **Uyarıyı alan herkes korunmuyor.** Nisan 2025'teki 6,2 büyüklüğündeki Marmara Ereğlisi depreminde Android uyarı sistemi 16 milyondan fazla kullanıcıyı uyardı. Ankette çök-kapan-tutun yaptığını belirtenler %20,9'da kaldı [2].

**Çözümümüz:** Sakinler, bina girişine asılabilecek QR kodu okutarak binalarına katılır. Telefon sabit dururken uygulama ivmeölçeri okur ve deprem benzeri bir sarsıntıda sunucuya haber verir. Aynı binadan en az iki farklı telefon 5 saniye içinde haber verirse alarm çalar ve "Çök, kapan, tutun" ekranı açılır.

**Farkımız:** Telefonla deprem algılama yeni bir fikir değildir. MyShake [3], Android Deprem Uyarı Sistemi [4] ve Earthquake Network [5] bölge ölçeğinde çalışır. BeatList bu mantığı tek bir binanın sakinleri için kurar: haber ve alarm o binada kalır, onay için aynı binadan iki telefon yeter. Literatür taramamızda, telefonla ve QR ile kurulan böyle bir bina grubuna rastlamadık.

**Yapacaklarımız:** telefonun ivmeölçeriyle sarsıntı algılama, eşik ve süre kontrolüyle yanlış alarmı azaltma, aynı binadaki telefonlara bildirim, Android ve iPhone'da alarm sesi ve uyarı ekranı, 3B baskı tabla ile canlı demo.

**Yapmayacaklarımız:** depremi önceden tahmin etme, gerçek deprem doğrulaması, telefonun sessiz modunu aşma, uygulama mağazalarında yayınlama, bölgesel veya şehir çapında uyarı.

## Kaynaklar

[1] Finazzi, Bossu ve Cotton. Smartphones enabled up to 58 s strong-shaking warning in the M7.8 Türkiye earthquake. 2024. https://doi.org/10.1038/s41598-024-55279-z

[2] Mousavi, Robertson, Allen, Barski ve ark. Performance and User Response of Android's Smartphone-Based Alerts in the 2025 Marmara Ereglisi Earthquake (ön baskı). 2026. https://arxiv.org/abs/2607.08975

[3] Kong, Allen, Schreier ve Kwon. MyShake: A smartphone seismic network for earthquake early warning and beyond. 2016. https://doi.org/10.1126/sciadv.1501055

[4] Allen, Barski ve ark. Global earthquake detection and warning using Android phones. 2025. https://doi.org/10.1126/science.ads4779

[5] Finazzi. The Earthquake Network Project: A Platform for Earthquake Early Warning, Rapid Impact Assessment, and Search and Rescue. 2020. https://doi.org/10.3389/feart.2020.00243
