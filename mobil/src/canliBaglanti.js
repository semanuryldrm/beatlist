import { SUNUCU_ADRESI } from './sunucu';

export const CANLI_ADRES = SUNUCU_ADRESI.replace(/^http/, 'ws') + '/canli';

/**
 * Sunucuya canlı bağlantı açar, gelen her mesajı mesajGelince'ye verir.
 * @returns {() => void} bağlantıyı kapatan fonksiyon
 */
export function canliBaglan(telefonId, mesajGelince) {
  // YAPILACAK (M3): bağlan, gelen mesajı mesajGelince'ye ver
  // YAPILACAK (M7): koparsa yeniden bağlan, aynı alarmı ikinci kez çalma
  return () => {};
}
