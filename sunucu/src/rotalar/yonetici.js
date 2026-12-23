import { Router } from 'express';
import { henuzYok } from './henuzYok.js';

export function yoneticiRotalari(db) {
  const rota = Router();

  // YAPILACAK (S11): binaya kayıtlı telefonlar
  rota.get('/:kod/telefonlar', henuzYok('S11'));

  // YAPILACAK (S11): alarm geçmişi ve gecikmeler
  rota.get('/:kod/alarmlar', henuzYok('S11'));

  return rota;
}
