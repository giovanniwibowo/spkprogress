import { INVOICE_STATUS, SPK_STATUS } from './constants';
import { getFakturStatus, kasDiharapkan, newId, nilaiTagihan, pecahNilai, parseNominal, tanggalLokal } from './utils';

// ─── Termin ───────────────────────────────────────────────────────────────────
// spk.termins = [{ id, ke, mulai, akhir, dpp, tanggalBAST, nomorInvoice, picInternal, alasanTertahan, catatan, invoiceId }]
// dpp di termin adalah nilai tagihan sebelum PPN (pada skema Gaji + Management Fee: gaji + fee). Persen selalu dihitung dari DPP, jadi jumlahnya tidak pernah meleset karena pembulatan.

export const ALASAN_TERTAHAN = ['SIK belum terbit', 'Output/fitur belum tuntas', 'Daily report talent kosong', 'Talent belum lengkap', 'Menunggu konfirmasi klien', 'Lainnya'];

const keUTC = (iso) => new Date(iso + 'T00:00:00Z');
const keISO = (d) => d.toISOString().slice(0, 10);
export const tambahHari = (iso, n) => keISO(new Date(keUTC(iso).getTime() + n * 86400000));
export const selisihHari = (a, b) => Math.round((keUTC(a) - keUTC(b)) / 86400000);
const tambahBulan = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const akhirBulan = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return keISO(new Date(Date.UTC(y, m - 1 + n, Math.min(d, akhirBulan))));
};

export const pecahBulan = (mulai, akhir) => {
  const hasil = [];
  if (!mulai || !akhir || akhir < mulai) return hasil;
  for (let i = 0; i < 120; i++) {
    const awal = tambahBulan(mulai, i);
    if (awal > akhir) break;
    const ujung = tambahHari(tambahBulan(mulai, i + 1), -1);
    hasil.push({ mulai: awal, akhir: ujung < akhir ? ujung : akhir });
  }
  return hasil;
};

export const bagiRata = (nominal, n) => {
  const dasar = Math.floor(nominal / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? nominal - dasar * (n - 1) : dasar));
};

export const terminKosong = (o = {}) => ({ id: newId('trm'), ke: 1, mulai: '', akhir: '', dpp: 0, tanggalBAST: '', nomorInvoice: '', picInternal: '', alasanTertahan: '', catatan: '', invoiceId: null, ...o });

const periodeTagihan = (spk) => (spk.jenisTagihan === 'Termin' ? [{ mulai: spk.periodeStart, akhir: spk.periodeEnd }] : pecahBulan(spk.periodeStart, spk.periodeEnd));

export const buatTermin = (spk) => {
  const nominal = Math.round(parseNominal(spk.nominalSPK));
  if (nominal <= 0) return [];
  const periode = periodeTagihan(spk);
  const invoices = (spk.invoices || []).slice().sort((a, b) => a.termin - b.termin);
  // SPK lama yang sudah punya invoice: tiap invoice menjadi termin, sisa nilainya dibagi ke bulan yang belum ditagih.
  // Pada tagihan bulanan, nomor termin invoice dianggap bulan ke-N. Bila nomornya ganda atau di luar periode, dipakai urutannya.
  const nomor = invoices.map(i => i.termin);
  const nomorCocok = spk.jenisTagihan !== 'Termin' && new Set(nomor).size === nomor.length && nomor.every(n => n >= 1 && n <= periode.length);
  const ada = invoices.map((i, idx) => terminKosong({ ke: nomorCocok ? i.termin : idx + 1, dpp: nilaiTagihan(i), tanggalBAST: i.deliveryDate, nomorInvoice: i.nomorInvoice, invoiceId: i.id }));
  const sisa = nominal - invoices.reduce((a, i) => a + nilaiTagihan(i), 0);
  const terpakai = new Set(ada.map(t => t.ke));
  const bebas = periode.map((p, i) => ({ ...p, ke: i + 1 })).filter(p => !terpakai.has(p.ke));
  if (sisa <= 0) return ada;
  if (bebas.length === 0) return ada.length ? [...ada, terminKosong({ ke: ada.length + 1, dpp: sisa, akhir: spk.periodeEnd || '' })] : [];
  const nilai = bagiRata(sisa, bebas.length);
  return [...ada, ...bebas.map((p, i) => terminKosong({ ...p, dpp: nilai[i] }))].sort((a, b) => a.ke - b.ke);
};

const ISIAN = ['tanggalBAST', 'nomorInvoice', 'picInternal', 'alasanTertahan', 'catatan'];
export const adaIsian = (t) => ISIAN.some(k => t[k]);

// Jadwal baru dari periode SPK; isian termin lama dipindahkan ke termin dengan tanggal mulai yang sama.
export const buatUlangTermin = (spk) => {
  const lama = new Map((spk.termins || []).filter(t => t.mulai).map(t => [t.mulai, t]));
  return buatTermin(spk).map(t => {
    const l = lama.get(t.mulai);
    return l ? { ...l, ke: t.ke, akhir: t.akhir, dpp: t.dpp } : t;
  });
};

const skalakan = (termins, nominal) => {
  const total = termins.reduce((a, t) => a + t.dpp, 0);
  const nilai = total > 0 ? termins.map(t => Math.round(t.dpp * nominal / total)) : bagiRata(nominal, termins.length);
  nilai[nilai.length - 1] += nominal - nilai.reduce((a, b) => a + b, 0);
  return termins.map((t, i) => ({ ...t, dpp: nilai[i] }));
};

// Dipanggil setiap SPK disimpan dari form: buat jadwal saat SPK menjadi Aktif, dan sesuaikan bila nilai atau periode berubah.
// SPK Aktif lama tanpa jadwal tidak disentuh; Finance membuat jadwalnya sendiri.
export const selaraskanTermin = (baru, lama = null) => {
  const ada = baru.termins || [];
  if ((baru.invoices || []).length > 0) return baru;
  if (ada.length === 0) return baru.status === SPK_STATUS.AKTIF && lama?.status !== SPK_STATUS.AKTIF ? { ...baru, termins: buatTermin(baru) } : baru;
  const nominal = Math.round(parseNominal(baru.nominalSPK));
  if (nominal <= 0) return baru; // nominal sedang dikosongkan, pembagian lama disimpan dulu
  const periodeBeda = Boolean(lama) && ['periodeStart', 'periodeEnd', 'jenisTagihan'].some(k => (lama[k] || '') !== (baru[k] || ''));
  let hasil = baru;
  if (periodeBeda && periodeTagihan(baru).length > 0) {
    const termins = buatUlangTermin(baru);
    const id = new Set(termins.map(t => t.id));
    const hilang = ada.some(t => adaIsian(t) && !id.has(t.id));
    // Persen yang diatur sendiri, atau isian di bulan yang hilang, tidak diubah diam-diam: Finance diminta memeriksa
    hasil = baru.terminManual || hilang ? { ...baru, perluCekTermin: true } : { ...baru, termins, perluCekTermin: false };
  }
  const total = hasil.termins.reduce((a, t) => a + t.dpp, 0);
  return total === nominal ? hasil : { ...hasil, termins: skalakan(hasil.termins, nominal) };
};

export const persenTermin = (dpp, nominal) => (nominal > 0 ? Math.round(dpp / nominal * 10000) / 100 : 0);
export const bacaPersen = (v) => { const t = String(v ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };

// Simpan pembagian: selisih pembulatan kecil (maks. 0,05% nilai SPK) masuk ke termin terakhir yang belum ditagih.
export const rapikanPembagian = (rows, nominal) => {
  if (rows.length === 0) return { error: 'Minimal satu termin' };
  const kosong = rows.findIndex(r => !(r.dpp > 0));
  if (kosong >= 0) return { error: `Termin ${kosong + 1}: isi persentase lebih dari 0` };
  const selisih = nominal - rows.reduce((a, r) => a + r.dpp, 0);
  const persen = Math.abs(selisih) / nominal * 100;
  const teks = persen.toLocaleString('id-ID', { maximumFractionDigits: 2 });
  if (persen > 0.05) return { error: `Total harus 100%. Sekarang ${selisih > 0 ? 'kurang' : 'lebih'} ${teks}%.` };
  if (selisih === 0) return { rows };
  const idx = rows.map(r => !r.invoiceId).lastIndexOf(true);
  if (idx < 0) return { error: 'Semua termin sudah ditagih, pembagian tidak bisa diubah.' };
  return { rows: rows.map((r, i) => (i === idx ? { ...r, dpp: r.dpp + selisih } : r)) };
};

export const STATUS_TERMIN = {
  belum_bast: ['Belum ada BAST', 'bg-gray-100 text-gray-700'],
  terjadwal: ['Terjadwal', 'bg-blue-100 text-blue-800'],
  siap: ['Siap kirim', 'bg-green-100 text-green-800'],
  terlambat: ['Terlambat kirim', 'bg-red-100 text-red-700'],
  terkirim: ['Terkirim', 'bg-indigo-100 text-indigo-800'],
  faktur: ['Faktur terkirim', 'bg-purple-100 text-purple-800'],
  lunas: ['Lunas', 'bg-green-100 text-green-800'],
};

export const statusTermin = (t, spk, hariIni = tanggalLokal()) => {
  const inv = t.invoiceId && (spk.invoices || []).find(i => i.id === t.invoiceId);
  if (inv) return inv.status === INVOICE_STATUS.DONE ? 'lunas' : inv.status === INVOICE_STATUS.FAKTUR_TERKIRIM ? 'faktur' : 'terkirim';
  if (!t.tanggalBAST) return 'belum_bast';
  if (t.tanggalBAST > hariIni) return 'terjadwal';
  return t.tanggalBAST === hariIni ? 'siap' : 'terlambat';
};

// Bagian nominal SPK yang tidak ada di termin mana pun, misalnya setelah DPP invoice dikoreksi turun
export const belumTerbagi = (spk) => ((spk.termins || []).length ? Math.round(parseNominal(spk.nominalSPK)) - spk.termins.reduce((a, t) => a + parseNominal(t.dpp), 0) : 0);

export const belumDitagih = (spk) => (spk.termins || []).filter(t => !t.invoiceId);

// ─── Daftar Kejar ─────────────────────────────────────────────────────────────
export const TINDAKAN = {
  kirim: 'Kirim invoice',
  bast: 'Isi tanggal BAST',
  faktur: 'Kejar faktur pajak',
  pengganti: 'Buat faktur pengganti',
  bayar: 'Tagih pembayaran',
};
const DEKAT = 7; // hari sebelum tenggat, tagihan mulai muncul di daftar

export const daftarKejar = (spkData, hariIni = tanggalLokal()) => {
  const rows = [];
  spkData.forEach(spk => {
    const tambah = (o) => rows.push({ spk, nilai: kasDiharapkan(o.dpp, spk.jenisClient, o.gaji), ...o });
    if ([SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk.status)) {
      belumDitagih(spk).forEach(t => {
        const dasar = { id: t.id, termin: t, ke: t.ke, ...pecahNilai(t.dpp, spk), nomor: t.nomorInvoice };
        if (t.tanggalBAST) {
          const telat = selisihHari(hariIni, t.tanggalBAST);
          if (telat >= -DEKAT) tambah({ ...dasar, tindakan: 'kirim', tenggat: t.tanggalBAST, telat, mendesak: telat > 0 });
        } else if (t.akhir && t.akhir < hariIni) {
          tambah({ ...dasar, tindakan: 'bast', tenggat: t.akhir, telat: selisihHari(hariIni, t.akhir), mendesak: true });
        }
      });
    }
    (spk.invoices || []).filter(i => i.status !== INVOICE_STATUS.DONE).forEach(inv => {
      const termin = (spk.termins || []).find(t => t.invoiceId === inv.id) || null;
      const dasar = { id: inv.id, invoice: inv, termin, ke: inv.termin, dpp: inv.dpp, gaji: inv.gaji, nomor: inv.nomorInvoice };
      // Data lama bisa tanpa tanggal kirim atau dengan TOP tak wajar; tetap tampil, dianggap jatuh tempo hari ini
      const kirim = /^\d{4}-\d{2}-\d{2}$/.test(inv.deliveryDate || '') && !Number.isNaN(Date.parse(inv.deliveryDate)) ? inv.deliveryDate : hariIni;
      const jatuhTempo = tambahHari(kirim, Math.min(Math.max(Number(inv.top) || 0, 0), 365));
      const telat = selisihHari(hariIni, jatuhTempo);
      if (inv.status === INVOICE_STATUS.TERKIRIM) {
        tambah({ ...dasar, tindakan: 'faktur', tenggat: jatuhTempo, telat, mendesak: telat > 0 });
        return;
      }
      const batas = getFakturStatus(inv.faktur?.tanggalFaktur, spk.namaClient, hariIni);
      if (batas && batas.sisa < 0) tambah({ ...dasar, tindakan: 'pengganti', tenggat: batas.tanggalExpired, telat: -batas.sisa, mendesak: true });
      else if (telat >= -DEKAT || (batas && batas.sisa <= DEKAT)) tambah({ ...dasar, tindakan: 'bayar', tenggat: jatuhTempo, telat, mendesak: telat > 0 || Boolean(batas && batas.sisa <= 3), batas });
    });
  });
  return rows.sort((a, b) => Number(b.mendesak) - Number(a.mendesak) || b.telat - a.telat || b.nilai - a.nilai);
};
