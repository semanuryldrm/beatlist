package com.beatlist.dinleme

import android.app.Activity
import android.content.Context
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

class DinlemePackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(EkranDinleyici())
}

/** Uygulama öne gelince servis ölçmeyi bırakır, arkaya geçince başlar. */
private class EkranDinleyici : ReactActivityLifecycleListener {
  override fun onResume(activity: Activity) {
    DinlemeServisi.onde = true
    // Telefon yeniden başladıysa ya da Android servisi kapattıysa yeniden açılır
    if (!DinlemeServisi.calisiyorMu()) DinlemeServisi.baslat(activity)
  }

  override fun onPause(activity: Activity) {
    DinlemeServisi.onde = false
  }
}
