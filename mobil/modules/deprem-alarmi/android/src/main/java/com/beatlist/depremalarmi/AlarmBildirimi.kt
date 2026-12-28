package com.beatlist.depremalarmi

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * Uygulama önde değilken gösterilen alarm.
 * Ekran kilitliyse Android alarm ekranını tam ekran açar, telefon kullanılıyorsa üstten bildirim gösterir.
 */
object AlarmBildirimi {
  private const val KANAL = "deprem-alarmi"
  private const val BILDIRIM_ID = 1
  private const val SURE_MS = 2 * 60_000L
  private val TITRESIM = longArrayOf(0, 500, 500, 500, 500, 500)

  private var sonAlarm: Long? = null

  /** Alarm hem canlı bağlantıdan hem Firebase'den gelebilir, ikincisi yok sayılır. */
  @Synchronized
  fun ilkKezMi(alarm: Alarm): Boolean {
    if (sonAlarm == alarm.kararZamani) return false
    sonAlarm = alarm.kararZamani
    return true
  }

  /** Bildirimi gösterir. İzin yoksa false döner. */
  fun goster(context: Context, alarm: Alarm): Boolean {
    val yonetici = NotificationManagerCompat.from(context)
    if (!yonetici.areNotificationsEnabled()) return false
    if (!ilkKezMi(alarm)) return true
    kanalAc(context)

    val ac = uygulamayiAc(context, alarm) ?: return false
    val bildirim = NotificationCompat.Builder(context, KANAL)
      .setSmallIcon(simge(context))
      .setColor(0xFFC62828.toInt())
      .setContentTitle("DEPREM UYARISI")
      .setContentText("Çök, kapan, tutun")
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setSound(ses(context), AudioManager.STREAM_NOTIFICATION) // Android 7, sonrası kanaldan alır
      .setVibrate(TITRESIM)
      .setContentIntent(ac)
      .setFullScreenIntent(ac, true)
      .setAutoCancel(true)
      .setTimeoutAfter(SURE_MS)
      .build()
    bildirim.flags = bildirim.flags or Notification.FLAG_INSISTENT // Bakılana kadar çalmayı sürdürür

    return try {
      yonetici.notify(BILDIRIM_ID, bildirim)
      true
    } catch (hata: SecurityException) {
      Log.w("BeatList", "Alarm bildirimi gösterilemedi", hata)
      false
    }
  }

  fun kaldir(context: Context) = NotificationManagerCompat.from(context).cancel(BILDIRIM_ID)

  fun kanalAc(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val kanal = NotificationChannel(KANAL, "Deprem alarmı (uygulama kapalıyken)", NotificationManager.IMPORTANCE_HIGH)
    kanal.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    kanal.vibrationPattern = TITRESIM
    kanal.enableVibration(true)
    // Bildirim sesi olarak çalar, sessizdeki telefonda ses çıkmaz
    val nitelik = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
    kanal.setSound(ses(context), nitelik)
    context.getSystemService(NotificationManager::class.java).createNotificationChannel(kanal)
  }

  private fun uygulamayiAc(context: Context, alarm: Alarm): PendingIntent? {
    val ekran = context.packageManager.getLaunchIntentForPackage(context.packageName)?.component ?: return null
    val intent = Intent().setComponent(ekran).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    alarm.yaz(intent)
    return PendingIntent.getActivity(
      context,
      BILDIRIM_ID,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  // İki dosyayı da app.json'daki expo-notifications eklentisi uygulamaya koyar
  private fun ses(context: Context): Uri = Uri.parse("android.resource://${context.packageName}/raw/alarm")

  private fun simge(context: Context): Int {
    val simge = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (simge != 0) simge else context.applicationInfo.icon
  }
}
