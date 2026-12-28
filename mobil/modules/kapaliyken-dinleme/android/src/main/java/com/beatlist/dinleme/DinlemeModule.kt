package com.beatlist.dinleme

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

/** src/kapaliykenDinleme.js bu modülü kullanır. Yalnızca Android'de ve APK'da vardır, Expo Go'da yoktur. */
class DinlemeModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("KapaliykenDinleme")

    Function("acikMi") { Kayit(context).acik }

    /** @param ayar Kayit.ayar biçiminde JSON yazısı */
    Function("baslat") { ayar: String ->
      val kayit = Kayit(context)
      kayit.ayar = JSONObject(ayar)
      kayit.acik = true
      DinlemeServisi.baslat(context)
    }

    Function("durdur") {
      Kayit(context).acik = false
      DinlemeServisi.durdur(context)
    }

    // Pil tasarrufu servisi durdurabilir. İzin zaten varsa pencere açılmaz
    Function("pilIzniIste") {
      val guc = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      if (!guc.isIgnoringBatteryOptimizations(context.packageName)) pilPenceresiniAc()
    }
  }

  @SuppressLint("BatteryLife") // Mağazada yayımlanmıyor
  private fun pilPenceresiniAc() {
    val pencere = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}"))
    try {
      context.startActivity(pencere.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: ActivityNotFoundException) {
      // Bazı telefonlarda bu pencere yoktur, pil ayarı elle yapılır
    }
  }
}
