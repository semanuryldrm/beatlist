package com.beatlist.depremalarmi

import android.content.Intent

/** Karar zamanı her alarmda farklıdır. Alarm numarası ise sunucu yeniden başlayınca baştan başlar. */
data class Alarm(val alarmId: Int, val kararZamani: Long) {
  fun jsIcin(): Map<String, Any> = mapOf("alarmId" to alarmId, "kararZamani" to kararZamani.toDouble())

  fun yaz(intent: Intent) {
    intent.putExtra(ALARM_ID, alarmId)
    intent.putExtra(KARAR_ZAMANI, kararZamani)
  }

  companion object {
    private const val ALARM_ID = "beatlist.alarmId"
    private const val KARAR_ZAMANI = "beatlist.kararZamani"

    /** Uygulamayı alarm bildirimi açtıysa alarmı verir ve siler, aynı alarm ikinci kez okunmaz. */
    fun al(intent: Intent?): Alarm? {
      if (intent == null || !intent.hasExtra(ALARM_ID)) return null
      // Son uygulamalar listesinden dönüldüyse bu eski bir alarmdır
      val eski = intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
      val alarm = Alarm(intent.getIntExtra(ALARM_ID, 0), intent.getLongExtra(KARAR_ZAMANI, 0))
      intent.removeExtra(ALARM_ID)
      intent.removeExtra(KARAR_ZAMANI)
      return if (eski) null else alarm
    }
  }
}
