import { calcInvoice, parseNominal, sanitizeString } from './utils';
import { LS } from './constants';

// ─── Master Fee AE ────────────────────────────────────────────────────────────
// Satu tarif = { id, namaSales, namaClient, jenis, basis, berlakuMulai, aktif, tiers: [{ min, nilai }] }
// - namaClient kosong  : tarif umum untuk sales tersebut
// - namaClient terisi  : pengecualian, didahulukan dari tarif umum
// - batas atas sebuah tier = batas bawah tier berikutnya, jadi tidak bisa bolong atau tumpang tindih
// Persentase dihitung dari (DPP - PPh 23), sama dengan rumus v2.3.

export const FEE_JENIS = { PERSEN: 'persen', FLAT: 'flat' };
export const FEE_BASIS = { TAGIHAN: 'tagihan', BULAN: 'bulan', TAHUN: 'tahun' };
export const FEE_BASIS_LABEL = {
  tagihan: 'DPP per tagihan',
  bulan: 'Total DPP terbayar per bulan',
  tahun: 'Total DPP terbayar per tahun',
};
export const FEE_STATUS = {
  ESTIMASI: 'Estimasi',
  BELUM_DIATUR: 'Tarif belum diatur',
  BELUM_DIBAYAR: 'Belum dibayar',
  DIBAYAR: 'Fee dibayar',
  DATA_LAMA: 'Cek data lama',
};

// Di v2.3 'Done Payment' terisi otomatis saat klien membayar, jadi bukan bukti fee sudah dibayar ke sales.
export const statusFee = (invoice) =>
  (['Done Payment', 'In Progress'].includes(invoice.feeAEStatus) ? FEE_STATUS.DATA_LAMA : invoice.feeAEStatus);

export const normalisasi = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const tanggalLokal = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const loadFeeRules = () => {
  try {
    const data = JSON.parse(localStorage.getItem(LS.FEE_AE) || '[]');
    return Array.isArray(data) ? data : [];
  } catch { return []; }
};

export const saveFeeRules = (rules) => localStorage.setItem(LS.FEE_AE, JSON.stringify(rules));

const angka = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

export const bersihkanRule = (rule) => ({
  ...rule,
  namaSales: sanitizeString(rule.namaSales || '').replace(/\s+/g, ' '),
  namaClient: sanitizeString(rule.namaClient || '').replace(/\s+/g, ' '),
  tiers: rule.tiers.map(t => ({ min: angka(t.min), nilai: angka(t.nilai) })),
});

export const validateFeeRule = (rule, rules = []) => {
  const e = {};
  const r = bersihkanRule(rule);
  if (!r.namaSales) e.namaSales = 'Wajib diisi';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.berlakuMulai || '')) e.berlakuMulai = 'Wajib diisi';
  if (!Object.values(FEE_JENIS).includes(r.jenis)) e.jenis = 'Pilih jenis fee';
  if (!Object.values(FEE_BASIS).includes(r.basis)) e.basis = 'Pilih dasar tier';

  if (r.tiers.length === 0) e.tiers = 'Minimal satu tier';
  r.tiers.forEach((t, i) => {
    if (e.tiers) return;
    if (!Number.isFinite(t.min) || t.min < 0) e.tiers = `Tier ${i + 1}: batas bawah tidak valid`;
    else if (i === 0 && t.min !== 0) e.tiers = 'Tier 1 harus mulai dari 0';
    else if (i > 0 && t.min <= r.tiers[i - 1].min) e.tiers = `Tier ${i + 1}: batas bawah harus lebih besar dari tier sebelumnya`;
    else if (!Number.isFinite(t.nilai) || t.nilai < 0) e.tiers = `Tier ${i + 1}: isi fee dengan angka 0 atau lebih`;
    else if (r.jenis === FEE_JENIS.PERSEN && t.nilai > 100) e.tiers = `Tier ${i + 1}: persentase maksimal 100`;
  });

  const kembar = r.aktif && rules.some(x => x.id !== r.id && x.aktif && x.berlakuMulai === r.berlakuMulai &&
    normalisasi(x.namaSales) === normalisasi(r.namaSales) && normalisasi(x.namaClient) === normalisasi(r.namaClient));
  if (kembar) e.umum = 'Sudah ada tarif aktif untuk sales, klien, dan tanggal mulai yang sama. Ubah tarif itu atau pakai tanggal lain.';
  return e;
};

export const cariRule = (rules, { namaSales, namaClient, tanggal }) => {
  const cocok = rules.filter(r => r.aktif && r.berlakuMulai <= tanggal && normalisasi(r.namaSales) === normalisasi(namaSales));
  const terbaru = (list) => list.slice().sort((a, b) => b.berlakuMulai.localeCompare(a.berlakuMulai))[0];
  const khusus = cocok.filter(r => r.namaClient && normalisasi(r.namaClient) === normalisasi(namaClient));
  return terbaru(khusus) || terbaru(cocok.filter(r => !r.namaClient)) || null;
};

// Total DPP yang sudah dibayar klien dalam bulan/tahun yang sama, sampai tanggal bayar tagihan ini.
// Untuk tanggal bayar yang sama, urutan ditentukan oleh waktu fee dikunci.
const akumulasiDpp = (rule, { namaSales, namaClient, tanggal, invoiceId, dikunciPada, spkData }) => {
  const periode = tanggal.slice(0, rule.basis === FEE_BASIS.BULAN ? 7 : 4);
  let total = 0;
  spkData.forEach(s => {
    if (normalisasi(s.namaSales) !== normalisasi(namaSales)) return;
    if (rule.namaClient && normalisasi(s.namaClient) !== normalisasi(namaClient)) return;
    (s.invoices || []).forEach(i => {
      const tgl = i.payment?.tanggal || '';
      if (i.id === invoiceId || !tgl) return;
      if (tgl === tanggal && dikunciPada && i.feeDetail?.dikunciPada > dikunciPada) return;
      if (tgl.startsWith(periode) && tgl <= tanggal) total += parseNominal(i.dpp);
    });
  });
  return total;
};

export const hitungFee = ({ rules, spkData = [], namaSales, namaClient, dpp, tanggal, invoiceId = null, dikunciPada = null }) => {
  const rule = cariRule(rules, { namaSales, namaClient, tanggal });
  if (!rule) return { ada: false, fee: 0 };
  const { dpp: d, pph23 } = calcInvoice(dpp);
  const dasarTier = rule.basis === FEE_BASIS.TAGIHAN
    ? d
    : d + akumulasiDpp(rule, { namaSales, namaClient, tanggal, invoiceId, dikunciPada, spkData });
  let tierKe = 0;
  rule.tiers.forEach((t, i) => { if (dasarTier >= t.min) tierKe = i; });
  const nilai = rule.tiers[tierKe].nilai;
  const fee = rule.jenis === FEE_JENIS.FLAT ? Math.round(nilai) : Math.round((d - pph23) * nilai / 100);
  return { ada: true, fee, detail: { ruleId: rule.id, jenis: rule.jenis, basis: rule.basis, nilai, tier: tierKe + 1, dasarTier, tanggal } };
};

export const labelNilai = (jenis, nilai) => (jenis === FEE_JENIS.FLAT
  ? 'Rp ' + Number(nilai).toLocaleString('id-ID')
  : Number(nilai).toLocaleString('id-ID', { maximumFractionDigits: 4 }) + '%');

// Dipakai saat pembayaran dicatat. Fee yang sudah dibayarkan ke sales tidak pernah dihitung ulang.
export const kunciFee = (invoice, spk, rules, spkData) => {
  if (invoice.feeAEStatus === FEE_STATUS.DIBAYAR) return invoice;
  const tanggal = invoice.payment?.tanggal || '';
  const samaTanggal = invoice.feeDetail?.tanggal === tanggal;
  const dikunciPada = samaTanggal ? invoice.feeDetail.dikunciPada : new Date().toISOString();
  const h = hitungFee({ rules, spkData, namaSales: spk.namaSales, namaClient: spk.namaClient, dpp: invoice.dpp, tanggal, invoiceId: invoice.id, dikunciPada });
  if (!h.ada && statusFee(invoice) === FEE_STATUS.DATA_LAMA && invoice.feeAEStatus === 'Done Payment') return invoice;
  return { ...invoice, feeAE: h.fee, feeDetail: h.ada ? { ...h.detail, dikunciPada } : null, feeAEStatus: h.ada ? FEE_STATUS.BELUM_DIBAYAR : FEE_STATUS.BELUM_DIATUR };
};

export const ruleTerpakai = (ruleId, spkData) =>
  spkData.some(s => (s.invoices || []).some(i => i.feeDetail?.ruleId === ruleId));
