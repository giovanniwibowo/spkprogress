import * as XLSX from 'xlsx';
import { SEED_USERS, SEED_SPKS, BILLING_STATUS, AT_RISK_PHASE } from './constants';

// ─── Tax Calculations ─────────────────────────────────────────────────────────
export function calcTax(dpp, jenisClient = 'Swasta') {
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

export function parseDateStr(str) {
  if (!str) return null;
  return new Date(str + 'T00:00:00');
}

export function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function diffDays(dateStr) {
  const d = parseDateStr(dateStr);
  if (!d) return null;
  return Math.floor((today() - d) / 86400000);
}

// ─── Billing Plan Helpers ──────────────────────────────────────────────────────
/**
 * Compute at-risk phase for a billing plan entry.
 * Returns null if no risk (has invoice, or far in future).
 */
export function getBillingAtRisk(entry) {
  if (entry.status === BILLING_STATUS.DIBUAT) return null;
  const diff = diffDays(entry.estimasiTanggal); // positive = past
  if (diff === null) return null;
  if (diff > 0) return { phase: AT_RISK_PHASE.OVERDUE, daysLate: diff };
  if (diff === 0) return { phase: AT_RISK_PHASE.DUE_TODAY, daysLate: 0 };
  if (diff >= -7) return { phase: AT_RISK_PHASE.UPCOMING, daysLate: diff }; // diff is negative
  return null;
}

/**
 * Recompute billing plan entry statuses for a given SPK.
 */
export function refreshBillingStatuses(spk) {
  if (!spk.billingPlan) return spk;
  const updated = spk.billingPlan.map(entry => {
    if (entry.status === BILLING_STATUS.DIBUAT) return entry; // already linked
    const diff = diffDays(entry.estimasiTanggal);
    const newStatus = diff !== null && diff > 0 ? BILLING_STATUS.OVERDUE : BILLING_STATUS.BELUM;
    return { ...entry, status: newStatus };
  });
  return { ...spk, billingPlan: updated };
}

/**
 * Get aggregate at-risk summary for a single SPK.
 * Returns { overdue, dueToday, upcoming }
 */
export function getSpkAtRiskSummary(spk) {
  const counts = { overdue: 0, dueToday: 0, upcoming: 0 };
  if (!spk.billingPlan || spk.status !== 'Aktif') return counts;
  spk.billingPlan.forEach(entry => {
    const risk = getBillingAtRisk(entry);
    if (!risk) return;
    if (risk.phase === AT_RISK_PHASE.OVERDUE) counts.overdue++;
    else if (risk.phase === AT_RISK_PHASE.DUE_TODAY) counts.dueToday++;
    else if (risk.phase === AT_RISK_PHASE.UPCOMING) counts.upcoming++;
  });
  return counts;
}

/**
 * Get all at-risk billing entries across all SPKs.
 * Returns array of { spk, entry, risk }
 */
export function getAllAtRiskEntries(spks) {
  const result = [];
  spks.forEach(spk => {
    if (spk.status !== 'Aktif') return;
    (spk.billingPlan || []).forEach(entry => {
      const risk = getBillingAtRisk(entry);
      if (risk) result.push({ spk, entry, risk });
    });
  });
  // Sort: Overdue first, then DueToday, then Upcoming; within same phase sort by date
  const phaseOrder = { Overdue: 0, 'Due Today': 1, Upcoming: 2 };
  result.sort((a, b) => {
    const po = phaseOrder[a.risk.phase] - phaseOrder[b.risk.phase];
    if (po !== 0) return po;
    return (a.entry.estimasiTanggal || '').localeCompare(b.entry.estimasiTanggal || '');
  });
  return result;
}

// ─── Faktur Expiry Helpers ────────────────────────────────────────────────────
/**
 * Calculate expiry date of a faktur pajak.
 * Rule: always tanggal 10 of the next month.
 */
export function getFakturExpiry(tanggalFaktur) {
  if (!tanggalFaktur) return null;
  const d = parseDateStr(tanggalFaktur);
  if (!d) return null;
  const nextMonth = d.getMonth() + 1; // 0-indexed, so +1 = next month
  const year = nextMonth > 11 ? d.getFullYear() + 1 : d.getFullYear();
  const month = nextMonth > 11 ? 0 : nextMonth;
  return new Date(year, month, 10);
}

/**
 * Get sisa hari berlaku faktur from today.
 * Positive = still valid, 0 = expires today, negative = expired.
 */
export function getFakturSisaHari(tanggalFaktur) {
  const expiry = getFakturExpiry(tanggalFaktur);
  if (!expiry) return null;
  const t = today();
  return Math.floor((expiry - t) / 86400000);
}

/**
 * Format expiry info string for display.
 */
export function getFakturExpiryLabel(tanggalFaktur) {
  const expiry = getFakturExpiry(tanggalFaktur);
  const sisa = getFakturSisaHari(tanggalFaktur);
  if (expiry === null || sisa === null) return null;
  const expiryStr = expiry.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  if (sisa < 0) return { text: `EXPIRED (sejak ${expiryStr})`, urgency: 'EXPIRED' };
  if (sisa === 0) return { text: `Jatuh tempo hari ini (${expiryStr})`, urgency: 'TODAY' };
  if (sisa <= 3) return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari) — KRITIS`, urgency: 'CRITICAL' };
  if (sisa <= 10) return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari)`, urgency: 'WARNING' };
  return { text: `Berlaku s.d. ${expiryStr} (sisa ${sisa} hari)`, urgency: 'SAFE' };
}

// ─── Aging ───────────────────────────────────────────────────────────────────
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

// ─── ID Generator ────────────────────────────────────────────────────────────
export function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ─── localStorage ─────────────────────────────────────────────────────────────
function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

export function loadUsers()  { return lsGet('spk_users',  SEED_USERS); }
export function saveUsers(u) { lsSet('spk_users', u); }
export function loadSPKs()   {
  const raw = lsGet('spk_data', SEED_SPKS);
  // refresh billing statuses on load
  return raw.map(spk => refreshBillingStatuses(spk));
}
export function saveSPKs(s)  { lsSet('spk_data', s); }
export function loadSession(){ return lsGet('spk_session', null); }
export function saveSession(u){ lsSet('spk_session', u); }
export function clearSession(){ localStorage.removeItem('spk_session'); }

// ─── Excel Export – SPK List ──────────────────────────────────────────────────
export function exportSPKsToExcel(spks, filename) {
  const rows = spks.map(s => ({
    'Nomor SPK': s.nomorSPK,
    'Judul SPK': s.judulSPK,
    'Status SPK': s.status,
    'Nama Client': s.namaClient,
    'Jenis Client': s.jenisClient,
    'Nama PIC': s.namaPIC,
    'Nama Sales': s.namaSales,
    'Talent': (s.talents || []).map(t => t.nama).join(', '),
    'Onboard (Pertama)': (s.talents || [])[0]?.onboard || '',
    'Periode SPK': s.periodeStart && s.periodeEnd ? `${s.periodeStart} - ${s.periodeEnd}` : '',
    'Nominal SPK': s.nominalSPK || 0,
    'Jenis Tagihan': s.jenisPembayaran,
    'Tanggal Diterima': s.tanggalDiterima,
    'Jumlah Invoice': (s.invoices || []).length,
    'Total Terbayar': (s.invoices || []).reduce((sum, inv) => sum + (inv.payment?.nominalDiterima || 0), 0),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar SPK');
  XLSX.writeFile(wb, filename || `SPKProgress_DaftarSPK_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ─── Excel Export – Invoice List ──────────────────────────────────────────────
export function exportInvoicesToExcel(spks, filename) {
  const rows = [];
  spks.forEach(s => {
    (s.invoices || []).forEach(inv => {
      const agingDays = inv.deliveryDate ? diffDays(inv.deliveryDate) : null;
      // find billing plan entry for this termin
      const bp = (s.billingPlan || []).find(b => b.termin === inv.termin && b.invoiceId === inv.id);
      const risk = bp ? getBillingAtRisk(bp) : null;
      rows.push({
        'Nomor Invoice': inv.nomorInvoice,
        'Nomor SPK': s.nomorSPK,
        'Nama Client': s.namaClient,
        'Nama Sales': s.namaSales,
        'Termin ke-': inv.termin,
        'Status Invoice': inv.status,
        'Nominal DPP': inv.dpp,
        'VAT (11%)': inv.vat,
        'PPh 23 (2%)': inv.pph23,
        'Total Invoice': inv.totalInvoice,
        'Delivery Date': inv.deliveryDate,
        'Umur Piutang (hari)': agingDays,
        'Bucket Aging': agingDays !== null ? getAgingBucket(agingDays) : '',
        'Nomor Faktur': inv.faktur?.nomorFaktur || '',
        'Tanggal Faktur': inv.faktur?.tanggalFaktur || '',
        'Expired Faktur': inv.faktur?.tanggalFaktur ? getFakturExpiry(inv.faktur.tanggalFaktur)?.toISOString().slice(0,10) : '',
        'Nominal Diterima': inv.payment?.nominalDiterima || '',
        'Tanggal Payment': inv.payment?.tanggalPayment || '',
        'Fee AE': inv.payment?.feeAE || '',
        'Status Fee AE': inv.payment?.statusFeeAE || '',
        'Estimasi Tanggal Kirim (Billing Plan)': bp?.estimasiTanggal || '',
        'Status At-Risk': risk ? risk.phase : 'On Schedule',
        'Hari Overdue': risk?.phase === AT_RISK_PHASE.OVERDUE ? risk.daysLate : '',
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Invoice');
  XLSX.writeFile(wb, filename || `SPKProgress_DaftarInvoice_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ─── Excel Export – Aging Piutang ─────────────────────────────────────────────
export function exportAgingToExcel(spks, filename) {
  const rows = [];
  spks.forEach(s => {
    (s.invoices || []).filter(inv => inv.status !== 'Done Payment').forEach(inv => {
      const agingDays = inv.deliveryDate ? diffDays(inv.deliveryDate) : 0;
      rows.push({
        'Nama Client': s.namaClient,
        'Nomor SPK': s.nomorSPK,
        'Nomor Invoice': inv.nomorInvoice,
        'Termin ke-': inv.termin,
        'Status Invoice': inv.status,
        'DPP': inv.dpp,
        'Total Invoice': inv.totalInvoice,
        'Delivery Date': inv.deliveryDate,
        'Umur Piutang (hari)': agingDays,
        'Bucket Aging': getAgingBucket(agingDays),
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Aging Piutang');
  XLSX.writeFile(wb, filename || `SPKProgress_AgingPiutang_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ─── Excel Template Download ───────────────────────────────────────────────────
export function downloadTemplateSPK() {
  const headers = [
    'Nama Client (*)', 'Jenis Client (*)', 'Nama PIC (*)', 'Nama Sales (*)',
    'Nama Talent 1 (*)', 'Tanggal Onboard Talent 1 (*)',
    'Nama Talent 2', 'Tanggal Onboard Talent 2',
    'Nomor SPK', 'Nominal SPK', 'Jenis Tagihan', 'Status SPK',
    'Estimasi Tanggal Kirim Termin 1', 'Estimasi Nominal Termin 1',
  ];
  const example = [
    'PT Maju Bersama', 'BUMN', 'Budi Santoso', 'Andi Wijaya',
    'Rizky Pratama', '01/04/2026',
    'Siti Rahayu', '15/04/2026',
    'SPK/2026/001', '120000000', 'Bulanan', 'Draft',
    '30/04/2026', '20000000',
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template SPK');
  XLSX.writeFile(wb, 'Template_SPK_SPKProgress.xlsx');
}

export function downloadTemplateInvoice() {
  const headers = [
    'Nomor SPK Terkait (*)', 'Nomor Invoice (*)', 'Termin ke- (*)',
    'TOP (hari) (*)', 'Nominal DPP (*)', 'Delivery Date (*)', 'Nomor Resi',
  ];
  const example = [
    'SPK/2026/001', 'INV/2026/003', '3', '30', '20000000', '30/04/2026', 'JNE003',
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Invoice');
  XLSX.writeFile(wb, 'Template_Invoice_SPKProgress.xlsx');
}
