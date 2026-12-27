import { INVOICE_STATUS } from './constants';
import { FEE_STATUS, statusFee } from './feeAE';
import { normalisasi } from './utils';

// Fee milik satu sales dari invoice yang sudah dibayar klien, terbaru di atas
export const barisFee = (spkData, namaSales) => spkData
  .filter(s => normalisasi(s.namaSales) === normalisasi(namaSales))
  .flatMap(spk => (spk.invoices || []).filter(i => i.status === INVOICE_STATUS.DONE || i.feeAEStatus === FEE_STATUS.DIBAYAR).map(inv => ({ spk, inv })))
  .sort((a, b) => (b.inv.payment?.tanggal || '').localeCompare(a.inv.payment?.tanggal || ''));

// Asumsi: bulan slip mengikuti tanggal klien membayar, sama dengan tanggal yang mengunci fee.
export const bulanFee = (r) => (/^\d{4}-(0[1-9]|1[0-2])/.test(r.inv.payment?.tanggal || '') ? r.inv.payment.tanggal.slice(0, 7) : '');
export const daftarBulan = (rows) => [...new Set(rows.map(bulanFee).filter(Boolean))].sort().reverse();
export const namaBulan = (bulan) => new Date(`${bulan}-01T00:00:00Z`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

// Fee yang belum dipastikan Admin (tarif belum diatur atau data lama) tidak ikut dijumlahkan
export const ringkasFee = (rows) => {
  const jumlah = (status) => rows.filter(r => statusFee(r.inv) === status).reduce((a, r) => a + (Number(r.inv.feeAE) || 0), 0);
  const belum = jumlah(FEE_STATUS.BELUM_DIBAYAR);
  const sudah = jumlah(FEE_STATUS.DIBAYAR);
  return { belum, sudah, total: belum + sudah, menunggu: rows.filter(r => ![FEE_STATUS.BELUM_DIBAYAR, FEE_STATUS.DIBAYAR].includes(statusFee(r.inv))).length };
};
