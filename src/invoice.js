import * as XLSX from 'xlsx';
import { INVOICE_STATUS, SKEMA, SPK_STATUS } from './constants';
import { FEE_STATUS, hitungFee } from './feeAE';
import { bacaExcel, calcInvoice, formatRp, newId, nilaiTagihan, normalisasi, parseNominal, parseTanggal, pecahNilai, persenSah, sanitizeString, tanggalLokal } from './utils';

// ─── Menyusun dan memasang invoice ────────────────────────────────────────────
// Dipakai form dan upload, supaya hitungan pajak dan fee keduanya selalu sama.
export const lengkapiInvoice = (form, spk, spkData, rules) => {
  const { dpp, gaji, vat, pph23, total } = calcInvoice(Math.round(parseNominal(form.dpp)), Math.round(parseNominal(form.gaji)));
  const fee = hitungFee({ rules, spkData, namaSales: spk.namaSales, namaClient: spk.namaClient, dpp, tanggal: tanggalLokal(), invoiceId: form.id });
  return {
    ...form, dpp, vat, pph23, total, ...(spk.skemaTagihan === SKEMA.GAJI ? { gaji } : {}), termin: Number(form.termin), top: Number(form.top),
    ...(form.feeAEStatus === FEE_STATUS.DIBAYAR ? {} : { feeAE: fee.fee, feeAEStatus: fee.ada ? FEE_STATUS.ESTIMASI : FEE_STATUS.BELUM_DIATUR }),
    nomorInvoice: sanitizeString(form.nomorInvoice), nomorResi: sanitizeString(form.nomorResi || ''),
  };
};

export const invoiceKosong = (o = {}) => ({
  id: newId('inv'), nomorInvoice: '', termin: 1, top: 30, terminId: null, dpp: '', deliveryDate: '', nomorResi: '',
  status: INVOICE_STATUS.TERKIRIM, faktur: null, fakturHistoris: [], payment: null, feeAEStatus: FEE_STATUS.ESTIMASI, ...o,
});

// Invoice baru atau hasil edit masuk ke SPK, dan termin terkait mengikuti nilai serta nomornya
export const pasangInvoice = (spk, inv) => {
  const ada = (spk.invoices || []).some(i => i.id === inv.id);
  const invoices = ada ? spk.invoices.map(i => (i.id === inv.id ? inv : i)) : [...(spk.invoices || []), inv];
  if (!spk.termins) return { ...spk, invoices };
  return { ...spk, invoices, termins: spk.termins.map(t => (t.invoiceId === inv.id || (!ada && inv.terminId && t.id === inv.terminId)
    ? { ...t, invoiceId: inv.id, dpp: nilaiTagihan(inv), nomorInvoice: inv.nomorInvoice, tanggalBAST: t.tanggalBAST || inv.tanggalBAST || '' } : t)) };
};

// ─── Upload invoice ───────────────────────────────────────────────────────────
const KOLOM_WAJIB = ['Nomor SPK', 'Nomor Invoice', 'Termin ke-', 'TOP (hari)', 'Delivery Date'];
const KOLOM = [...KOLOM_WAJIB, 'Nominal DPP', 'Gaji', 'Tanggal BAST', 'Nomor Resi'];
const isi = (v) => v !== undefined && v !== null && !['', '-'].includes(String(v).trim());
const bulat = (v) => (/^\d+$/.test(String(v ?? '').trim()) ? Number(v) : NaN);

// "9,5 juta" atau "10jt" tidak boleh terbaca sebagai Rp 10
const MIN_NILAI = 1000;
const bacaRupiah = (v) => (typeof v === 'number' || /^(rp\.?\s*)?\d[\d.,]*$/i.test(String(v ?? '').trim()) ? Math.round(parseNominal(v)) : NaN);

export const bacaFileInvoice = async (file) => {
  const hasil = await bacaExcel(file);
  if (!hasil.ok) return hasil;
  if (hasil.rows.length === 0) return { ok: false, error: 'File tidak berisi data. Isi minimal satu baris di bawah judul kolom.' };
  const judul = Object.keys(hasil.rows[0]);
  const kurang = KOLOM_WAJIB.filter(k => !judul.includes(k));
  if (kurang.length) return { ok: false, error: `Kolom tidak ditemukan: ${kurang.join(', ')}. Pakai Template Invoice.` };
  return hasil;
};

// Memeriksa tiap baris terhadap data saat ini. Baris yang salah tidak ikut disimpan.
export const periksaImporInvoice = (rows, spkData, hariIni = tanggalLokal()) => {
  const nomorDipakai = new Set(spkData.flatMap(s => (s.invoices || []).map(i => normalisasi(i.nomorInvoice))));
  const rencana = new Map(spkData.flatMap(s => (s.termins || []).filter(t => !t.invoiceId && t.nomorInvoice).map(t => [normalisasi(t.nomorInvoice), t.id])));
  const terminDipakai = new Set();
  const totalSPK = new Map(spkData.map(s => [s.id, (s.invoices || []).reduce((a, i) => a + nilaiTagihan(i), 0)]));
  return rows.map((row, idx) => {
    const errors = [];
    const peringatan = [];
    const nomorSPK = String(row['Nomor SPK'] ?? '').trim();
    const nomor = sanitizeString(String(row['Nomor Invoice'] ?? ''));
    const ke = bulat(row['Termin ke-']);
    const top = bulat(row['TOP (hari)']);
    const kirim = parseTanggal(row['Delivery Date']);
    const bast = parseTanggal(row['Tanggal BAST']);
    const spk = nomorSPK ? spkData.find(s => normalisasi(s.nomorSPK) === normalisasi(nomorSPK)) : null;
    const gajiFee = spk?.skemaTagihan === SKEMA.GAJI;
    const punyaTermin = (spk?.termins || []).length > 0;
    const termin = punyaTermin ? spk.termins.find(t => t.ke === ke) : null;

    if (!nomorSPK) errors.push('Nomor SPK wajib diisi');
    else if (!spk) errors.push('Nomor SPK tidak ditemukan');
    else if (spk.status !== SPK_STATUS.AKTIF) errors.push(`SPK berstatus ${spk.status}, invoice hanya untuk SPK Aktif`);
    if (!nomor) errors.push('Nomor Invoice wajib diisi');
    else if (nomorDipakai.has(normalisasi(nomor)) || (rencana.has(normalisasi(nomor)) && rencana.get(normalisasi(nomor)) !== termin?.id)) errors.push('Nomor Invoice sudah dipakai');
    if (!(ke >= 1)) errors.push('Termin ke- harus angka mulai dari 1');
    if (!(top >= 0 && top <= 365)) errors.push('TOP harus angka 0 sampai 365');
    if (!kirim) errors.push('Delivery Date wajib diisi dengan format dd/mm/yyyy');
    else if (kirim > hariIni) errors.push('Delivery Date tidak boleh di masa depan');
    if (isi(row['Tanggal BAST']) && !bast) errors.push('Tanggal BAST tidak terbaca, pakai format dd/mm/yyyy');

    let nilai = null;
    if (spk && ke >= 1) {
      const kunci = `${spk.id}|${ke}`;
      if (punyaTermin && !termin) errors.push(`SPK ini hanya punya ${spk.termins.length} termin`);
      else if (termin?.invoiceId || (spk.invoices || []).some(i => i.termin === ke)) errors.push(`Termin ${ke} sudah punya invoice`);
      else if (terminDipakai.has(kunci)) errors.push(`Termin ${ke} muncul dua kali di file`);
      else {
        if (termin && !termin.tanggalBAST && !isi(row['Tanggal BAST'])) errors.push(`Termin ${ke} belum punya BAST. Isi kolom Tanggal BAST`);
        if (termin?.tanggalBAST && bast && bast !== termin.tanggalBAST) errors.push(`Tanggal BAST berbeda dari yang tercatat (${termin.tanggalBAST})`);
        if (bast && spk.periodeStart && bast < spk.periodeStart) errors.push('Tanggal BAST sebelum periode SPK mulai');
        const dppFile = bacaRupiah(row['Nominal DPP']);
        const gajiFile = bacaRupiah(row['Gaji']);
        if (gajiFee && !persenSah(spk.persenMfee)) errors.push('Persen management fee di SPK ini tidak valid. Betulkan SPK-nya dulu');
        else if (gajiFee) {
          if (isi(row['Gaji'])) nilai = gajiFile > 0 ? { gaji: gajiFile, dpp: Math.round(gajiFile * spk.persenMfee / 100) } : null;
          else if (termin) nilai = pecahNilai(termin.dpp, spk);
          if (!nilai) errors.push(isi(row['Gaji']) ? 'Gaji harus berupa angka, misalnya 9500000' : 'Gaji wajib diisi untuk skema Gaji + Management Fee');
          else if (isi(row['Nominal DPP']) && !(Math.abs(dppFile - nilai.dpp) <= 1)) errors.push(`Nominal DPP harus sama dengan management fee ${spk.persenMfee}% dari gaji (${formatRp(nilai.dpp)})`);
        } else {
          if (isi(row['Gaji']) && gajiFile !== 0) errors.push('Kolom Gaji hanya untuk SPK dengan skema Gaji + Management Fee');
          if (isi(row['Nominal DPP'])) nilai = dppFile > 0 ? { gaji: 0, dpp: dppFile } : null;
          else if (termin) nilai = { gaji: 0, dpp: termin.dpp };
          if (!nilai) errors.push(isi(row['Nominal DPP']) ? 'Nominal DPP harus berupa angka, misalnya 10000000' : 'Nominal DPP wajib diisi');
          else if (termin && nilai.dpp !== termin.dpp) errors.push(`Nominal DPP berbeda dari nilai termin (${formatRp(termin.dpp)}). Sesuaikan di Atur Pembagian dulu`);
        }
      }
      if (nilai && nilai.gaji + nilai.dpp < MIN_NILAI) errors.push(`Nilai tagihan hanya ${formatRp(nilai.gaji + nilai.dpp)}. Cek lagi angkanya`);
      if (nilai && errors.length === 0) {
        const n = nilai.gaji + nilai.dpp;
        if (termin && n !== termin.dpp) peringatan.push(`Nilai termin berubah dari ${formatRp(termin.dpp)}`);
        totalSPK.set(spk.id, totalSPK.get(spk.id) + n);
        const lebih = totalSPK.get(spk.id) - Math.round(parseNominal(spk.nominalSPK));
        if (lebih > 0) peringatan.push(`Total invoice melebihi nominal SPK sebesar ${formatRp(lebih)}`);
      }
      terminDipakai.add(kunci);
    }
    if (nomor) nomorDipakai.add(normalisasi(nomor));

    const valid = errors.length === 0;
    return {
      row: row.barisKe || idx + 2, nomorSPK, nomor, errors, peringatan, valid, namaClient: spk?.namaClient || '', nilai: nilai ? nilai.dpp + nilai.gaji : 0, spkId: spk?.id,
      form: valid ? invoiceKosong({ nomorInvoice: nomor, termin: ke, top, terminId: termin?.id || null, ...nilai, deliveryDate: kirim, tanggalBAST: bast, nomorResi: String(row['Nomor Resi'] ?? '') }) : null,
    };
  });
};

export const terapkanImporInvoice = (hasil, spkData, rules) => {
  let data = spkData;
  hasil.filter(h => h.valid).forEach(h => {
    data = data.map(s => {
      if (s.id !== h.spkId) return s;
      const { tanggalBAST, ...form } = h.form;
      const inv = lengkapiInvoice(form, s, data, rules);
      const termins = s.termins && s.termins.map(t => (t.id === inv.terminId && !t.tanggalBAST ? { ...t, tanggalBAST } : t));
      return pasangInvoice({ ...s, ...(termins ? { termins } : {}) }, inv);
    });
  });
  return data;
};

export const downloadTemplateInvoice = () => {
  const judul = KOLOM.map(k => (KOLOM_WAJIB.includes(k) ? `${k} (*)` : k));
  const contoh = [
    ['SPK/2026/001', 'INV/2026/001', 1, 30, '01/05/2026', 10000000, '', '30/04/2026', 'JNE123456'],
    ['SPK/2026/002', 'INV/2026/002', 1, 30, '01/05/2026', '', 8000000, '30/04/2026', ''],
  ];
  const panduan = [
    ['Kolom', 'Cara mengisi'],
    ['Nomor SPK (*)', 'Harus sama dengan nomor SPK yang sudah Aktif di aplikasi'],
    ['Nomor Invoice (*)', 'Belum pernah dipakai'],
    ['Termin ke- (*)', 'Sesuai tab Termin di detail SPK'],
    ['TOP (hari) (*)', 'Angka 0 sampai 365'],
    ['Delivery Date (*)', 'dd/mm/yyyy, tanggal invoice dikirim'],
    ['Nominal DPP', 'Boleh kosong bila SPK punya jadwal termin. Bila diisi harus sama dengan nilai termin'],
    ['Gaji', 'Hanya untuk skema Gaji + Management Fee. Bila kosong, dihitung dari nilai termin'],
    ['Tanggal BAST', 'dd/mm/yyyy. Wajib bila BAST termin belum diisi di aplikasi'],
    ['Nomor Resi', 'Boleh kosong'],
    ['Penulisan nilai', 'Angka saja, misalnya 10000000 atau Rp 10.000.000. Jangan tulis 10jt atau 9,5 juta'],
    ['Catatan', 'Hapus dua baris contoh sebelum upload. Maksimal 500 baris dan 5 MB'],
  ];
  const lembar = (isiLembar, lebar) => { const ws = XLSX.utils.aoa_to_sheet(isiLembar); ws['!cols'] = lebar.map(wch => ({ wch })); return ws; };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, lembar([judul, ...contoh], judul.map(() => 18)), 'Template Invoice');
  XLSX.utils.book_append_sheet(wb, lembar(panduan, [20, 80]), 'Panduan');
  XLSX.writeFile(wb, 'Template_Invoice_SPKProgress.xlsx');
};
