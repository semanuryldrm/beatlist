import { requireOptionalNativeModule } from 'expo';

/**
 * modules/deprem-alarmi: uygulama önde değilken alarmı kilitli ekranda açan Android kodu.
 * iPhone'da ve Expo Go'da yoktur, orada null olur ve aşağıdakiler bir şey yapmaz.
 */
const modul = requireOptionalNativeModule('DepremAlarmi');

/** Alarm bildiriminden gelen alarmı dinler. Uygulamayı bildirim açtıysa o alarmı hemen verir. */
export function kapaliykenGelenAlarmiDinle(alarmGelince) {
  if (!modul) return () => {};
  function bak() {
    const alarm = modul.bekleyenAlarmiAl();
    if (alarm) alarmGelince(alarm);
  }
  const abonelik = modul.addListener('alarm', bak);
  bak();
  return () => abonelik.remove();
}

/** Uygulama arka plandayken alarmı bildirim olarak gösterir. Gösteremezse false döner. */
export function arkaPlandaGoster({ alarmId, kararZamani }) {
  return modul?.bildirimGoster(alarmId, kararZamani) ?? false;
}

/** Alarm ekranı açılınca bildirimi kaldırır, aynı alarmın Firebase'den gelen kopyası çalmaz. */
export function alarmAcildi({ alarmId, kararZamani }) {
  modul?.alarmAcildi(alarmId, kararZamani);
}

/** Alarm ekranı kapanınca uygulama yeniden kilit ekranının arkasına geçer. */
export function alarmKapandi() {
  modul?.alarmKapandi();
}

/** Android 14 ve sonrasında tam ekran izni kapalıysa ayar sayfasını açar. Zaten açıksa true döner. */
export function tamEkranIzniIste() {
  if (!modul || modul.tamEkranIzniVarMi()) return true;
  modul.tamEkranIzniniAc();
  return false;
}
