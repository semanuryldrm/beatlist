# algilama

Telefonun hareketine bakıp "bu deprem benzeri bir sarsıntı mı?" sorusunu cevaplayan kod. Hem mobil uygulama hem testler aynı kodu buradan kullanır. **Sorumlu: K1, K2**

| Dosya | Görevi | Kart |
|---|---|---|
| `src/yercekimi.js` | Üç eksenden yerçekimini çıkarır, titreşimi verir | A1 |
| `src/staLta.js` | Son 1 sn ile son 10 sn'nin ortalamasını oranlar | A1 |
| `src/sabitlik.js` | Telefon sabit mi diye bakar | A2 |
| `src/sure.js` | Titreşim en az 1 sn sürdü mü diye bakar | A3 |
| `src/ayarlar.js` | Eşikler ve süreler tek yerde | A5, A7 |
| `src/algilayici.js` | Hepsini birleştirir, uygulama bunu çağırır | A6 |
| `kayitlar/` | Test moduyla toplanan hareket kayıtları | A4 |

Bir ölçüm her yerde aynı biçimdedir: `{ zaman, x, y, z }`. `zaman` milisaniye, `x`, `y`, `z` ise g cinsindendir. Duran telefon yaklaşık 1 g ölçer.

```bash
npm test
```
