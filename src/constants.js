// ─── SPK Status ───────────────────────────────────────────────────────────────
export const SPK_STATUS = {
  DRAFT: 'Draft', MENUNGGU: 'Menunggu SPK', AKTIF: 'Aktif',
  SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan',
};
export const SPK_STATUS_COLOR = {
  Draft: 'bg-gray-100 text-gray-700',
  'Menunggu SPK': 'bg-yellow-100 text-yellow-800',
  Aktif: 'bg-blue-100 text-blue-800',
  Selesai: 'bg-green-100 text-green-800',
  Dibatalkan: 'bg-red-100 text-red-700',
};

// ─── Invoice Status ───────────────────────────────────────────────────────────
export const INVOICE_STATUS = {
  TERKIRIM: 'Terkirim', FAKTUR_TERKIRIM: 'Faktur Terkirim', DONE: 'Done Payment',
};
export const INVOICE_STATUS_COLOR = {
  Terkirim: 'bg-blue-100 text-blue-800',
  'Faktur Terkirim': 'bg-purple-100 text-purple-800',
  'Done Payment': 'bg-green-100 text-green-800',
};

// ─── Billing Plan Status ──────────────────────────────────────────────────────
export const BILLING_STATUS = {
  BELUM: 'Belum Dibuat', DIBUAT: 'Invoice Dibuat', OVERDUE: 'Overdue',
};
export const BILLING_STATUS_COLOR = {
  'Belum Dibuat': 'bg-gray-100 text-gray-700',
  'Invoice Dibuat': 'bg-green-100 text-green-800',
  'Overdue': 'bg-red-100 text-red-700',
};

// ─── Invoice At-Risk ──────────────────────────────────────────────────────────
export const AT_RISK_PHASE = {
  UPCOMING: 'Upcoming', DUE_TODAY: 'Due Today', OVERDUE: 'Overdue',
};
export const AT_RISK_COLOR = {
  Upcoming:    { badge: 'bg-yellow-100 text-yellow-800', border: 'border-yellow-400', icon: '🟡' },
  'Due Today': { badge: 'bg-orange-100 text-orange-800', border: 'border-orange-500', icon: '🟠' },
  Overdue:     { badge: 'bg-red-100 text-red-700',       border: 'border-red-500',    icon: '🔴' },
};

// ─── Faktur Expiry Urgency ────────────────────────────────────────────────────
export const FAKTUR_URGENCY = {
  SAFE:     { label: 'Berlaku',              color: 'text-green-700',  bg: 'bg-green-50'  },
  WARNING:  { label: 'Segera Expired',       color: 'text-yellow-700', bg: 'bg-yellow-50' },
  CRITICAL: { label: 'Kritis',               color: 'text-orange-700', bg: 'bg-orange-50' },
  TODAY:    { label: 'Jatuh Tempo Hari Ini', color: 'text-red-700',    bg: 'bg-red-50'    },
  EXPIRED:  { label: 'EXPIRED',              color: 'text-red-800',    bg: 'bg-red-100'   },
};

// ─── Activity Log ─────────────────────────────────────────────────────────────
export const ACTION_TYPE = {
  CREATE: 'CREATE', UPDATE: 'UPDATE', DELETE: 'DELETE',
};
export const ACTION_TYPE_COLOR = {
  CREATE: 'bg-green-100 text-green-800',
  UPDATE: 'bg-blue-100 text-blue-800',
  DELETE: 'bg-red-100 text-red-700',
};
export const LOG_KATEGORI = [
  'SPK', 'Invoice', 'Faktur Pajak', 'Pembayaran', 'Billing Plan', 'User',
];

// ─── Roles ────────────────────────────────────────────────────────────────────
export const ROLES = { ADMIN: 'Admin', SALES: 'Sales', FINANCE: 'Finance' };
export const ROLE_COLOR = {
  Admin:   'bg-purple-100 text-purple-800',
  Sales:   'bg-blue-100 text-blue-800',
  Finance: 'bg-green-100 text-green-800',
};

// ─── Jenis ────────────────────────────────────────────────────────────────────
export const JENIS_CLIENT  = ['BUMN', 'Swasta'];
export const JENIS_TAGIHAN = ['Bulanan', 'Per Fitur Bulanan', 'Termin'];

// ─── Journey Pipeline ─────────────────────────────────────────────────────────
export const JOURNEY_STAGES = [
  { id: 'draft',    label: 'Pre-SPK / Draft',  color: '#9CA3AF', bg: '#F3F4F6' },
  { id: 'menunggu', label: 'Menunggu SPK',      color: '#F59E0B', bg: '#FEF3C7' },
  { id: 'aktif',    label: 'SPK Aktif',         color: '#3B82F6', bg: '#EFF6FF' },
  { id: 'invoice',  label: 'Invoice Terkirim',  color: '#60A5FA', bg: '#DBEAFE' },
  { id: 'faktur',   label: 'Faktur Terkirim',   color: '#8B5CF6', bg: '#EDE9FE' },
  { id: 'done',     label: 'Done Payment',      color: '#10B981', bg: '#D1FAE5' },
];

// ─── Seed Users ───────────────────────────────────────────────────────────────
export const SEED_USERS = [
  { id: 'u1', nama: 'Admin Utama',  email: 'admin@spkprogress.id',   password: 'admin123',   role: 'Admin',   aktif: true, createdAt: '2026-01-01' },
  { id: 'u2', nama: 'Andi Wijaya',  email: 'andi@spkprogress.id',    password: 'sales123',   role: 'Sales',   aktif: true, createdAt: '2026-01-01' },
  { id: 'u3', nama: 'Rina Kusuma',  email: 'rina@spkprogress.id',    password: 'sales456',   role: 'Sales',   aktif: true, createdAt: '2026-01-01' },
  { id: 'u4', nama: 'Finance Team', email: 'finance@spkprogress.id', password: 'finance123', role: 'Finance', aktif: true, createdAt: '2026-01-01' },
];

// ─── Seed SPKs ────────────────────────────────────────────────────────────────
export const SEED_SPKS = [
  {
    id: 'spk1', nomorSPK: 'SPK/2026/001', judulSPK: 'Pengembangan Sistem QRIS',
    namaClient: 'PT Bank Negara Indonesia', jenisClient: 'BUMN', namaPIC: 'Budi Santoso',
    groupClient: 'BNI Group', alamatClient: 'Jl. Jend. Sudirman No.1, Jakarta',
    tanggalTerbit: '2026-01-15', tanggalDiterima: '2026-01-20',
    periodeStart: '2026-02-01', periodeEnd: '2026-12-31',
    talents: [{ nama: 'Rizky Pratama', onboard: '2026-02-01', offboard: '' }],
    jenisPembayaran: 'Bulanan', rekening: '1234567890', namaSales: 'Andi Wijaya',
    nominalSPK: 240000000, status: 'Aktif', deskripsiRencana: 'Tagihan bulanan setiap akhir bulan',
    invoices: [
      {
        id: 'inv1', nomorInvoice: 'INV/2026/001', termin: 1, top: '30',
        dpp: 20000000, vat: 2200000, pph23: 400000, totalInvoice: 22200000,
        deliveryDate: '2026-02-28', deliveryMonth: 'Februari', deliveryYear: 2026,
        nomorResi: 'JNE001', status: 'Done Payment',
        faktur: { nomorFaktur: 'FP001', nominalFaktur: 22200000, tanggalFaktur: '2026-02-28', bulanFaktur: 'Februari', tahunFaktur: 2026 },
        fakturHistoris: [],
        payment: { nominalDiterima: 22200000, tanggalPayment: '2026-03-25', bulanPayment: 'Maret', tahunPayment: 2026, feeAE: 196000, statusFeeAE: 'Done Payment' },
        auditTrail: [],
      },
      {
        id: 'inv2', nomorInvoice: 'INV/2026/002', termin: 2, top: '30',
        dpp: 20000000, vat: 2200000, pph23: 400000, totalInvoice: 22200000,
        deliveryDate: '2026-03-31', deliveryMonth: 'Maret', deliveryYear: 2026,
        nomorResi: 'JNE002', status: 'Faktur Terkirim',
        faktur: { nomorFaktur: 'FP002', nominalFaktur: 22200000, tanggalFaktur: '2026-03-31', bulanFaktur: 'Maret', tahunFaktur: 2026 },
        fakturHistoris: [],
        payment: null, auditTrail: [],
      },
    ],
    billingPlan: [
      { id: 'bp1', termin: 3, estimasiTanggal: '2026-04-30', estimasiNominal: 20000000, keterangan: 'Tagihan April', status: 'Overdue', invoiceId: null },
      { id: 'bp2', termin: 4, estimasiTanggal: '2026-05-21', estimasiNominal: 20000000, keterangan: 'Tagihan Mei', status: 'Belum Dibuat', invoiceId: null },
    ],
    auditTrail: [],
  },
  {
    id: 'spk2', nomorSPK: 'SPK/2026/002', judulSPK: 'Talent Placement IT Support',
    namaClient: 'PT Telkom Indonesia', jenisClient: 'BUMN', namaPIC: 'Dian Permata',
    groupClient: 'Telkom Group', alamatClient: 'Jl. Japati No.1, Bandung',
    tanggalTerbit: '2026-02-01', tanggalDiterima: '2026-02-05',
    periodeStart: '2026-02-15', periodeEnd: '2026-08-15',
    talents: [{ nama: 'Ahmad Fauzi', onboard: '2026-02-15', offboard: '' }],
    jenisPembayaran: 'Bulanan', rekening: '0987654321', namaSales: 'Rina Kusuma',
    nominalSPK: 90000000, status: 'Aktif', deskripsiRencana: '',
    invoices: [],
    billingPlan: [
      { id: 'bp5', termin: 1, estimasiTanggal: '2026-05-22', estimasiNominal: 15000000, keterangan: '', status: 'Belum Dibuat', invoiceId: null },
    ],
    auditTrail: [],
  },
  {
    id: 'spk3', nomorSPK: '', judulSPK: '', namaClient: 'PT Astra International',
    jenisClient: 'Swasta', namaPIC: 'Hendra Wijaya', groupClient: 'Astra Group',
    alamatClient: '', tanggalTerbit: '', tanggalDiterima: '', periodeStart: '', periodeEnd: '',
    talents: [{ nama: 'Dewi Lestari', onboard: '2026-04-20', offboard: '' }],
    jenisPembayaran: '', rekening: '', namaSales: 'Andi Wijaya',
    nominalSPK: 0, status: 'Draft', deskripsiRencana: '',
    invoices: [], billingPlan: [], auditTrail: [],
  },
];
