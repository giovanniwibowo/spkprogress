// ─── SPK Status ───────────────────────────────────────────────────────────────
export const SPK_STATUS = {
  DRAFT: 'Draft',
  MENUNGGU: 'Menunggu SPK',
  AKTIF: 'Aktif',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
};
export const SPK_STATUS_COLOR = {
  'Draft': 'bg-gray-100 text-gray-700',
  'Menunggu SPK': 'bg-yellow-100 text-yellow-800',
  'Aktif': 'bg-blue-100 text-blue-800',
  'Selesai': 'bg-green-100 text-green-800',
  'Dibatalkan': 'bg-red-100 text-red-700',
};

// ─── Invoice Status ───────────────────────────────────────────────────────────
export const INVOICE_STATUS = {
  TERKIRIM: 'Terkirim',
  FAKTUR_TERKIRIM: 'Faktur Terkirim',
  DONE: 'Done Payment',
};
export const INVOICE_STATUS_COLOR = {
  'Terkirim': 'bg-blue-100 text-blue-800',
  'Faktur Terkirim': 'bg-purple-100 text-purple-800',
  'Done Payment': 'bg-green-100 text-green-800',
};

// ─── Billing Plan Status ──────────────────────────────────────────────────────
export const BILLING_STATUS = {
  BELUM: 'Belum Dibuat',
  DIBUAT: 'Invoice Dibuat',
  OVERDUE: 'Overdue',
};
export const BILLING_STATUS_COLOR = {
  'Belum Dibuat': 'bg-gray-100 text-gray-700',
  'Invoice Dibuat': 'bg-green-100 text-green-800',
  'Overdue': 'bg-red-100 text-red-700',
};

// ─── At-Risk Phases ───────────────────────────────────────────────────────────
export const AT_RISK_PHASE = {
  UPCOMING: 'Upcoming',
  DUE_TODAY: 'Due Today',
  OVERDUE: 'Overdue',
};

// ─── Faktur Masa Berlaku Status ───────────────────────────────────────────────
export const FAKTUR_STATUS = {
  BERLAKU: 'Berlaku',
  SEGERA: 'Segera Expired',
  KRITIS: 'Kritis',
  JATUH_TEMPO: 'Jatuh Tempo',
  EXPIRED: 'Expired',
};
export const FAKTUR_STATUS_COLOR = {
  'Berlaku': 'bg-green-100 text-green-800',
  'Segera Expired': 'bg-yellow-100 text-yellow-800',
  'Kritis': 'bg-orange-100 text-orange-800',
  'Jatuh Tempo': 'bg-red-100 text-red-700',
  'Expired': 'bg-red-200 text-red-900',
};

// ─── Roles ────────────────────────────────────────────────────────────────────
export const ROLES = { ADMIN: 'Admin', SALES: 'Sales', FINANCE: 'Finance' };
export const ROLE_COLOR = {
  'Admin': 'bg-purple-100 text-purple-800',
  'Sales': 'bg-blue-100 text-blue-800',
  'Finance': 'bg-green-100 text-green-800',
};

// ─── Activity Log ─────────────────────────────────────────────────────────────
export const ACTION_TYPE = { CREATE: 'CREATE', UPDATE: 'UPDATE', DELETE: 'DELETE' };
export const ACTION_TYPE_COLOR = {
  'CREATE': 'bg-green-100 text-green-800',
  'UPDATE': 'bg-blue-100 text-blue-800',
  'DELETE': 'bg-red-100 text-red-700',
};
export const LOG_KATEGORI = {
  SPK: 'SPK', INVOICE: 'Invoice', FAKTUR: 'Faktur Pajak',
  PEMBAYARAN: 'Pembayaran', BILLING: 'Billing Plan', USER: 'User', FEE_AE: 'Fee AE', TERMIN: 'Termin',
};

// ─── localStorage keys ────────────────────────────────────────────────────────
export const LS = {
  SPK: 'spk_data',
  USERS: 'spk_users',
  SESSION: 'spk_session',
  LOG: 'spk_activity_log',
  LOGIN_ATTEMPTS: 'spk_login_attempts',
  FEE_AE: 'spk_fee_ae',
  BATAS_FAKTUR: 'spk_batas_faktur',
};

// ─── Security constants ───────────────────────────────────────────────────────
export const SECURITY = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_MINUTES: 15,
  SESSION_TIMEOUT_MS: 30 * 60 * 1000, // 30 min
  SESSION_MAX_MS: 8 * 60 * 60 * 1000, // 8 hours
};

// ─── Demo users (seeded on first run) ────────────────────────────────────────
export const DEMO_USERS = [
  { id: 'u1', name: 'Admin Gio', email: 'admin@spkprogress.id', passwordHash: 'HASH_admin123', role: 'Admin', active: true, createdAt: '2026-01-01', lastLogin: null },
  { id: 'u2', name: 'Andi Wijaya', email: 'andi@spkprogress.id', passwordHash: 'HASH_sales123', role: 'Sales', active: true, createdAt: '2026-01-01', lastLogin: null },
  { id: 'u3', name: 'Rina Kusuma', email: 'rina@spkprogress.id', passwordHash: 'HASH_sales456', role: 'Sales', active: true, createdAt: '2026-01-01', lastLogin: null },
  { id: 'u4', name: 'Finance Team', email: 'finance@spkprogress.id', passwordHash: 'HASH_finance123', role: 'Finance', active: true, createdAt: '2026-01-01', lastLogin: null },
];

// Simple password map for demo (no real bcrypt in browser — this simulates it)
export const DEMO_PASSWORDS = {
  'admin@spkprogress.id': 'admin123',
  'andi@spkprogress.id': 'sales123',
  'rina@spkprogress.id': 'sales456',
  'finance@spkprogress.id': 'finance123',
};

// ─── Skema tagihan ────────────────────────────────────────────────────────────
// Gaji + Management Fee: PPN, PPh 23, dan fee AE dihitung dari management fee saja, bukan dari gaji.
export const SKEMA = { PENUH: 'Nilai Penuh', GAJI: 'Gaji + Management Fee' };
export const MFEE_BAWAAN = 10; // persen dari gaji
