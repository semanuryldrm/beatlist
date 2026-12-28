package com.beatlist.dinleme

import android.content.Context
import org.json.JSONObject

/**
 * Servisin bilmesi gerekenler. Telefonda saklanır, çünkü Android servisi yeniden açtığında
 * JavaScript çalışmıyor olabilir.
 */
class Kayit(context: Context) {
  private val depo = context.applicationContext.getSharedPreferences("kapaliyken-dinleme", Context.MODE_PRIVATE)

  /** Kullanıcı kapalıyken dinlemeyi açtı mı? */
  var acik: Boolean
    get() = depo.getBoolean("acik", false)
    set(deger) = depo.edit().putBoolean("acik", deger).apply()

  /** { sunucu, katilim: POST /telefonlar gövdesi, algilama: algilama/src/ayarlar.js, enBuyukEsik } */
  var ayar: JSONObject?
    get() = depo.getString("ayar", null)?.let(::JSONObject)
    set(deger) = depo.edit().putString("ayar", deger?.toString()).apply()
}
