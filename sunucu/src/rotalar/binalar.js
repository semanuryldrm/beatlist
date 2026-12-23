import { Router } from 'express';
import { henuzYok } from './henuzYok.js';

export function binaRotalari(db) {
  const rota = Router();

  // YAPILACAK (S2): bina oluştur, bina kodu ve QR üret
  rota.post('/', henuzYok('S2'));

  // YAPILACAK (S2): bina koduna göre binayı bul
  rota.get('/:kod', henuzYok('S2'));

  return rota;
}
