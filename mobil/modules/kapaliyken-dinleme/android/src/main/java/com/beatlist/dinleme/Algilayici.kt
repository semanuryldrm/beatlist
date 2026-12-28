package com.beatlist.dinleme

import kotlin.math.acos
import kotlin.math.sqrt

/**
 * algilama/src içindeki kodun Kotlin karşılığı. Uygulama kapalıyken JavaScript güvenle çalışmadığı için var.
 * Orada bir adım değişirse burada da değişmeli. Sayılar burada yazmaz, hepsi algilama/src/ayarlar.js'ten gelir.
 * Zamanlar milisaniye, ivmeler g.
 */
class Algilayici(ayar: (String) -> Double) {
  /** Binanın ortak eşiği, ölçüm sürerken değişebilir */
  @Volatile var titresimEsigi = ayar("titresimEsigi")

  private val enFazlaOlcumBoslukMs = ayar("enFazlaOlcumBoslukMs")
  private val yercekimiSuresiMs = ayar("yercekimiSuresiMs")
  private val staSuresiMs = ayar("staSuresiMs")
  private val ltaSuresiMs = ayar("ltaSuresiMs")
  private val enKucukLta = ayar("enKucukLta")
  private val enAzSureMs = ayar("enAzSureMs")
  private val enFazlaBoslukMs = ayar("enFazlaBoslukMs")
  private val oranEsigi = ayar("oranEsigi")
  private val darbeEsigi = ayar("darbeEsigi")
  private val darbeSuresiMs = ayar("darbeSuresiMs")
  private val enAzSureklilik = ayar("enAzSureklilik")
  private val sabitlikSuresiMs = ayar("sabitlikSuresiMs")
  private val sabitlikEsigi = ayar("sabitlikEsigi")
  private val enFazlaAci = ayar("enFazlaAci")
  private val sabitlikPayiMs = ayar("sabitlikPayiMs")
  private val enFazlaHafifTitresimMs = ayar("enFazlaHafifTitresimMs")
  private val saklamaSuresiMs = ayar("saklamaSuresiMs")

  class Sonuc(val sabit: Boolean, val titresim: Double, val oran: Double?, val sarsinti: Boolean)

  private class Olcum(val zaman: Double, val x: Double, val y: Double, val z: Double)
  private class Titresim(val zaman: Double, val deger: Double)
  private class Aralik(val baslangic: Double, val bitis: Double)

  private val olcumler = ArrayDeque<Olcum>()
  private val titresimler = ArrayDeque<Titresim>()
  private var sonSabitZaman: Double? = null
  private var sabitYon: Olcum? = null
  private var yonDegisti = false
  private var oranYettigiZaman: Double? = null

  private fun sifirla() {
    olcumler.clear()
    titresimler.clear()
    sonSabitZaman = null
    sabitYon = null
    yonDegisti = false
    oranYettigiZaman = null
  }

  fun olcumEkle(zaman: Double, x: Double, y: Double, z: Double): Sonuc {
    if (!(zaman.isFinite() && x.isFinite() && y.isFinite() && z.isFinite())) {
      sifirla()
      return Sonuc(false, 0.0, null, false)
    }
    val esik = titresimEsigi

    val onceki = olcumler.lastOrNull()?.zaman
    if (onceki != null && (zaman < onceki || zaman - onceki > enFazlaOlcumBoslukMs)) sifirla()

    olcumler.addLast(Olcum(zaman, x, y, z))
    while (olcumler.first().zaman < zaman - yercekimiSuresiMs) olcumler.removeFirst()

    val yercekimi = yercekimiBul(zaman)
    val titresim = uzunluk(x - yercekimi.x, y - yercekimi.y, z - yercekimi.z)
    titresimler.addLast(Titresim(zaman, titresim))
    while (titresimler.first().zaman < zaman - saklamaSuresiMs) titresimler.removeFirst()

    val sabit = sabitMi(zaman)
    val yon = sabitYon
    if (sabit && aciBul(yercekimi, yercekimi) != null) {
      sonSabitZaman = zaman
      sabitYon = yercekimi
      yonDegisti = false
    } else if (yon != null) {
      val aci = aciBul(yercekimi, yon)
      if (aci == null || aci - enFazlaAci > 1e-9) yonDegisti = true
    }

    val oran = staLtaOrani(zaman)

    // Sallama sürdükçe oran düşer. Aynı titreşimde bir kez yettiyse o titreşim bitene kadar yeterlidir
    val sarsinti = sonSarsinti(esik)
    if (sarsinti != null && oran != null && oran >= oranEsigi) oranYettigiZaman = zaman
    val oranZamani = oranYettigiZaman

    val alarm = sarsinti != null &&
      sabitYon != null &&
      !yonDegisti &&
      titresimler.none { it.zaman >= zaman - darbeSuresiMs && it.deger > darbeEsigi } &&
      oranZamani != null && oranZamani >= sarsinti.baslangic &&
      sarsinti.bitis - sarsinti.baslangic >= enAzSureMs &&
      surekliMi(zaman) &&
      oncesindeSabitMiydi(zaman, sarsinti)

    return Sonuc(sabit, titresim, oran, alarm)
  }

  private fun yercekimiBul(sonZaman: Double): Olcum {
    val son = olcumler.filter { it.zaman > sonZaman - yercekimiSuresiMs }
    return Olcum(sonZaman, ortanca(son.map { it.x }), ortanca(son.map { it.y }), ortanca(son.map { it.z }))
  }

  private fun sabitMi(sonZaman: Double): Boolean {
    if (sonZaman - titresimler.first().zaman < sabitlikSuresiMs) return false
    return titresimler.all { it.zaman < sonZaman - sabitlikSuresiMs || it.deger < sabitlikEsigi }
  }

  private fun staLtaOrani(sonZaman: Double): Double? {
    if (sonZaman - titresimler.first().zaman < ltaSuresiMs) return null
    val sta = ortalama(sonZaman - staSuresiMs)
    val lta = ortalama(sonZaman - ltaSuresiMs)
    return sta / maxOf(lta, enKucukLta)
  }

  private fun ortalama(baslangic: Double): Double {
    var toplam = 0.0
    var adet = 0
    for (t in titresimler) {
      if (t.zaman > baslangic) {
        toplam += t.deger
        adet += 1
      }
    }
    return toplam / adet
  }

  private fun sonSarsinti(esik: Double): Aralik? {
    var ilkAsma: Double? = null
    var sonAsma: Double? = null
    for (t in titresimler) {
      if (t.deger <= esik) continue
      if (sonAsma == null || t.zaman - sonAsma > enFazlaBoslukMs) ilkAsma = t.zaman
      sonAsma = t.zaman
    }
    return if (ilkAsma == null || sonAsma == null) null else Aralik(ilkAsma, sonAsma)
  }

  private fun surekliMi(sonZaman: Double): Boolean {
    val degerler = titresimler.filter { it.zaman > sonZaman - enAzSureMs }.map { it.deger }.sorted()
    return degerler[degerler.size / 2] >= enAzSureklilik * degerler.last()
  }

  private fun oncesindeSabitMiydi(sonZaman: Double, sarsinti: Aralik): Boolean {
    val sabitZaman = sonSabitZaman ?: return false
    if (sonZaman - sarsinti.bitis > enFazlaBoslukMs) return false
    if (sarsinti.baslangic - sabitZaman in 0.0..sabitlikPayiMs) return true

    // Kuvvetli titreşimden önceki kesintisiz hafif titreşim sabitliği bozmuş olabilir
    val hafif = sonSarsinti(sabitlikEsigi) ?: return false
    if (hafif.baslangic > sarsinti.baslangic || hafif.bitis < sarsinti.bitis) return false
    return sarsinti.baslangic - hafif.baslangic <= enFazlaHafifTitresimMs &&
      hafif.baslangic - sabitZaman in 0.0..sabitlikPayiMs
  }

  private fun aciBul(a: Olcum, b: Olcum): Double? {
    val normA = uzunluk(a.x, a.y, a.z)
    val normB = uzunluk(b.x, b.y, b.z)
    if (normA == 0.0 || normB == 0.0) return null
    val kosinus = (a.x / normA) * (b.x / normB) + (a.y / normA) * (b.y / normB) + (a.z / normA) * (b.z / normB)
    return Math.toDegrees(acos(kosinus.coerceIn(-1.0, 1.0)))
  }

  private fun uzunluk(x: Double, y: Double, z: Double) = sqrt(x * x + y * y + z * z)

  private fun ortanca(sayilar: List<Double>) = sayilar.sorted()[sayilar.size / 2]
}
