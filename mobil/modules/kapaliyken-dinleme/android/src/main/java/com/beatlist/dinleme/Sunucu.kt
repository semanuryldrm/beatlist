package com.beatlist.dinleme

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** Sunucunun verdiği hata, ör. "Telefon bulunamadı" */
class SunucuHatasi(mesaj: String) : IOException(mesaj)

/** Servisin sunucuyla konuştuğu üç istek. Biçimleri dokumanlar/api.md dosyasındadır. */
class Sunucu(private val adres: String, private val katilim: JSONObject) {
  @Volatile private var telefonId: Int? = null

  /** Aynı cihaz kimliğiyle katılır. Sunucu telefonu tanıyorsa numarası değişmez. */
  fun katil() {
    telefonId = istek("/telefonlar", katilim).getInt("id")
  }

  /** Binanın ortak eşiği (g), sunucu göndermezse NaN */
  fun esikOku(): Double = istek("/binalar/${katilim.getString("binaKodu")}").optDouble("esikG")

  /** Sarsıntı haberi. Sunucu yeniden başlayıp telefonu unuttuysa yeniden katılıp bir kez daha dener. */
  fun haberVer(telefonZamani: Long) {
    if (telefonId == null) katil()
    try {
      haberYolla(telefonZamani)
    } catch (hata: SunucuHatasi) {
      if (hata.message != "Telefon bulunamadı") throw hata
      katil()
      haberYolla(telefonZamani)
    }
  }

  private fun haberYolla(telefonZamani: Long) {
    istek("/sarsintilar", JSONObject().put("telefonId", telefonId).put("telefonZamani", telefonZamani))
  }

  private fun istek(yol: String, veri: JSONObject? = null): JSONObject {
    val baglanti = URL(adres + yol).openConnection() as HttpURLConnection
    try {
      baglanti.connectTimeout = SURE_MS
      baglanti.readTimeout = SURE_MS
      if (veri != null) {
        baglanti.requestMethod = "POST"
        baglanti.doOutput = true
        baglanti.setRequestProperty("Content-Type", "application/json")
        baglanti.outputStream.use { it.write(veri.toString().toByteArray()) }
      }
      val tamam = baglanti.responseCode in 200..299
      val yazi = (if (tamam) baglanti.inputStream else baglanti.errorStream)?.use { it.readBytes().decodeToString() }
      val cevap = try {
        JSONObject(yazi.orEmpty())
      } catch (_: org.json.JSONException) {
        throw IOException("Sunucu cevabı okunamadı (${baglanti.responseCode})")
      }
      if (!tamam) throw SunucuHatasi(cevap.optString("hata", "Sunucu hatası"))
      return cevap
    } finally {
      baglanti.disconnect()
    }
  }

  private companion object {
    const val SURE_MS = 10_000
  }
}
