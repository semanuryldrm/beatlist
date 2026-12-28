package com.beatlist.depremalarmi

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject

/** Sunucunun Expo ve Firebase üzerinden yolladığı alarmı alır. Uygulama kapalıyken de çalışır. */
class AlarmMesajServisi : FirebaseMessagingService() {
  override fun onMessageReceived(mesaj: RemoteMessage) {
    // Expo, sunucunun yolladığı data alanını "body" içinde yazı olarak taşır
    val veri = try {
      JSONObject(mesaj.data["body"] ?: return)
    } catch (_: Exception) {
      return
    }
    val alarm = Alarm(veri.optInt("alarmId"), veri.optLong("kararZamani"))
    if (alarm.alarmId == 0 || alarm.kararZamani == 0L) return

    // Uygulama öndeyse bildirim yerine alarm ekranı açılır
    if (!DepremAlarmiModule.ondeyseAc(alarm)) AlarmBildirimi.goster(this, alarm)
  }
}
