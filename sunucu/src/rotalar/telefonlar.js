import { Router } from 'express';
import { henuzYok } from './henuzYok.js';

export function telefonRotalari(db) {
  const rota = Router();

  // YAPILACAK (S3): telefonu binaya kaydet
  rota.post('/', henuzYok('S3'));

  return rota;
}
