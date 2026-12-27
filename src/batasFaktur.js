import { INVOICE_STATUS, LS } from './constants';
import { bacaDaftar, tulisData } from './storage';

// Batas faktur per klien: faktur berlaku sampai tanggal N bulan berikutnya.
// Klien yang tidak terdaftar tidak punya batas. Daftarnya diisi Admin di Daftar Kejar > Atur Batas Faktur.
// "PT. Contoh Jaya (Persero) Tbk" dan "Contoh Jaya" dianggap sama
export const normalKlien = (s) => String(s || '').toLowerCase().replace(/[.,()]/g, ' ').replace(/\b(pt|tbk|persero|cv)\b/g, ' ').replace(/\s+/g, ' ').trim();

export const loadBatasFaktur = () => bacaDaftar(LS.BATAS_FAKTUR);
export const saveBatasFaktur = (list) => tulisData(LS.BATAS_FAKTUR, list);

export const cariBatas = (namaClient, list = loadBatasFaktur()) =>
  list.find(b => normalKlien(b.namaClient) === normalKlien(namaClient))?.tanggal || null;

// Klien BUMN dengan faktur berjalan yang batasnya belum pernah diatur, supaya tidak ada faktur yang lewat tanpa peringatan
export const klienTanpaBatas = (spkData, list = loadBatasFaktur()) => [...new Set(spkData
  .filter(s => s.jenisClient === 'BUMN' && (s.invoices || []).some(i => i.status === INVOICE_STATUS.FAKTUR_TERKIRIM) && !list.some(b => normalKlien(b.namaClient) === normalKlien(s.namaClient)))
  .map(s => s.namaClient))];
