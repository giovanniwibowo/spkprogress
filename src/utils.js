import * as XLSX from 'xlsx';
import { SEED_USERS, SEED_SPKS, BILLING_STATUS, AT_RISK_PHASE } from './constants';

// ─── Tax ──────────────────────────────────────────────────────────────────────
export function calcTax(dpp) {
  const vat = Math.round(dpp * 0.11);
  const pph23 = Math.round(dpp * 0.02);
  const totalInvoice = dpp + vat;
  const feeAE = Math.round((dpp - pph23) * 0.01);
  return { vat, pph23, totalInvoice, feeAE };
}
export function formatRupiah(n) {
  if (!n && n !== 0) return 'Rp 0';
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}
export function today() { const d = new Date(); d.setHours(0,0,0,0); return d; }
export function parseDateStr(str) { return str ? new Date(str + 'T00:00:00') : null; }
export function diffDays(dateStr) {
  const d = parseDateStr(dateStr);
  if (!d) return null;
  return Math.floor((today() - d) / 86400000);
}

// ─── Faktur Expiry ────────────────────────────────────────────────────────────
export function getFakturExpiry(tanggalFaktur) {
  if (!tanggalFaktur) return null;
  const d = parseDateStr(tanggalFaktur);
  if (!d) return null;
  const nextMonth = d.getMonth() + 1;
  const year = nextMonth > 11 ? d.getFullYear() + 1 : d.getFullYear();
  const month = nextMonth > 11 ? 0 : nextMonth;
  return new Date(year, month, 10);
}
export function getFakturSisaHari(tanggalFaktur) {
  const expiry = getFakturExpiry(tanggalFaktur);
  if (!expiry) return null;
  return Math.floor((expiry - today()) / 86400000);
}
export function getFakturExpiryLabel(tanggalFaktur) {
  const expiry = getFakturExpiry(tanggalFaktur);
  const sisa = getFakturSisaHari(tanggalFaktur);
  if (expiry === null || sisa === null) return null;
  const expiryStr = expiry.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  if (sisa < 0)  return { text: `EXPIRED (sejak ${expiryStr})`, urgency: 'EXPIRED' };
  if (sisa === 0) return { text: `Jatuh tempo hari ini (${expiryStr})`, urgency: 'TODAY' };
  if (sisa <= 3)  return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari) — KRITIS`, urgency: 'CRITICAL' };
  if (sisa <= 10) return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari)`, urgency: 'WARNING' };
  return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari)`, urgency: 'SAFE' };
}

// ─── Billing Plan ─────────────────────────────────────────────────────────────
export function getBillingAtRisk(entry) {
  if (entry.status === BILLING_STATUS.DIBUAT) return null;
  const diff = diffDays(entry.estimasiTanggal);
  if (diff === null) return null;
  if (diff > 0)  return { phase: AT_RISK_PHASE.OVERDUE, daysLate: diff };
  if (diff === 0) return { phase: AT_RISK_PHASE.DUE_TODAY, daysLate: 0 };
  if (diff >= -7) return { phase: AT_RISK_PHASE.UPCOMING, daysLate: diff };
  return null;
}
export function refreshBillingStatuses(spk) {
  if (!spk.billingPlan) return spk;
  const updated = spk.billingPlan.map(entry => {
    if (entry.status === BILLING_STATUS.DIBUAT) return entry;
    const diff = diffDays(entry.estimasiTanggal);
    return { ...entry, status: diff !== null && diff > 0 ? BILLING_STATUS.OVERDUE : BILLING_STATUS.BELUM };
  });
  return { ...spk, billingPlan: updated };
}
export function getSpkAtRiskSummary(spk) {
  const counts = { overdue: 0, dueToday: 0, upcoming: 0 };
  if (!spk.billingPlan || spk.status !== 'Aktif') return counts;
  spk.billingPlan.forEach(entry => {
    const risk = getBillingAtRisk(entry);
    if (!risk) return;
    if (risk.phase === AT_RISK_PHASE.OVERDUE)   counts.overdue++;
    else if (risk.phase === AT_RISK_PHASE.DUE_TODAY) counts.dueToday++;
    else if (risk.phase === AT_RISK_PHASE.UPCOMING)  counts.upcoming++;
  });
  return counts;
}
export function getAllAtRiskEntries(spks) {
  const result = [];
  spks.forEach(spk => {
    if (spk.status !== 'Aktif') return;
    (spk.billingPlan || []).forEach(entry => {
      const risk = getBillingAtRisk(entry);
      if (risk) result.push({ spk, entry, risk });
    });
  });
  const phaseOrder = { Overdue: 0, 'Due Today': 1, Upcoming: 2 };
  result.sort((a, b) => {
    const po = phaseOrder[a.risk.phase] - phaseOrder[b.risk.phase];
    return po !== 0 ? po : (a.entry.estimasiTanggal || '').localeCompare(b.entry.estimasiTanggal || '');
  });
  return result;
}

// ─── Aging ────────────────────────────────────────────────────────────────────
export function getAgingBucket(days) {
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '>90';
}
export function getAgingColor(days) {
  if (days <= 30) return 'text-green-700';
  if (days <= 60) return 'text-yellow-700';
  if (days <= 90) return 'text-orange-600';
  return 'text-red-700';
}

// ─── ID & Session ─────────────────────────────────────────────────────────────
export function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ─── Activity Log ─────────────────────────────────────────────────────────────
export function loadActivityLog() {
  try { const v = localStorage.getItem('spk_activity_log'); return v ? JSON.parse(v) : []; }
  catch { return []; }
}
function saveActivityLog(logs) {
  try { localStorage.setItem('spk_activity_log', JSON.stringify(logs)); } catch {}
}
export function addActivityLog({ userId, userName, userRole, sessionId, actionType, kategori, aksi, oldValue = '', newValue = '', referensiId = '', referensiLabel = '' }) {
  const logs = loadActivityLog();
  const entry = {
    id: genId(),
    timestamp: new Date().toISOString(),
    sessionId: sessionId || '',
    userId, userName, userRole,
    actionType, kategori, aksi,
    oldValue: String(oldValue),
    newValue: String(newValue),
    referensiId: String(referensiId),
    referensiLabel: String(referensiLabel),
  };
  saveActivityLog([entry, ...logs]);
}

// ─── localStorage ─────────────────────────────────────────────────────────────
function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

export function loadUsers()   { return lsGet('spk_users', SEED_USERS); }
export function saveUsers(u)  { lsSet('spk_users', u); }
export function loadSPKs()    { return lsGet('spk_data', SEED_SPKS).map(spk => refreshBillingStatuses(spk)); }
export function saveSPKs(s)   { lsSet('spk_data', s); }
export function loadSession() { return lsGet('spk_session', null); }
export function saveSession(u){ lsSet('spk_session', u); }
export function clearSession(){ localStorage.removeItem('spk_session'); }

// ─── Excel Exports ────────────────────────────────────────────────────────────
export function exportSPKsToExcel(spks) {
  const rows = spks.map(s => ({
    'Nomor SPK': s.nomorSPK, 'Judul SPK': s.judulSPK, 'Status SPK': s.status,
    'Nama Client': s.namaClient, 'Jenis Client': s.jenisClient, 'Nama PIC': s.namaPIC,
    'Nama Sales': s.namaSales, 'Talent': (s.talents||[]).map(t=>t.nama).join(', '),
    'Onboard (Pertama)': (s.talents||[])[0]?.onboard||'',
    'Periode SPK': s.periodeStart&&s.periodeEnd?`${s.periodeStart} - ${s.periodeEnd}`:'',
    'Nominal SPK': s.nominalSPK||0, 'Jenis Tagihan': s.jenisPembayaran,
    'Tanggal Diterima': s.tanggalDiterima, 'Jumlah Invoice': (s.invoices||[]).length,
    'Total Terbayar': (s.invoices||[]).reduce((sum,inv)=>sum+(inv.payment?.nominalDiterima||0),0),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Daftar SPK');
  XLSX.writeFile(wb, `SPKProgress_DaftarSPK_${new Date().toISOString().slice(0,10)}.xlsx`);
}

export function exportInvoicesToExcel(spks) {
  const rows = [];
  spks.forEach(s => {
    (s.invoices||[]).forEach(inv => {
      const agingDays = inv.deliveryDate ? diffDays(inv.deliveryDate) : null;
      rows.push({
        'Nomor Invoice': inv.nomorInvoice, 'Nomor SPK': s.nomorSPK,
        'Nama Client': s.namaClient, 'Nama Sales': s.namaSales, 'Termin ke-': inv.termin,
        'Status Invoice': inv.status, 'Nominal DPP': inv.dpp,
        'VAT (11%)': inv.vat, 'PPh 23 (2%)': inv.pph23, 'Total Invoice': inv.totalInvoice,
        'Delivery Date': inv.deliveryDate, 'Umur Piutang (hari)': agingDays,
        'Bucket Aging': agingDays!==null?getAgingBucket(agingDays):'',
        'Nomor Faktur': inv.faktur?.nomorFaktur||'', 'Tanggal Faktur': inv.faktur?.tanggalFaktur||'',
        'Jumlah Faktur Historis': (inv.fakturHistoris||[]).length,
        'Nominal Diterima': inv.payment?.nominalDiterima||'',
        'Tanggal Payment': inv.payment?.tanggalPayment||'',
        'Fee AE': inv.payment?.feeAE||'', 'Status Fee AE': inv.payment?.statusFeeAE||'',
      });
    });
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Daftar Invoice');
  XLSX.writeFile(wb, `SPKProgress_DaftarInvoice_${new Date().toISOString().slice(0,10)}.xlsx`);
}

export function exportAgingToExcel(spks) {
  const rows = [];
  spks.forEach(s => {
    (s.invoices||[]).filter(inv=>inv.status!=='Done Payment').forEach(inv => {
      const agingDays = inv.deliveryDate ? diffDays(inv.deliveryDate) : 0;
      rows.push({
        'Nama Client': s.namaClient, 'Nomor SPK': s.nomorSPK,
        'Nomor Invoice': inv.nomorInvoice, 'Termin ke-': inv.termin,
        'Status Invoice': inv.status, 'DPP': inv.dpp, 'Total Invoice': inv.totalInvoice,
        'Delivery Date': inv.deliveryDate, 'Umur Piutang (hari)': agingDays,
        'Bucket Aging': getAgingBucket(agingDays),
      });
    });
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Aging Piutang');
  XLSX.writeFile(wb, `SPKProgress_AgingPiutang_${new Date().toISOString().slice(0,10)}.xlsx`);
}

export function exportActivityLogToExcel(logs) {
  const rows = logs.map(l => ({
    'Timestamp': new Date(l.timestamp).toLocaleString('id-ID'),
    'Nama User': l.userName, 'Role': l.userRole,
    'Action Type': l.actionType, 'Kategori': l.kategori, 'Aksi': l.aksi,
    'Old Value': l.oldValue, 'New Value': l.newValue,
    'Referensi': l.referensiLabel, 'Session ID': l.sessionId,
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Activity Log');
  XLSX.writeFile(wb, `SPKProgress_ActivityLog_${new Date().toISOString().slice(0,10)}.xlsx`);
}

export function downloadTemplateSPK() {
  const headers = ['Nama Client (*)','Jenis Client (*)','Nama PIC (*)','Nama Sales (*)','Nama Talent 1 (*)','Tanggal Onboard Talent 1 (*)','Nama Talent 2','Tanggal Onboard Talent 2','Nomor SPK','Nominal SPK','Jenis Tagihan','Status SPK'];
  const example = ['PT Maju Bersama','BUMN','Budi Santoso','Andi Wijaya','Rizky Pratama','01/04/2026','Siti Rahayu','15/04/2026','SPK/2026/001','120000000','Bulanan','Draft'];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([headers, example]), 'Template SPK');
  XLSX.writeFile(wb, 'Template_SPK_SPKProgress.xlsx');
}
export function downloadTemplateInvoice() {
  const headers = ['Nomor SPK Terkait (*)','Nomor Invoice (*)','Termin ke- (*)','TOP (hari) (*)','Nominal DPP (*)','Delivery Date (*)','Nomor Resi'];
  const example = ['SPK/2026/001','INV/2026/003','3','30','20000000','30/04/2026','JNE003'];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([headers, example]), 'Template Invoice');
  XLSX.writeFile(wb, 'Template_Invoice_SPKProgress.xlsx');
}
