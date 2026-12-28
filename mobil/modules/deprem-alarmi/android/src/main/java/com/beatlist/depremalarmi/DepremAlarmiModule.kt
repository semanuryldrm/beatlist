package com.beatlist.depremalarmi

import android.app.Activity
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.WindowManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

/** src/depremAlarmi.js bu modülü kullanır. Yalnızca Android'de ve APK'da vardır, Expo Go'da yoktur. */
class DepremAlarmiModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("DepremAlarmi")
    Events(ALARM_OLAYI)

    OnCreate { etkin = WeakReference(this@DepremAlarmiModule) }

    // Uygulamayı açan alarm, JavaScript hazır olunca buradan bir kez okunur
    Function("bekleyenAlarmiAl") { bekleyen.also { bekleyen = null }?.jsIcin() }

    Function("bildirimGoster") { alarmId: Int, kararZamani: Double ->
      AlarmBildirimi.goster(context, Alarm(alarmId, kararZamani.toLong()))
    }

    // Alarm ekranı açılınca: bildirimin sesi durur, Firebase'den geç gelen aynı alarm yeniden çalmaz
    Function("alarmAcildi") { alarmId: Int, kararZamani: Double ->
      AlarmBildirimi.ilkKezMi(Alarm(alarmId, kararZamani.toLong()))
      AlarmBildirimi.kaldir(context)
    }

    // Alarm kapanınca uygulama yeniden kilit ekranının arkasına geçer
    Function("alarmKapandi") {
      appContext.currentActivity?.let { ekran ->
        ekran.runOnUiThread { kilitUstundeGoster(ekran, false) }
      }
    }

    // Android 14'ten önce bu izin kendiliğinden vardır
    Function("tamEkranIzniVarMi") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ||
        context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
    }

    Function("tamEkranIzniniAc") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val ayar = Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${context.packageName}"))
        context.startActivity(ayar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
  }

  companion object {
    private const val ALARM_OLAYI = "alarm"
    private var etkin = WeakReference<DepremAlarmiModule>(null)

    @Volatile private var bekleyen: Alarm? = null

    @Volatile var onde = false

    /** Alarmı JavaScript'e verir. Henüz açılmadıysa alarm bekler. */
    fun ac(alarm: Alarm) {
      bekleyen = alarm
      etkin.get()?.sendEvent(ALARM_OLAYI, alarm.jsIcin())
    }

    fun ondeyseAc(alarm: Alarm): Boolean {
      if (!onde || etkin.get() == null) return false
      ac(alarm)
      return true
    }
  }
}

/** Alarm bitince false ile çağrılır, yoksa uygulama telefonun kilidi açılmadan kullanılabilirdi. */
internal fun kilitUstundeGoster(ekran: Activity, goster: Boolean) {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
    ekran.setShowWhenLocked(goster)
    ekran.setTurnScreenOn(goster)
    return
  }
  @Suppress("DEPRECATION")
  val bayraklar = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
  if (goster) ekran.window.addFlags(bayraklar) else ekran.window.clearFlags(bayraklar)
}
