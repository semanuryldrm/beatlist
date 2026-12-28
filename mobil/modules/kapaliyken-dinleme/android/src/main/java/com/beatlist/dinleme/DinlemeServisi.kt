package com.beatlist.dinleme

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * Uygulama önde değilken (arka planda, ekran kilitli ya da son uygulamalardan silinmişken) ivmeölçeri okur
 * ve sarsıntı olursa sunucuya haber verir. Uygulama öndeyken ölçmez, o zaman ana ekran ölçer.
 * Üstteki kalıcı bildirim zorunludur, Android ancak onunla arka planda ölçmeye izin verir.
 */
class DinlemeServisi : Service(), SensorEventListener {
  private lateinit var kayit: Kayit
  private lateinit var sensorler: SensorManager
  private lateinit var uyanikTut: PowerManager.WakeLock
  private val olcumIpligi = HandlerThread("beatlist-olcum")
  private val ana by lazy { Handler(mainLooper) }
  private val haberci = Executors.newSingleThreadExecutor()
  private val esitleyici = Executors.newSingleThreadScheduledExecutor()

  private var ayarYazisi: String? = null
  @Volatile private var sunucu: Sunucu? = null
  @Volatile private var esik = Double.NaN
  private var olcuyor = false
  private var onPlanda = false

  // Yalnızca ölçüm ipliğinde kullanılır
  private var algilayici: Algilayici? = null
  private var sonOlcumMs = 0.0
  private var sonHaberMs = 0L
  private var hazir = false

  // Bildirimde yazanlar, yalnızca ana iplikte değişir
  private var durum = ""
  private var hata: String? = null
  private var sonHaber: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    kayit = Kayit(this)
    sensorler = getSystemService(Context.SENSOR_SERVICE) as SensorManager
    val guc = getSystemService(Context.POWER_SERVICE) as PowerManager
    uyanikTut = guc.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "beatlist:dinleme").apply { setReferenceCounted(false) }
    olcumIpligi.start()
    esitleyici.scheduleWithFixedDelay(::esitle, 0, ESITLEME_SN, TimeUnit.SECONDS)
    kanalAc()
    etkin = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val calissin = kayit.acik && ayariUygula()
    if (calissin) olcumuAyarla()
    try {
      val tur = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
      } else {
        0
      }
      // Servis durdurulacak olsa bile çağrılmalı, yoksa Android uygulamayı kapatır
      ServiceCompat.startForeground(this, BILDIRIM_ID, bildirim(), tur)
      onPlanda = true
    } catch (hata: Exception) {
      Log.w(ETIKET, "Dinleme servisi başlatılamadı", hata)
      stopSelf()
      return START_NOT_STICKY
    }
    if (calissin) return START_STICKY
    stopSelf()
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    if (etkin === this) etkin = null
    olcumuDurdur()
    olcumIpligi.quitSafely()
    haberci.shutdownNow()
    esitleyici.shutdownNow()
    super.onDestroy()
  }

  /** Bina ya da algılama ayarı değiştiyse yenisine geçer. */
  private fun ayariUygula(): Boolean {
    val ayar = kayit.ayar ?: return false
    if (ayar.toString() == ayarYazisi) return true
    ayarYazisi = ayar.toString()
    esik = Double.NaN
    sunucu = Sunucu(ayar.getString("sunucu"), ayar.getJSONObject("katilim"))
    esitleyici.execute(::esitle)
    olcumuDurdur()
    return true
  }

  private fun olcumuAyarla() {
    if (onde) olcumuDurdur() else olcumuBaslat()
  }

  private fun olcumuBaslat() {
    val ayar = kayit.ayar
    if (olcuyor || ayar == null) return
    val sensor = sensorler.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    if (sensor == null) {
      durumYaz("Bu telefonda ivmeölçer yok")
      return
    }
    val algilama = ayar.getJSONObject("algilama")
    val isleyici = Handler(olcumIpligi.looper)
    isleyici.post {
      algilayici = Algilayici(algilama::getDouble)
      sonOlcumMs = 0.0
      hazir = false
    }
    // Ekran kapanınca işlemci uyursa ölçüm durur
    uyanikTut.acquire()
    olcuyor = sensorler.registerListener(this, sensor, algilama.getInt("olcumAraligiMs") * 1000, 0, isleyici)
    durumYaz(if (olcuyor) "Hazırlanıyor, telefonu 10 saniye sabit bırak" else "İvmeölçer açılamadı")
    if (!olcuyor) uyanikTut.release()
  }

  private fun olcumuDurdur() {
    if (olcuyor) {
      olcuyor = false
      sensorler.unregisterListener(this)
      uyanikTut.release()
    }
    durumYaz("Uygulama kapanınca sarsıntıyı ölçmeye başlar")
  }

  override fun onAccuracyChanged(sensor: Sensor?, dogruluk: Int) = Unit

  override fun onSensorChanged(olay: SensorEvent) {
    val algilayici = algilayici ?: return
    val zaman = olay.timestamp / 1e6
    // Başka bir uygulama sensörü hızlandırırsa fazla ölçümler atlanır
    if (zaman > sonOlcumMs && zaman - sonOlcumMs < EN_AZ_ARALIK_MS) return
    sonOlcumMs = zaman

    val (x, y, z) = olay.values.map { (it / SensorManager.GRAVITY_EARTH).toDouble() }
    val ayar = esik
    if (!ayar.isNaN()) algilayici.titresimEsigi = ayar
    val sonuc = algilayici.olcumEkle(zaman, x, y, z)

    if ((sonuc.oran != null) != hazir) {
      hazir = !hazir
      val yazi = if (hazir) "Ekran kapalıyken de sarsıntıyı ölçüyor" else "Hazırlanıyor, telefonu 10 saniye sabit bırak"
      ana.post { if (olcuyor) durumYaz(yazi) }
    }

    val simdi = System.currentTimeMillis()
    if (sonuc.sarsinti && simdi - sonHaberMs >= HABER_ARALIGI_MS) {
      sonHaberMs = simdi
      haberci.execute { haberVer(simdi) }
    }
  }

  private fun haberVer(zaman: Long) {
    val sunucu = sunucu ?: return
    val saat = SimpleDateFormat("HH.mm.ss", Locale.US).format(Date(zaman))
    val sonuc = try {
      sunucu.haberVer(zaman)
      "Son sarsıntı haberi: $saat"
    } catch (hata: Exception) {
      Log.w(ETIKET, "Sarsıntı haberi gönderilemedi", hata)
      "$saat haberi gönderilemedi: ${hata.message}"
    }
    ana.post {
      sonHaber = sonuc
      bildirimiYenile()
    }
  }

  /** Dakikada bir: eşik değişmiş ya da sunucu yeniden başlayıp telefonu unutmuş olabilir. */
  private fun esitle() {
    val sunucu = sunucu ?: return
    val sonuc = try {
      sunucu.katil()
      val yeni = sunucu.esikOku()
      val ayar = kayit.ayar
      if (sunucu === this.sunucu && ayar != null) esik = uygunEsik(yeni, ayar)
      null
    } catch (hata: Exception) {
      Log.w(ETIKET, "Sunucuya ulaşılamadı", hata)
      if (hata is SunucuHatasi) hata.message else "Sunucuya ulaşılamıyor"
    }
    ana.post {
      if (hata == sonuc) return@post
      hata = sonuc
      bildirimiYenile()
    }
  }

  /** src/binaAyari.js'teki esikGetir ile aynı kural */
  private fun uygunEsik(deger: Double, ayar: org.json.JSONObject): Double {
    val algilama = ayar.getJSONObject("algilama")
    val uygun = deger >= algilama.getDouble("sabitlikEsigi") && deger <= ayar.getDouble("enBuyukEsik")
    return if (uygun) deger else algilama.getDouble("titresimEsigi")
  }

  private fun durumYaz(yazi: String) {
    if (durum == yazi) return
    durum = yazi
    bildirimiYenile()
  }

  private fun bildirimiYenile() {
    if (!onPlanda || etkin !== this || !kayit.acik) return
    getSystemService(NotificationManager::class.java).notify(BILDIRIM_ID, bildirim())
  }

  private fun bildirim(): Notification {
    val yazi = listOfNotNull(hata ?: durum, sonHaber).filter { it.isNotEmpty() }.joinToString("\n")
    val ac = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    // Simgeyi app.json'daki expo-notifications eklentisi uygulamaya koyar
    val simge = resources.getIdentifier("notification_icon", "drawable", packageName)
    return NotificationCompat.Builder(this, KANAL)
      .setSmallIcon(if (simge != 0) simge else applicationInfo.icon)
      .setContentTitle("BeatList dinliyor")
      .setContentText(yazi.substringAfterLast('\n'))
      .setStyle(NotificationCompat.BigTextStyle().bigText(yazi))
      .setContentIntent(ac)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(false)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .build()
  }

  private fun kanalAc() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val kanal = NotificationChannel(KANAL, "Kapalıyken dinleme", NotificationManager.IMPORTANCE_LOW)
    getSystemService(NotificationManager::class.java).createNotificationChannel(kanal)
  }

  companion object {
    private const val ETIKET = "BeatList"
    private const val KANAL = "kapaliyken-dinleme"
    private const val BILDIRIM_ID = 2601
    private const val ESITLEME_SN = 60L
    private const val EN_AZ_ARALIK_MS = 15.0
    private const val HABER_ARALIGI_MS = 3000L // app/ana-ekran.js ile aynı

    private var etkin: DinlemeServisi? = null

    /** Uygulama şu an önde mi? Ana iplikte değişir. */
    var onde = false
      set(deger) {
        field = deger
        etkin?.olcumuAyarla()
      }

    /** Dinleme açıksa servisi başlatır, çalışıyorsa ayarını yeniler. Uygulama öndeyken çağrılmalı. */
    fun baslat(context: Context) {
      if (!Kayit(context).acik) return
      try {
        ContextCompat.startForegroundService(context, Intent(context, DinlemeServisi::class.java))
      } catch (hata: IllegalStateException) {
        Log.w(ETIKET, "Dinleme servisi başlatılamadı", hata)
      }
    }

    fun durdur(context: Context) {
      context.stopService(Intent(context, DinlemeServisi::class.java))
    }

    fun calisiyorMu() = etkin != null
  }
}
