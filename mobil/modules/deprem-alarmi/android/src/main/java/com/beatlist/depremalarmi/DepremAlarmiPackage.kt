package com.beatlist.depremalarmi

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import java.lang.ref.WeakReference

class DepremAlarmiPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(EkranDinleyici())
}

/** Uygulama alarm bildirimiyle açıldıysa bunu yakalar ve kilit ekranının üstünde gösterir. */
private class EkranDinleyici : ReactActivityLifecycleListener {
  private var ekran = WeakReference<Activity>(null)

  override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
    ekran = WeakReference(activity)
    alarmaBak(activity.intent)
  }

  override fun onNewIntent(intent: Intent): Boolean {
    alarmaBak(intent)
    return false
  }

  override fun onResume(activity: Activity) {
    DepremAlarmiModule.onde = true
  }

  override fun onPause(activity: Activity) {
    DepremAlarmiModule.onde = false
  }

  private fun alarmaBak(intent: Intent?) {
    val alarm = Alarm.al(intent) ?: return
    ekran.get()?.let { kilitUstundeGoster(it, true) }
    DepremAlarmiModule.ac(alarm)
  }
}
