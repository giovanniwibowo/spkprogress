// ─── Status SPK ────────────────────────────────────────────
export const SPK_STATUS = {
  DRAFT:       'Draft',
  MENUNGGU:    'Menunggu SPK',
  AKTIF:       'Aktif',
  SELESAI:     'Selesai',
  DIBATALKAN:  'Dibatalkan',
};

// ─── Status Invoice ────────────────────────────────────────
export const INV_STATUS = {
  TERKIRIM:  'Terkirim',
  FAKTUR:    'Faktur Terkirim',
  DONE:      'Done Payment',
};

// ─── Badge colors ──────────────────────────────────────────
export const SPK_COLOR = {
  [SPK_STATUS.DRAFT]:      '#64748B',
  [SPK_STATUS.MENUNGGU]:   '#F97316',
  [SPK_STATUS.AKTIF]:      '#3B82F6',
  [SPK_STATUS.SELESAI]:    '#22C55E',
  [SPK_STATUS.DIBATALKAN]: '#EF4444',
};

export const INV_COLOR = {
  [INV_STATUS.TERKIRIM]: '#3B82F6',
  [INV_STATUS.FAKTUR]:   '#A855F7',
  [INV_STATUS.DONE]:     '#22C55E',
};

export const AGE_COLOR = (days) => {
  if (days <= 30) return '#22C55E';
  if (days <= 60) return '#EAB308';
  if (days <= 90) return '#F97316';
  return '#EF4444';
};

// ─── Journey stages ────────────────────────────────────────
export const JOURNEY = [
  { key: 'draft',    label: 'Pre-SPK / Draft',     color: '#64748B', bg: '#1E293B' },
  { key: 'menunggu', label: 'Menunggu SPK',         color: '#F97316', bg: '#2D1B09' },
  { key: 'aktif',    label: 'SPK Aktif',            color: '#3B82F6', bg: '#0D1F3C' },
  { key: 'invoice',  label: 'Invoice Terkirim',     color: '#60A5FA', bg: '#0D2040' },
  { key: 'faktur',   label: 'Faktur Terkirim',      color: '#A855F7', bg: '#1E0D3C' },
  { key: 'done',     label: 'Done Payment',         color: '#22C55E', bg: '#0D2D1A' },
];

// ─── Seed data ─────────────────────────────────────────────
const today = new Date();
const fmt = (d) => d.toISOString().split('T')[0];
const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };
const daysFrom = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };

export const SEED_SPK = [
  {
    id: 'spk-001',
    nomorSPK: 'SPK/2026/03/001',
    judulSPK: 'Pengembangan Sistem Monitoring Aset',
    namaClient: 'PT Pertamina (Persero)',
    jenisClient: 'BUMN',
    namaPIC: 'Budi Santoso',
    groupClient: 'Pertamina Group',
    alamatClient: 'Jl. Medan Merdeka Timur No.1A, Jakarta 10110',
    tglTerbitSPK: '2026-03-01',
    tglDiterimaSPK: '2026-03-05',
    periodeSPK: '2026-03-01 s/d 2026-08-31',
    talents: [
      { nama: 'Rizky Pratama', onboard: '2026-03-10', offboard: '' },
      { nama: 'Siti Rahayu', onboard: '2026-03-15', offboard: '' },
    ],
    jenisTagihan: 'Bulanan',
    periodePenagihan: 'Bulanan setiap akhir bulan',
    deskripsiPenagihan: 'Tagihan dikirim paling lambat tanggal 25 setiap bulan',
    namaSales: 'Andi Wijaya',
    rekeningPembayaran: 'BCA 088-301-4567 a/n PT Teknologi Andal',
    nominalSPK: 300000000,
    statusSPK: SPK_STATUS.AKTIF,
    invoices: [
      {
        id: 'inv-001a',
        nomorInvoice: 'INV/2026/03/001',
        terminKe: 1,
        top: '1/6',
        nominalDPP: 50000000,
        deliveryDate: daysAgo(45),
        nomorResi: 'JNE-20260325001',
        status: INV_STATUS.DONE,
        faktur: {
          nomorFaktur: '010.001-26.00000101',
          nominalFaktur: 55500000,
          tglFaktur: daysAgo(40),
        },
        payment: {
          nominalDiterima: 55500000,
          tglPayment: daysAgo(15),
          statusFeeAE: 'Done Payment',
        },
      },
      {
        id: 'inv-001b',
        nomorInvoice: 'INV/2026/04/003',
        terminKe: 2,
        top: '2/6',
        nominalDPP: 50000000,
        deliveryDate: daysAgo(12),
        nomorResi: 'JNE-20260425002',
        status: INV_STATUS.FAKTUR,
        faktur: {
          nomorFaktur: '010.001-26.00000142',
          nominalFaktur: 55500000,
          tglFaktur: daysAgo(10),
        },
        payment: null,
      },
    ],
  },
  {
    id: 'spk-002',
    nomorSPK: 'SPK/2026/04/007',
    judulSPK: 'Integrasi API Core Banking v3',
    namaClient: 'PT Bank Mandiri (Persero) Tbk',
    jenisClient: 'BUMN',
    namaPIC: 'Dewi Kurniawan',
    groupClient: 'Mandiri Group',
    alamatClient: 'Jl. Jend. Gatot Subroto Kav. 36-38, Jakarta 12190',
    tglTerbitSPK: '2026-04-10',
    tglDiterimaSPK: '2026-04-14',
    periodeSPK: '2026-04-15 s/d 2026-10-14',
    talents: [{ nama: 'Hendra Wijaya', onboard: '2026-04-15', offboard: '' }],
    jenisTagihan: 'Termin',
    periodePenagihan: '3 termin berdasarkan milestone',
    deskripsiPenagihan: 'DP 30%, Progres 40%, Pelunasan 30%',
    namaSales: 'Rina Kusuma',
    rekeningPembayaran: 'Mandiri 133-000-8765432 a/n PT Teknologi Andal',
    nominalSPK: 480000000,
    statusSPK: SPK_STATUS.AKTIF,
    invoices: [
      {
        id: 'inv-002a',
        nomorInvoice: 'INV/2026/04/008',
        terminKe: 1,
        top: '1/3',
        nominalDPP: 144000000,
        deliveryDate: daysAgo(20),
        nomorResi: 'TIKI-20260420001',
        status: INV_STATUS.TERKIRIM,
        faktur: null,
        payment: null,
      },
    ],
  },
  {
    id: 'spk-003',
    nomorSPK: '',
    judulSPK: '',
    namaClient: 'PT Telkomsel',
    jenisClient: 'BUMN',
    namaPIC: 'Agus Prasetyo',
    groupClient: 'Telkom Group',
    alamatClient: '',
    tglTerbitSPK: '',
    tglDiterimaSPK: '',
    periodeSPK: '',
    talents: [{ nama: 'Maya Sari', onboard: daysAgo(18), offboard: '' }],
    jenisTagihan: '',
    periodePenagihan: '',
    deskripsiPenagihan: 'Talent sudah onboard, menunggu SPK formal dari client',
    namaSales: 'Andi Wijaya',
    rekeningPembayaran: '',
    nominalSPK: 0,
    statusSPK: SPK_STATUS.DRAFT,
    invoices: [],
  },
  {
    id: 'spk-004',
    nomorSPK: '',
    judulSPK: '',
    namaClient: 'PT Angkasa Pura II',
    jenisClient: 'BUMN',
    namaPIC: 'Fajar Nugroho',
    groupClient: '',
    alamatClient: 'Gedung 600 Bandara Soekarno-Hatta, Tangerang',
    tglTerbitSPK: '',
    tglDiterimaSPK: '',
    periodeSPK: '',
    talents: [{ nama: 'Doni Setiawan', onboard: daysAgo(5), offboard: '' }],
    jenisTagihan: '',
    periodePenagihan: '',
    deskripsiPenagihan: 'Menunggu review legal SPK dari client',
    namaSales: 'Rina Kusuma',
    rekeningPembayaran: '',
    nominalSPK: 0,
    statusSPK: SPK_STATUS.MENUNGGU,
    invoices: [],
  },
];

export const SEED_USERS = [
  { id: 'u1', nama: 'Super Admin',   email: 'admin@spkprogress.id',   password: 'admin123',   role: 'Admin',   status: 'Aktif' },
  { id: 'u2', nama: 'Andi Wijaya',   email: 'andi@spkprogress.id',    password: 'sales123',   role: 'Sales',   status: 'Aktif' },
  { id: 'u3', nama: 'Rina Kusuma',   email: 'rina@spkprogress.id',    password: 'sales456',   role: 'Sales',   status: 'Aktif' },
  { id: 'u4', nama: 'Dian Finance',  email: 'finance@spkprogress.id', password: 'finance123', role: 'Finance', status: 'Aktif' },
];
