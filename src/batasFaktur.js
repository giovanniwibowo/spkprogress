import { LS } from './constants';
import { bacaDaftar, tulisData } from './storage';

// Batas faktur per klien: faktur berlaku sampai tanggal N bulan berikutnya.
// Klien yang tidak terdaftar tidak punya batas.
const BAWAAN = [
  { id: 'bf_bri', namaClient: 'Bank Rakyat Indonesia', tanggal: 10 },
  { id: 'bf_bri2', namaClient: 'BRI', tanggal: 10 },
];

// "PT. Bank Rakyat Indonesia (Persero) Tbk" dan "Bank Rakyat Indonesia" dianggap sama
export const normalKlien = (s) => String(s || '').toLowerCase().replace(/[.,()]/g, ' ').replace(/\b(pt|tbk|persero|cv)\b/g, ' ').replace(/\s+/g, ' ').trim();

export const loadBatasFaktur = () => bacaDaftar(LS.BATAS_FAKTUR, BAWAAN);
export const saveBatasFaktur = (list) => tulisData(LS.BATAS_FAKTUR, list);

export const cariBatas = (namaClient, list = loadBatasFaktur()) =>
  list.find(b => normalKlien(b.namaClient) === normalKlien(namaClient))?.tanggal ?? null;
