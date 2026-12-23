import { Router } from 'express';
import { henuzYok } from './henuzYok.js';

export function sarsintiRotalari(db) {
  const rota = Router();

  // YAPILACAK (S4): "sarsıntı algıladım" mesajını kaydet
  // YAPILACAK (S5): kayıttan sonra çoklu onaya bak
  rota.post('/', henuzYok('S4'));

  return rota;
}
