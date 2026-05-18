import * as XLSX from 'xlsx';
import { SPK_STATUS, INV_STATUS, AGE_COLOR } from './constants';

// ─── Formatting ─────────────────────────────────────────────
export const fmtRp = (n) =>
  'Rp ' + (Number(n) || 0).toLocaleString('id-ID');

export const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const diffDays = (a, b) => {
  if (!a) return null;
  const d1 = new Date(a), d2 = b ? new Date(b) : new Date();
  return Math.floor((d2 - d1) / 86400000);
};

export const ageLabel = (n) => {
  if (n == null) return '—';
  if (n < 0) return `${Math.abs(n)} hari lagi`;
  return `${n} hari`;
};

// ─── Tax calc ───────────────────────────────────────────────
export const calcPajak = (dpp) => {
  const d = Number(dpp) || 0;
  const dppLain = Math.round(d * 11 / 12);
  const vat = Math.round(d * 0.11);
  const total = d + vat;
  const pph23 = Math.round(d * 0.02);
  const feeAE = Math.round((d - pph23) * 0.01);
  return { dpp: d, dppLain, vat, total, pph23, feeAE };
};

// ─── LocalStorage ────────────────────────────────────────────
const KEY = 'spkprogress_v2';
const KEY_USERS = 'spkprogress_users_v2';
const KEY_AUDIT = 'spkprogress_audit_v2';

export const loadData = (seed) => {
  try { return JSON.parse(localStorage.getItem(KEY)) || seed; }
  catch { return seed; }
};
export const saveData = (d) => {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
};
export const loadUsers = (seed) => {
  try { return JSON.parse(localStorage.getItem(KEY_USERS)) || seed; }
  catch { return seed; }
};
export const saveUsers = (u) => {
  try { localStorage.setItem(KEY_USERS, JSON.stringify(u)); } catch {}
};
export const loadAudit = () => {
  try { return JSON.parse(localStorage.getItem(KEY_AUDIT)) || []; }
  catch { return []; }
};
export const saveAudit = (a) => {
  try { localStorage.setItem(KEY_AUDIT, JSON.stringify(a)); } catch {}
};

export const addAuditLog = (entityType, entityId, action, changes, user) => {
  const logs = loadAudit();
  logs.unshift({
    id: Date.now(),
    entityType, entityId, action, changes,
    user: user?.nama || 'System',
    role: user?.role || '',
    ts: new Date().toISOString(),
  });
  saveAudit(logs.slice(0, 500));
};

// ─── UUID ─────────────────────────────────────────────────
export const uid = () => Math.random().toString(36).slice(2, 10);

// ─── Export Excel — Daftar SPK ────────────────────────────
export const exportSPK = (spkList) => {
  const rows = spkList.map((s, i) => ({
    'No': i + 1,
    'Nomor SPK': s.nomorSPK || '(Draft)',
    'Judul SPK': s.judulSPK || '—',
    'Status SPK': s.statusSPK,
    'Nama Client': s.namaClient,
    'Jenis Client': s.jenisClient,
    'Nama PIC': s.namaPIC,
    'Nama Sales': s.namaSales,
    'Talent': s.talents.map(t => t.nama).join(', '),
    'Tgl Onboard': s.talents[0]?.onboard ? fmtDate(s.talents[0].onboard) : '—',
    'Periode SPK': s.periodeSPK || '—',
    'Nominal SPK': Number(s.nominalSPK) || 0,
    'Jenis Tagihan': s.jenisTagihan || '—',
    'Tgl Diterima': fmtDate(s.tglDiterimaSPK),
    'Jumlah Invoice': s.invoices?.length || 0,
    'Total Terbayar': s.invoices?.reduce((a, inv) => a + (Number(inv.payment?.nominalDiterima) || 0), 0) || 0,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    {wch:4},{wch:20},{wch:30},{wch:16},{wch:24},{wch:12},{wch:18},
    {wch:18},{wch:24},{wch:14},{wch:26},{wch:18},{wch:16},{wch:14},{wch:12},{wch:18},
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar SPK');

  // Summary sheet
  const totalNominal = spkList.reduce((a,s) => a + (Number(s.nominalSPK)||0), 0);
  const byStatus = {};
  spkList.forEach(s => { byStatus[s.statusSPK] = (byStatus[s.statusSPK]||0)+1; });
  const sumRows = [
    { 'Keterangan': 'Total SPK', 'Nilai': spkList.length },
    ...Object.entries(byStatus).map(([k,v]) => ({ 'Keterangan': `Status: ${k}`, 'Nilai': v })),
    { 'Keterangan': 'Total Nominal SPK', 'Nilai': totalNominal },
    { 'Keterangan': 'Tanggal Export', 'Nilai': new Date().toLocaleDateString('id-ID') },
  ];
  const ws2 = XLSX.utils.json_to_sheet(sumRows);
  XLSX.utils.book_append_sheet(wb, ws2, 'Ringkasan');

  const date = new Date().toISOString().slice(0,10).replace(/-/g,'');
  XLSX.writeFile(wb, `SPKProgress_DaftarSPK_${date}.xlsx`);
};

// ─── Export Excel — Daftar Invoice ───────────────────────
export const exportInvoice = (spkList) => {
  const rows = [];
  spkList.forEach(spk => {
    (spk.invoices || []).forEach(inv => {
      const p = calcPajak(inv.nominalDPP);
      const age = diffDays(inv.deliveryDate);
      const bucket = age == null ? '—' : age <= 30 ? '0-30 hr' : age <= 60 ? '31-60 hr' : age <= 90 ? '61-90 hr' : '>90 hr';
      rows.push({
        'Nomor Invoice': inv.nomorInvoice || '—',
        'Nomor SPK': spk.nomorSPK || '(Draft)',
        'Nama Client': spk.namaClient,
        'Nama Sales': spk.namaSales,
        'Termin ke-': inv.terminKe,
        'TOP': inv.top || '—',
        'Status Invoice': inv.status,
        'Nominal DPP': p.dpp,
        'VAT (11%)': p.vat,
        'PPh 23 (2%)': p.pph23,
        'Total Invoice': p.total,
        'Delivery Date': fmtDate(inv.deliveryDate),
        'Umur Piutang (hari)': age ?? '—',
        'Bucket Aging': bucket,
        'Nomor Faktur': inv.faktur?.nomorFaktur || '—',
        'Tgl Faktur': fmtDate(inv.faktur?.tglFaktur),
        'Nominal Diterima': inv.payment?.nominalDiterima || 0,
        'Tgl Payment': fmtDate(inv.payment?.tglPayment),
        'Fee AE': p.feeAE,
        'Status Fee AE': inv.payment?.statusFeeAE || '—',
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Invoice');
  const date = new Date().toISOString().slice(0,10).replace(/-/g,'');
  XLSX.writeFile(wb, `SPKProgress_DaftarInvoice_${date}.xlsx`);
};

// ─── Export Template ─────────────────────────────────────
export const downloadTemplateSPK = () => {
  const headers = [
    'Nama Client (*)', 'Jenis Client (*)', 'Nama PIC (*)', 'Group Client',
    'Alamat Client', 'Nama Sales (*)', 'Nama Talent 1 (*)', 'Tgl Onboard Talent 1 (*)',
    'Nama Talent 2', 'Tgl Onboard Talent 2', 'Nomor SPK', 'Judul SPK',
    'Tgl Terbit SPK', 'Tgl Diterima SPK', 'Periode SPK', 'Nominal SPK',
    'Jenis Tagihan', 'Rekening Pembayaran', 'Status SPK',
  ];
  const example = [
    'PT Contoh Tbk', 'BUMN', 'Budi Santoso', 'Contoh Group',
    'Jl. Sudirman No.1, Jakarta', 'Andi Wijaya', 'Rizky Pratama', '01/04/2026',
    'Siti Rahayu', '15/04/2026', 'SPK/2026/001', 'Pengembangan Sistem X',
    '01/04/2026', '05/04/2026', '2026-04-01 s/d 2026-09-30', '120000000',
    'Bulanan', 'BCA 123-456-789 a/n PT Contoh', 'Draft',
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  ws['!cols'] = headers.map(() => ({ wch: 22 }));

  // Panduan sheet
  const panduan = [
    ['Field', 'Keterangan', 'Nilai Valid'],
    ['Jenis Client (*)', 'Pilih salah satu', 'BUMN / Swasta'],
    ['Jenis Tagihan', 'Pilih salah satu', 'Bulanan / Per Fitur Bulanan / Termin'],
    ['Status SPK', 'Status awal SPK', 'Draft / Menunggu SPK / Aktif'],
    ['Tgl Onboard / Tgl Terbit / Tgl Diterima', 'Format tanggal', 'DD/MM/YYYY'],
    ['Nominal SPK', 'Angka tanpa titik/koma', '120000000'],
    ['(*)', 'Field wajib diisi', ''],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(panduan);
  ws2['!cols'] = [{wch:36},{wch:26},{wch:36}];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template SPK');
  XLSX.utils.book_append_sheet(wb, ws2, 'Panduan');
  XLSX.writeFile(wb, 'Template_Import_SPK.xlsx');
};

export const downloadTemplateInvoice = () => {
  const headers = [
    'Nomor SPK (*)', 'Nomor Invoice (*)', 'Termin ke- (*)', 'TOP (format X/N)',
    'Nominal DPP (*)', 'Delivery Date (*)', 'Nomor Resi',
  ];
  const example = [
    'SPK/2026/001', 'INV/2026/05/001', '1', '1/3',
    '50000000', '01/05/2026', 'JNE-001',
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  ws['!cols'] = headers.map(() => ({ wch: 22 }));

  const panduan = [
    ['Field', 'Keterangan'],
    ['Nomor SPK (*)', 'Harus sudah ada di sistem dan berstatus Aktif'],
    ['TOP', 'Format X/N — contoh: 1/3 (termin 1 dari 3)'],
    ['Nominal DPP', 'Angka tanpa titik/koma — VAT & PPh23 dihitung otomatis'],
    ['Delivery Date', 'Format DD/MM/YYYY'],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(panduan);
  ws2['!cols'] = [{wch:28},{wch:48}];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Invoice');
  XLSX.utils.book_append_sheet(wb, ws2, 'Panduan');
  XLSX.writeFile(wb, 'Template_Import_Invoice.xlsx');
};

// ─── Parse upload ─────────────────────────────────────────
export const parseUploadedFile = (file) =>
  new Promise((res, rej) => {
    if (file.size > 5 * 1024 * 1024) { rej('Ukuran file melebihi 5 MB'); return; }
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'xlsx' && ext !== 'xls') { rej('Format file harus .xlsx atau .xls'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { defval: '' });
        res(data);
      } catch { rej('Gagal membaca file. Pastikan format sesuai template.'); }
    };
    reader.readAsBinaryString(file);
  });
