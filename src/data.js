// ── helpers ────────────────────────────────────────────────
export const fmt = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

export const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const today = () => new Date().toISOString().split('T')[0];

export const daysDiff = (dateStr) => {
  if (!dateStr) return null;
  const diff = Math.floor((new Date() - new Date(dateStr)) / 86400000);
  return diff;
};

export const ageLabel = (days) => {
  if (days === null || days === undefined) return '—';
  if (days < 0) return `${Math.abs(days)} hari lagi`;
  if (days === 0) return 'Hari ini';
  return `${days} hari`;
};

export const ageColor = (days) => {
  if (days === null || days === undefined) return 'var(--text3)';
  if (days <= 14) return 'var(--green)';
  if (days <= 30) return 'var(--orange)';
  return 'var(--red)';
};

// X/N TOP generator
export const generateTOP = (totalTermin) => {
  const n = parseInt(totalTermin) || 1;
  return Array.from({ length: n }, (_, i) => `${i + 1}/${n}`);
};

// Kalkulasi pajak otomatis dari DPP
export const calcPajak = (dpp) => {
  const d = parseFloat(dpp) || 0;
  const dppLainLain = Math.round(d * 11 / 12);
  const vat = Math.round(d * 0.11);
  const total = d + vat;
  const pph23 = Math.round(d * 0.02);
  return { dpp: d, dppLainLain, vat, total, pph23 };
};

export const calcFeeAE = (dpp, pph23) => {
  const d = parseFloat(dpp) || 0;
  const p = parseFloat(pph23) || 0;
  return Math.round(0.01 * (d - p));
};

// Status helpers
export const STATUS = {
  DRAFT: 'Draft',
  TERKIRIM: 'Terkirim',
  FAKTUR: 'Faktur Terkirim',
  DONE: 'Done Payment',
};

export const statusColor = (s) => {
  if (s === STATUS.DONE) return { bg: 'var(--green-bg)', text: 'var(--green)' };
  if (s === STATUS.FAKTUR) return { bg: 'var(--purple-bg)', text: 'var(--purple)' };
  if (s === STATUS.TERKIRIM) return { bg: 'var(--orange-bg)', text: 'var(--orange)' };
  return { bg: 'rgba(100,116,139,0.15)', text: 'var(--text3)' };
};

// ── seed data ───────────────────────────────────────────────
export const SEED_DATA = [
  {
    id: 'SPK-2026-001',
    nomorSPK: 'B.1242/P-DRB/03/2026',
    judulSPK: 'Pengadaan QA QRIS Tap Integration Platform',
    namaClient: 'PT Telkom Indonesia',
    jenisClient: 'BUMN',
    namaPIC: 'Budi Santoso',
    groupClient: 'Telkom Group',
    alamatClient: 'Jl. Japati No.1, Bandung 40133',
    tglTerbitSPK: '2026-03-16',
    tglDiterimaSPK: '2026-03-18',
    periodeSPK: '6 bulan (Mar–Sep 2026)',
    talents: [
      { nama: 'Rizky Firmansyah', onboard: '2026-03-20', offboard: '' },
      { nama: 'Annisa Putri', onboard: '2026-03-20', offboard: '' },
    ],
    jenisTagihan: 'Bulanan',
    periodePenagihan: 'Bulanan per bulan berjalan',
    deskripsiPenagihan: 'Invoice dikirim tiap akhir bulan',
    namaSales: 'Giovanni Wibowo',
    rekeningPembayaran: 'BCA 123-456-7890 a/n PT Entrepreneur Trust Digital',
    nominalSPK: 289710000,
    totalTermin: 6,
    termin: [
      {
        id: 't1', no: 1, deskripsi: 'Bulan ke-1 (Maret 2026)',
        top: '1/6', tglJadwal: '2026-03-31',
        nominalDPP: 43500000,
        invoice: { nomorInvoice: 'INV/2026/03/001', deliveryDate: '2026-03-31', nomorResi: 'JNE-2026-001' },
        faktur: { nomorFaktur: '010.001-26.00000001', tglFaktur: '2026-04-02' },
        payment: { nominalDiterima: 45285000, tglPayment: '2026-04-20', buktiBayar: 'bukti_maret.pdf', statusFeeAE: 'Done Payment' },
        status: STATUS.DONE,
      },
      {
        id: 't2', no: 2, deskripsi: 'Bulan ke-2 (April 2026)',
        top: '2/6', tglJadwal: '2026-04-30',
        nominalDPP: 43500000,
        invoice: { nomorInvoice: 'INV/2026/04/001', deliveryDate: '2026-04-30', nomorResi: '' },
        faktur: { nomorFaktur: '010.001-26.00000012', tglFaktur: '2026-05-02' },
        payment: null,
        status: STATUS.FAKTUR,
      },
      {
        id: 't3', no: 3, deskripsi: 'Bulan ke-3 (Mei 2026)',
        top: '3/6', tglJadwal: '2026-05-31',
        nominalDPP: 43500000,
        invoice: null, faktur: null, payment: null,
        status: STATUS.DRAFT,
      },
      {
        id: 't4', no: 4, deskripsi: 'Bulan ke-4 (Juni 2026)', top: '4/6', tglJadwal: '2026-06-30',
        nominalDPP: 43500000, invoice: null, faktur: null, payment: null, status: STATUS.DRAFT,
      },
      {
        id: 't5', no: 5, deskripsi: 'Bulan ke-5 (Juli 2026)', top: '5/6', tglJadwal: '2026-07-31',
        nominalDPP: 43500000, invoice: null, faktur: null, payment: null, status: STATUS.DRAFT,
      },
      {
        id: 't6', no: 6, deskripsi: 'Bulan ke-6 (Agustus 2026)', top: '6/6', tglJadwal: '2026-08-31',
        nominalDPP: 43500000, invoice: null, faktur: null, payment: null, status: STATUS.DRAFT,
      },
    ],
  },
  {
    id: 'SPK-2026-002',
    nomorSPK: 'PKS/2026/BRI/045',
    judulSPK: 'Pengembangan Fitur Mobile Banking BRImo',
    namaClient: 'PT Bank Rakyat Indonesia',
    jenisClient: 'BUMN',
    namaPIC: 'Dewi Rahayu',
    groupClient: 'BRI Group',
    alamatClient: 'Jl. Jend. Sudirman Kav. 44-46, Jakarta 10210',
    tglTerbitSPK: '2026-01-10',
    tglDiterimaSPK: '2026-01-15',
    periodeSPK: '3 termin (Jan–Jun 2026)',
    talents: [
      { nama: 'Hendra Wijaya', onboard: '2026-01-20', offboard: '' },
    ],
    jenisTagihan: 'Termin',
    periodePenagihan: '3 termin berdasarkan milestone',
    deskripsiPenagihan: 'DP 30%, Progress 40%, Pelunasan 30%',
    namaSales: 'Giovanni Wibowo',
    rekeningPembayaran: 'Mandiri 088-000-1234567 a/n PT Entrepreneur Trust Digital',
    nominalSPK: 330750000,
    totalTermin: 3,
    termin: [
      {
        id: 't1', no: 1, deskripsi: 'Termin 1 — DP 30%',
        top: '1/3', tglJadwal: '2026-01-20',
        nominalDPP: 89325000,
        invoice: { nomorInvoice: 'INV/2026/01/005', deliveryDate: '2026-01-20', nomorResi: 'TIKI-001' },
        faktur: { nomorFaktur: '010.001-26.00000055', tglFaktur: '2026-01-22' },
        payment: { nominalDiterima: 97966350, tglPayment: '2026-02-05', buktiBayar: 'bukti_dp_bri.jpg', statusFeeAE: 'Done Payment' },
        status: STATUS.DONE,
      },
      {
        id: 't2', no: 2, deskripsi: 'Termin 2 — Progress 40%',
        top: '2/3', tglJadwal: '2026-03-31',
        nominalDPP: 119100000,
        invoice: { nomorInvoice: 'INV/2026/03/008', deliveryDate: '2026-03-31', nomorResi: '' },
        faktur: null, payment: null,
        status: STATUS.TERKIRIM,
      },
      {
        id: 't3', no: 3, deskripsi: 'Termin 3 — Pelunasan 30%',
        top: '3/3', tglJadwal: '2026-06-30',
        nominalDPP: 89325000,
        invoice: null, faktur: null, payment: null,
        status: STATUS.DRAFT,
      },
    ],
  },
];
