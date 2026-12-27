import * as XLSX from 'xlsx';
import { INVOICE_STATUS, LS, SECURITY, DEMO_USERS, DEMO_PASSWORDS, MFEE_BAWAAN, SKEMA } from './constants';
import { bacaDaftar, bacaData, bacaSesi, hapusSesi, tulisData, tulisSesi } from './storage';
import { cariBatas } from './batasFaktur';

// ═══════════════════════════════════════════════════════════════════════════════
// SECURITY UTILS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * [SEC-FIX] Sanitize string: strip HTML tags to prevent stored XSS.
 * React JSX auto-escapes rendering, but we sanitize at storage time for defense-in-depth.
 */
export const sanitizeString = (val) => {
  if (typeof val !== 'string') return val;
  return val
    .replace(/<[^>]*>/g, '')           // strip HTML tags
    .replace(/javascript:/gi, '')       // strip js: protocol
    .replace(/on\w+\s*=/gi, '')        // strip event handlers
    .trim();
};

/**
 * [SEC-FIX] Prevent Excel formula injection.
 * Prefix cells starting with = + - @ with a single quote to force text.
 */
export const sanitizeForExcel = (val) => {
  if (typeof val !== 'string') return val;
  const dangerous = ['=', '+', '-', '@', '\t', '\r'];
  if (dangerous.includes(val.charAt(0))) return "'" + val;
  return val;
};

/**
 * [SEC-FIX] Parse nominal safely — always parseFloat, never string replace.
 * Fixes the historical bug where replace(/\D/g,'') truncated decimals.
 */
export const parseNominal = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? Math.max(0, val) : 0;
  // Teks: kenali "300.000.000", "Rp 1.234.567,89", "1,234,567.89", dan "1234567.89".
  let s = String(val).replace(/rp\.?/i, '').replace(/\s/g, '');
  const titik = s.split('.').length - 1;
  const koma = s.split(',').length - 1;
  if (titik && koma) {
    const desimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    s = s.split(desimal === ',' ? '.' : ',').join('').replace(',', '.');
  } else if (titik || koma) {
    const pemisah = titik ? '.' : ',';
    const ribuan = titik + koma > 1 || /[.,]\d{3}$/.test(s);
    s = ribuan ? s.split(pemisah).join('') : s.replace(',', '.');
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : Math.max(0, n); // reject negatives
};

/**
 * [SEC-FIX] Generate a simple session ID (random, not guessable).
 */
export const generateSessionId = () => {
  const arr = new Uint8Array(16);
  window.crypto.getRandomValues(arr);
  return 'sess_' + Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
};

/**
 * [SEC-FIX] Generate record integrity checksum (lightweight, not cryptographic — 
 * deters casual DevTools manipulation, documents tampering in Activity Log).
 */
export const computeChecksum = (obj) => {
  const str = JSON.stringify(obj, Object.keys(obj).sort());
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + ch;
    hash |= 0;
  }
  return (hash >>> 0).toString(16);
};

export const tanggalLokal = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Tanggal dari Excel: nomor seri, "dd/mm/yyyy", atau "yyyy-mm-dd". Hasil kosong berarti tidak terbaca.
export const parseTanggal = (val) => {
  // Tanggal Excel berupa angka urut hari. Di luar tahun 2000-2100 berarti bukan tanggal, misalnya 20261221.
  if (typeof val === 'number') return !(val >= 36526 && val < 73051) ? '' : new Date(Math.round((val - 25569) * 86400000)).toISOString().slice(0, 10);
  const t = String(val ?? '').trim();
  let m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  let bagian = m && [m[3], m[2], m[1]];
  if (!m) { m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); bagian = m && [m[1], m[2], m[3]]; }
  if (!bagian) return '';
  const iso = `${bagian[0]}-${bagian[1].padStart(2, '0')}-${bagian[2].padStart(2, '0')}`;
  const d = new Date(iso + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
};

// Perbandingan nama atau nomor tanpa membedakan huruf besar dan spasi berlebih.
export const normalisasi = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const verifyChecksum = (obj) => {
  const { _checksum, ...rest } = obj;
  if (!_checksum) return false; // no checksum = tampered
  return computeChecksum(rest) === _checksum;
};

export const addChecksum = (obj) => {
  const { _checksum: _old, ...rest } = obj; // remove old before recomputing
  return { ...rest, _checksum: computeChecksum(rest) };
};

// ═══════════════════════════════════════════════════════════════════════════════
// LOGIN LOCKOUT  [SEC-FIX: brute force prevention]
// ═══════════════════════════════════════════════════════════════════════════════

export const getLoginAttempts = (email) => {
  try {
    const all = (bacaData(LS.LOGIN_ATTEMPTS, null) || {});
    return all[email] || { count: 0, lockedUntil: null };
  } catch { return { count: 0, lockedUntil: null }; }
};

export const recordFailedLogin = (email) => {
  try {
    const all = (bacaData(LS.LOGIN_ATTEMPTS, null) || {});
    const cur = all[email] || { count: 0, lockedUntil: null };
    const newCount = cur.count + 1;
    all[email] = {
      count: newCount,
      lockedUntil: newCount >= SECURITY.MAX_LOGIN_ATTEMPTS
        ? Date.now() + SECURITY.LOCKOUT_MINUTES * 60 * 1000
        : cur.lockedUntil,
    };
    tulisData(LS.LOGIN_ATTEMPTS, all);
    return all[email];
  } catch { return { count: 1, lockedUntil: null }; }
};

export const clearLoginAttempts = (email) => {
  try {
    const all = (bacaData(LS.LOGIN_ATTEMPTS, null) || {});
    delete all[email];
    tulisData(LS.LOGIN_ATTEMPTS, all);
  } catch { /* noop */ }
};

export const isLockedOut = (email) => {
  const { lockedUntil } = getLoginAttempts(email);
  if (!lockedUntil) return false;
  if (Date.now() < lockedUntil) return true;
  clearLoginAttempts(email); // auto-expire
  return false;
};

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH  [SEC-FIX: integrity-aware session]
// ═══════════════════════════════════════════════════════════════════════════════

export const seedUsers = () => {
  if (loadUsers().length === 0) {
    tulisData(LS.USERS, DEMO_USERS);
  }
};

export const loadUsers = () => {
  return bacaDaftar(LS.USERS);
};

export const saveUsers = (users) => {
  tulisData(LS.USERS, users);
};

/**
 * [SEC-FIX] Login: lockout check, verify password, store minimal session.
 * Session stores userId + sessionId + timestamps. Role is re-read from users store on every load.
 */
export const attemptLogin = (email, password) => {
  if (isLockedOut(email)) {
    const { lockedUntil } = getLoginAttempts(email);
    const mins = Math.ceil((lockedUntil - Date.now()) / 60000);
    return { ok: false, error: `Akun terkunci ${mins} menit lagi akibat terlalu banyak percobaan gagal.` };
  }
  const users = loadUsers();
  const user = users.find(u => u.email === email && u.active);
  if (!user) {
    recordFailedLogin(email);
    return { ok: false, error: 'Email atau password salah.' };
  }
  // In a real app: bcrypt.compare(password, user.passwordHash)
  // Demo: use DEMO_PASSWORDS map
  const correctPassword = DEMO_PASSWORDS[email];
  // For users added via User Management, use stored plaintext stub in passwordHash for now
  const passwordMatch = correctPassword
    ? password === correctPassword
    : password === user.passwordHash;
  if (!passwordMatch) {
    const attempt = recordFailedLogin(email);
    const remaining = SECURITY.MAX_LOGIN_ATTEMPTS - attempt.count;
    if (remaining <= 0) return { ok: false, error: `Akun terkunci ${SECURITY.LOCKOUT_MINUTES} menit akibat terlalu banyak percobaan gagal.` };
    return { ok: false, error: `Email atau password salah. Sisa percobaan: ${remaining}` };
  }
  clearLoginAttempts(email);
  const sessionId = generateSessionId();
  const now = Date.now();
  const session = { userId: user.id, sessionId, loginAt: now, lastActivity: now };
  tulisSesi(LS.SESSION, session); // [SEC-FIX] sessionStorage resets on tab close
  // update lastLogin
  const updatedUsers = users.map(u => u.id === user.id ? { ...u, lastLogin: new Date().toISOString() } : u);
  saveUsers(updatedUsers);
  return { ok: true, session };
};

/**
 * [SEC-FIX] Get current user — always re-read role from users store, never trust session role.
 * Validates session timeout.
 */
export const getCurrentUser = ({ catatAktivitas = true } = {}) => {
  try {
    const session = bacaSesi(LS.SESSION, null);
    if (!session) return null;
    const now = Date.now();
    // Check absolute session max (8h)
    if (now - session.loginAt > SECURITY.SESSION_MAX_MS) {
      hapusSesi(LS.SESSION);
      return null;
    }
    // Check inactivity timeout (30min)
    if (now - session.lastActivity > SECURITY.SESSION_TIMEOUT_MS) {
      hapusSesi(LS.SESSION);
      return null;
    }
    // [SEC-FIX] Re-read role from users store — never trust session-stored role
    const users = loadUsers();
    const user = users.find(u => u.id === session.userId && u.active);
    if (!user) { hapusSesi(LS.SESSION); return null; }
    // Update lastActivity
    if (catatAktivitas) tulisSesi(LS.SESSION, { ...session, lastActivity: now });
    return { ...user, sessionId: session.sessionId };
  } catch { return null; }
};

export const logout = () => {
  hapusSesi(LS.SESSION);
};

// ═══════════════════════════════════════════════════════════════════════════════
// SPK DATA
// ═══════════════════════════════════════════════════════════════════════════════

export const loadSPK = () => {
  return bacaDaftar(LS.SPK);
};

/**
 * [SEC-FIX] Save SPK with checksum on each record and sanitized string fields.
 */
export const saveSPK = (data) => {
  const sanitized = data.map(spk => {
    const clean = { ...spk };
    // Sanitize key text fields
    ['namaClient','judulSPK','nomorSPK','namaPIC','groupClient','alamatClient','namaSales','deskripsi','rekeningPembayaran'].forEach(f => {
      if (typeof clean[f] === 'string') clean[f] = sanitizeString(clean[f]);
    });
    if (Array.isArray(clean.talents)) {
      clean.talents = clean.talents.map(t => ({
        ...t,
        nama: sanitizeString(t.nama || ''),
      }));
    }
    return addChecksum(clean);
  });
  tulisData(LS.SPK, sanitized);
};

/**
 * [SEC-FIX] Load SPK with tamper detection.
 * Returns data with a _tampered flag on records that fail checksum.
 */
export const loadSPKWithIntegrityCheck = () => {
  const data = loadSPK();
  return data.map(spk => {
    const hasil = verifyChecksum(spk) ? spk : { ...spk, _tampered: true };
    // Isi yang bukan objek dilewati dan SPK-nya ditandai, supaya satu baris rusak tidak menghentikan aplikasi
    const bersih = {};
    ['invoices', 'termins', 'talents'].forEach(k => {
      if (hasil[k] === undefined || hasil[k] === null) return;
      const isi = Array.isArray(hasil[k]) ? hasil[k].filter(o => o && typeof o === 'object') : [];
      if (!Array.isArray(hasil[k]) || isi.length !== hasil[k].length) bersih[k] = isi;
    });
    return Object.keys(bersih).length ? { ...hasil, ...bersih, _tampered: true } : hasil;
  });
};

// ═══════════════════════════════════════════════════════════════════════════════
// ACTIVITY LOG  [SEC-FIX: immutability enforced, no UI delete/edit]
// ═══════════════════════════════════════════════════════════════════════════════

export const loadActivityLog = () => {
  return bacaDaftar(LS.LOG);
};

/**
 * [SEC-FIX] addActivityLog — append-only. Never exposes edit/delete.
 * Sanitizes aksi, oldValue, newValue before storing.
 */
export const addActivityLog = ({ userId, userName, userRole, sessionId, actionType, kategori, aksi, oldValue = '', newValue = '', referensiId = '', referensiLabel = '' }) => {
  const entry = {
    id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    timestamp: new Date().toISOString(),
    sessionId: sessionId || '',
    userId,
    userName: sanitizeString(userName),
    userRole,
    actionType,
    kategori,
    aksi: sanitizeString(aksi),
    oldValue: typeof oldValue === 'object' ? JSON.stringify(oldValue) : sanitizeString(String(oldValue)),
    newValue: typeof newValue === 'object' ? JSON.stringify(newValue) : sanitizeString(String(newValue)),
    referensiId,
    referensiLabel: sanitizeString(String(referensiLabel)),
  };
  const existing = loadActivityLog();
  existing.push(entry);
  tulisData(LS.LOG, existing);
};

// ═══════════════════════════════════════════════════════════════════════════════
// CALCULATIONS  [SEC-FIX: always derive from source, parseFloat everywhere]
// ═══════════════════════════════════════════════════════════════════════════════

// dpp adalah dasar pajak. Pada skema Gaji + Management Fee, dpp = management fee dan gaji ditagihkan tanpa pajak.
export const calcInvoice = (dpp, gaji = 0) => {
  const d = parseNominal(dpp);
  const g = parseNominal(gaji);
  const vat = Math.round(d * 0.11);
  const pph23 = Math.round(d * 0.02);
  const total = g + d + vat;
  return { dpp: d, gaji: g, vat, pph23, total };
};

// BUMN menyetor PPN sendiri, jadi yang diterima DPP - PPh 23. Swasta membayar DPP + PPN - PPh 23. Gaji selalu diterima utuh.
export const kasDiharapkan = (dpp, jenisClient, gaji = 0) => {
  const { dpp: d, gaji: g, vat, pph23 } = calcInvoice(dpp, gaji);
  return Math.round(g + (jenisClient === 'BUMN' ? d - pph23 : d + vat - pph23));
};
export const kasInvoice = (inv, spk) => kasDiharapkan(inv.dpp, spk.jenisClient, inv.gaji);

// Nilai tagihan sebelum PPN, yaitu angka yang dibandingkan dengan nominal SPK dan nilai termin
export const nilaiTagihan = (inv) => parseNominal(inv.dpp) + parseNominal(inv.gaji);

export const persenSah = (p) => Number(p) >= 1 && Number(p) <= 100;

// Memecah nilai termin menjadi gaji dan dasar pajak sesuai skema SPK
export const pecahNilai = (nilai, spk) => {
  const n = Math.round(parseNominal(nilai));
  if (spk.skemaTagihan !== SKEMA.GAJI) return { gaji: 0, dpp: n };
  const p = persenSah(spk.persenMfee) ? Number(spk.persenMfee) : 0;
  const dpp = Math.round(n * p / (100 + p));
  return { gaji: n - dpp, dpp };
};

export const formatRp = (n) => {
  const num = parseNominal(n);
  return 'Rp ' + num.toLocaleString('id-ID');
};

// ═══════════════════════════════════════════════════════════════════════════════
// DATE / AGING
// ═══════════════════════════════════════════════════════════════════════════════

export const diffDays = (dateStr) => {
  if (!dateStr) return null;
  // Selisih tanggal kalender lokal, supaya umur tidak meleset sehari sebelum pukul 07.00 WIB
  const d = Date.parse(String(dateStr).slice(0, 10) + 'T00:00:00Z');
  if (isNaN(d)) return null;
  return Math.round((Date.parse(tanggalLokal() + 'T00:00:00Z') - d) / 86400000);
};

export const getAgingBucket = (days) => {
  if (days === null) return '-';
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '>90';
};

export const getAgingColor = (days) => {
  if (days === null) return '';
  if (days <= 30) return 'text-green-700';
  if (days <= 60) return 'text-yellow-700';
  if (days <= 90) return 'text-orange-600';
  return 'text-red-700';
};

// Batas faktur mengikuti aturan klien. Hasil null berarti klien itu tidak punya batas.
export const getFakturStatus = (tanggalFaktur, namaClient, hariIni = tanggalLokal()) => {
  const batas = cariBatas(namaClient);
  if (!batas || !/^\d{4}-\d{2}-\d{2}$/.test(tanggalFaktur || '') || Number.isNaN(Date.parse(tanggalFaktur))) return null;
  const [y, m] = tanggalFaktur.split('-').map(Number);
  const expired = new Date(Date.UTC(y, m, batas));
  const sisa = Math.round((expired - Date.parse(hariIni + 'T00:00:00Z')) / 86400000);
  let status;
  if (sisa < 0) status = 'Expired';
  else if (sisa === 0) status = 'Jatuh Tempo';
  else if (sisa <= 3) status = 'Kritis';
  else if (sisa <= 7) status = 'Segera Expired';
  else status = 'Berlaku';
  return { sisa, status, tanggalExpired: expired.toISOString().slice(0, 10) };
};

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORT EXCEL  [SEC-FIX: formula injection sanitization applied]
// ═══════════════════════════════════════════════════════════════════════════════

export const exportSPKToExcel = (spkList) => {
  const rows = spkList.map(s => ({
    'Nomor SPK': sanitizeForExcel(s.nomorSPK || ''),
    'Judul SPK': sanitizeForExcel(s.judulSPK || ''),
    'Status SPK': s.status || '',
    'Nama Client': sanitizeForExcel(s.namaClient || ''),
    'Jenis Client': s.jenisClient || '',
    'Nama PIC': sanitizeForExcel(s.namaPIC || ''),
    'Nama Sales': sanitizeForExcel(s.namaSales || ''),
    'Nama Talent': (s.talents || []).map(t => sanitizeForExcel(t.nama)).join(', '),
    'Tanggal Onboard': s.talents?.[0]?.onboard || '',
    'Nominal SPK': parseNominal(s.nominalSPK),
    'Jenis Tagihan': s.jenisTagihan || '',
    'Skema Tagihan': s.skemaTagihan || SKEMA.PENUH,
    'Management Fee (%)': s.skemaTagihan === SKEMA.GAJI ? s.persenMfee : '',
    'Tanggal SPK Diterima': s.tanggalDiterima || '',
    'Jumlah Invoice': (s.invoices || []).length,
    'Total Terbayar': (s.invoices || []).filter(i => i.status === INVOICE_STATUS.DONE).reduce((a, i) => a + parseNominal(i.payment?.nominal), 0),
    'Sisa Piutang (akan diterima)': (s.invoices || []).filter(i => i.status !== INVOICE_STATUS.DONE).reduce((a, i) => a + kasInvoice(i, s), 0),
    'Belum Ditagih (sebelum PPN)': Math.max(0, parseNominal(s.nominalSPK) - (s.invoices || []).reduce((a, i) => a + nilaiTagihan(i), 0)),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar SPK');
  const date = tanggalLokal().replace(/-/g, '');
  XLSX.writeFile(wb, `SPKProgress_DaftarSPK_${date}.xlsx`);
};

export const exportInvoiceToExcel = (spkList) => {
  const rows = [];
  spkList.forEach(s => {
    (s.invoices || []).forEach(inv => {
      const aging = inv.status === INVOICE_STATUS.DONE ? null : diffDays(inv.deliveryDate);
      const termin = (s.termins || []).find(t => t.invoiceId === inv.id);
      rows.push({
        'Nomor Invoice': sanitizeForExcel(inv.nomorInvoice || ''),
        'Nomor SPK': sanitizeForExcel(s.nomorSPK || ''),
        'Nama Client': sanitizeForExcel(s.namaClient || ''),
        'Nama Sales': sanitizeForExcel(s.namaSales || ''),
        'Termin ke-': inv.termin || '',
        'Status Invoice': inv.status || '',
        'Skema Tagihan': s.skemaTagihan || SKEMA.PENUH,
        'Gaji': parseNominal(inv.gaji),
        'Nominal DPP': parseNominal(inv.dpp),
        'VAT (11%)': parseNominal(inv.vat),
        'PPh 23 (2%)': parseNominal(inv.pph23),
        'Total Invoice': parseNominal(inv.total),
        'Akan Diterima': kasInvoice(inv, s),
        'Tanggal BAST': termin?.tanggalBAST || '',
        'Delivery Date': inv.deliveryDate || '',
        'TOP (hari)': inv.top ?? '',
        'Nomor Resi': sanitizeForExcel(inv.nomorResi || ''),
        'Umur Piutang (hari)': aging ?? '',
        'Bucket Aging': aging !== null ? getAgingBucket(aging) : '',
        'Nomor Faktur': sanitizeForExcel(inv.faktur?.nomorFaktur || ''),
        'Tanggal Faktur': inv.faktur?.tanggalFaktur || '',
        'Nominal Diterima': inv.payment ? parseNominal(inv.payment.nominal) : '',
        'Tanggal Payment': inv.payment?.tanggal || '',
        'PIC Internal': sanitizeForExcel(termin?.picInternal || ''),
        'Fee AE': parseNominal(inv.feeAE),
        'Status Fee AE': inv.feeAEStatus || '',
      });
    });
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Invoice');
  const date = tanggalLokal().replace(/-/g, '');
  XLSX.writeFile(wb, `SPKProgress_DaftarInvoice_${date}.xlsx`);
};

export const exportAgingToExcel = (spkList) => {
  const rows = [];
  spkList.forEach(s => {
    (s.invoices || []).filter(i => i.status !== 'Done Payment').forEach(inv => {
      const aging = diffDays(inv.deliveryDate);
      rows.push({
        'Nomor Invoice': sanitizeForExcel(inv.nomorInvoice || ''),
        'Nama Client': sanitizeForExcel(s.namaClient || ''),
        'Nama Sales': sanitizeForExcel(s.namaSales || ''),
        'Delivery Date': inv.deliveryDate || '',
        'Status Invoice': inv.status || '',
        'Gaji': parseNominal(inv.gaji),
        'Nominal DPP': parseNominal(inv.dpp),
        'Total Invoice': parseNominal(inv.total),
        'Umur Piutang (hari)': aging ?? '',
        'Bucket Aging': aging !== null ? getAgingBucket(aging) : '',
        'Nomor Faktur': sanitizeForExcel(inv.faktur?.nomorFaktur || ''),
      });
    });
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Aging Piutang');
  const date = tanggalLokal().replace(/-/g, '');
  XLSX.writeFile(wb, `SPKProgress_AgingPiutang_${date}.xlsx`);
};

export const exportActivityLogToExcel = (logs) => {
  const rows = logs.map(l => ({
    'Timestamp': l.timestamp,
    'Nama User': sanitizeForExcel(l.userName),
    'Role': l.userRole,
    'Action Type': l.actionType,
    'Kategori': l.kategori,
    'Aksi': sanitizeForExcel(l.aksi),
    'Old Value': sanitizeForExcel(l.oldValue || ''),
    'New Value': sanitizeForExcel(l.newValue || ''),
    'Referensi': sanitizeForExcel(l.referensiLabel || ''),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Activity Log');
  const date = tanggalLokal().replace(/-/g, '');
  XLSX.writeFile(wb, `SPKProgress_ActivityLog_${date}.xlsx`);
};

// ═══════════════════════════════════════════════════════════════════════════════
// IMPORT VALIDATION  [SEC-FIX: xlsx cellFormula disabled, MIME check, sanitize]
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * [SEC-FIX] Validate xlsx magic bytes: PK\x03\x04
 */
export const validateXlsxMagicBytes = async (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const arr = new Uint8Array(e.target.result);
      // ZIP magic: 50 4B 03 04
      resolve(arr[0] === 0x50 && arr[1] === 0x4B && arr[2] === 0x03 && arr[3] === 0x04);
    };
    reader.readAsArrayBuffer(file.slice(0, 4));
  });
};

const MAKS_BARIS = 500;
const MAKS_UKURAN = 5 * 1024 * 1024;

// Membaca lembar pertama menjadi baris, dengan judul kolom tanpa tanda "(*)"
export const bacaExcel = async (file) => {
  if (file.size > MAKS_UKURAN) return { ok: false, error: 'Ukuran file lebih dari 5 MB. Pecah dulu filenya.' };
  if (!(await validateXlsxMagicBytes(file))) return { ok: false, error: 'File bukan format Excel (.xlsx) yang valid.' };
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve({ ok: false, error: 'File tidak bisa dibaca. Coba pilih lagi.' });
    reader.onload = (e) => {
      try {
        // [SEC-FIX] Disable formula evaluation to prevent formula injection from uploaded files
        const wb = XLSX.read(e.target.result, { type: 'array', cellFormula: false, cellNF: false });
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        if (raw.length > MAKS_BARIS) { resolve({ ok: false, error: `File berisi ${raw.length} baris. Maksimal ${MAKS_BARIS} baris per upload, pecah dulu filenya.` }); return; }
        resolve({ ok: true, rows: raw.map(mentah => {
          const row = {};
          Object.keys(mentah).forEach(k => { row[k.replace(/\s*\(\*\)\s*$/, '').trim()] = typeof mentah[k] === 'string' ? mentah[k].trim() : mentah[k]; });
          Object.defineProperty(row, 'barisKe', { value: (mentah.__rowNum__ ?? 0) + 1 }); // nomor baris asli di Excel
          return row;
        }) });
      } catch (err) {
        resolve({ ok: false, error: 'Gagal membaca file: ' + err.message });
      }
    };
    reader.readAsArrayBuffer(file);
  });
};

export const parseImportFile = async (file, currentUser, spkData = []) => {
  const isi = await bacaExcel(file);
  if (!isi.ok) return isi;
  const nomorDipakai = new Set(spkData.map(s => normalisasi(s.nomorSPK)).filter(Boolean));

  const results = isi.rows.map((row, idx) => {
    const errors = [];
    if (!row['Nama Client']) errors.push('Nama Client wajib diisi');
    if (!row['Jenis Client'] || !['BUMN', 'Swasta'].includes(row['Jenis Client'])) errors.push('Jenis Client harus BUMN atau Swasta');
    if (!row['Nama PIC']) errors.push('Nama PIC wajib diisi');
    if (!row['Nama Sales']) errors.push('Nama Sales wajib diisi');
    if (!row['Nama Talent 1']) errors.push('Nama Talent 1 wajib diisi');
    [1, 2].forEach(n => {
      const kolom = `Tanggal Onboard Talent ${n}`;
      const tgl = parseTanggal(row[kolom]);
      if (row[kolom] && !tgl) errors.push(`${kolom} tidak terbaca, pakai format dd/mm/yyyy`);
      else if (!tgl && row[`Nama Talent ${n}`]) errors.push(`${kolom} wajib diisi`);
      row[kolom] = tgl;
    });
    const adaNominal = row['Nominal SPK'] !== undefined && row['Nominal SPK'] !== '';
    if (adaNominal && parseNominal(row['Nominal SPK']) <= 0) errors.push('Nominal SPK tidak valid');
    if (row['Jenis Tagihan'] && !['Bulanan', 'Per Fitur Bulanan', 'Termin'].includes(row['Jenis Tagihan'])) errors.push('Jenis Tagihan harus Bulanan, Per Fitur Bulanan, atau Termin');
    if (row['Skema Tagihan'] && !Object.values(SKEMA).includes(row['Skema Tagihan'])) errors.push(`Skema Tagihan harus ${Object.values(SKEMA).join(' atau ')}`);
    if (row['Skema Tagihan'] === SKEMA.GAJI) {
      const p = row['Management Fee (%)'] === undefined || row['Management Fee (%)'] === '' ? MFEE_BAWAAN : Number(String(row['Management Fee (%)']).replace(',', '.').replace('%', ''));
      if (!persenSah(p)) errors.push('Management Fee (%) harus angka 1 sampai 100, misalnya 10 untuk 10%');
      row['Management Fee (%)'] = p;
    }
    if (row['Status SPK'] && !['Draft', 'Menunggu SPK'].includes(row['Status SPK'])) errors.push('Status SPK harus Draft atau Menunggu SPK. Aktifkan lewat form setelah datanya lengkap');
    const nomor = normalisasi(row['Nomor SPK']);
    if (nomor && nomorDipakai.has(nomor)) errors.push('Nomor SPK sudah dipakai');
    if (nomor) nomorDipakai.add(nomor);

    // [SEC-FIX] Sales can only import their own data
    if (currentUser.role === 'Sales' && row['Nama Sales'] && normalisasi(row['Nama Sales']) !== normalisasi(currentUser.name)) {
      errors.push(`Nama Sales harus "${currentUser.name}" untuk akun Sales`);
    }

    // Sanitize all string values
    const sanitized = {};
    Object.keys(row).forEach(k => {
      sanitized[k] = typeof row[k] === 'string' ? sanitizeString(row[k]) : row[k];
    });

    return { row: row.barisKe || idx + 2, data: sanitized, errors, valid: errors.length === 0 };
  });

  return { ok: true, results };
};

// ═══════════════════════════════════════════════════════════════════════════════
// TEMPLATE DOWNLOAD
// ═══════════════════════════════════════════════════════════════════════════════

export const downloadTemplateSPK = () => {
  const headers = ['Nama Client (*)', 'Jenis Client (*)', 'Nama PIC (*)', 'Nama Sales (*)', 'Nama Talent 1 (*)', 'Tanggal Onboard Talent 1 (*)', 'Nama Talent 2', 'Tanggal Onboard Talent 2', 'Nomor SPK', 'Nominal SPK', 'Jenis Tagihan', 'Status SPK', 'Skema Tagihan', 'Management Fee (%)'];
  const example = ['PT Maju Bersama', 'BUMN', 'Budi Santoso', 'Andi Wijaya', 'Rizky Pratama', '01/04/2026', 'Siti Rahayu', '15/04/2026', 'SPK/2026/001', 120000000, 'Bulanan', 'Draft', SKEMA.PENUH, ''];
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template SPK');
  XLSX.writeFile(wb, 'Template_SPK_SPKProgress.xlsx');
};

// ═══════════════════════════════════════════════════════════════════════════════
// ID GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════
export const newId = (prefix = 'id') => prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
