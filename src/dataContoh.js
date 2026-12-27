import { INVOICE_STATUS, LS, SKEMA, SPK_STATUS } from './constants';
import { adaData } from './storage';
import { FEE_BASIS, FEE_JENIS, FEE_STATUS, kunciFee, loadFeeRules, saveFeeRules } from './feeAE';
import { loadBatasFaktur, normalKlien, saveBatasFaktur } from './batasFaktur';
import { invoiceKosong, lengkapiInvoice, pasangInvoice } from './invoice';
import { buatTermin, tambahHari, terminKosong } from './termin';
import { calcInvoice, kasInvoice, newId, normalisasi, pecahNilai, saveSPK, tanggalLokal } from './utils';

// ─── Data contoh ──────────────────────────────────────────────────────────────
// Semua klien, talent, dan nomor di sini fiktif. Besaran nilainya dibuat wajar untuk vendor outsourcing IT.
// Tanggal dihitung dari hari ini, supaya Daftar Kejar dan aging selalu berisi.
const AWALAN = 'contoh_';
const KLIEN = {
  SAP: ['PT Samudra Arta Persada', 'BUMN', 'Bu Ratna Dewi', 'Jl. Anggrek Raya No. 18, Jakarta Selatan'],
  DLN: ['PT Dayaguna Lintas Negara', 'BUMN', 'Pak Bagus Santoso', 'Jl. Kenanga No. 7, Jakarta Pusat'],
  LKA: ['PT Lentera Karya Abadi', 'Swasta', 'Bu Maya Lestari', 'Jl. Melati No. 24, Jakarta Pusat'],
  CND: ['PT Cakra Niaga Digital', 'Swasta', 'Pak Yusuf Hakim', 'Jl. Teratai No. 3, Tangerang'],
  MSS: ['PT Mitra Sentana Sejahtera', 'Swasta', 'Bu Clara Wijaya', 'Jl. Flamboyan No. 11, Bekasi'],
  KBM: ['PT Kirana Buana Makmur', 'Swasta', 'Pak Dimas Prakoso', 'Jl. Cempaka No. 52, Bandung'],
  WKT: ['PT Wastu Karsa Teknologi', 'Swasta', 'Bu Intan Permata', 'Jl. Dahlia No. 9, Depok'],
};
const A = 'Andi Wijaya';
const R = 'Rina Kusuma';

// k: klien, s: sales, j: judul, n: nominal sebelum PPN, m: bulan mulai (0 = bulan ini), b: lama bulan, t: talent
// bagi: persen per termin (jenis Termin), gaji: skema Gaji + Management Fee
// kirim: hari dari BAST ke kirim, fp: hari dari kirim ke faktur, bayar: hari dari kirim ke pembayaran (null = belum)
const DAFTAR = [
  { k: 'SAP', s: A, j: 'Penyediaan Tenaga Ahli Backend', n: 269800000, m: -5, b: 6, t: ['Raka Mahendra', 'Sinta Maharani'], kirim: 14, fp: 9, bayar: 38 },
  { k: 'SAP', s: A, j: 'Penyediaan Tenaga Ahli UI/UX', n: 154400000, m: -3, b: 4, t: ['Nadia Putri'], kirim: 11, fp: 12, bayar: 41 },
  { k: 'SAP', s: A, j: 'Pengembangan Portal Layanan Internal', n: 262600000, m: -4, b: 5, bagi: [20, 60, 20], t: ['Tim Proyek Portal'], kirim: 14, fp: 6, bayar: 45 },
  { k: 'SAP', s: R, j: 'Penyediaan Tenaga Ahli Mobile', n: 306000000, m: -7, b: 8, t: ['Fajar Nugroho', 'Lukman Arif'], kirim: 9, fp: 14, bayar: 36, tahan: ['Daily report talent kosong', 'Mega Safitri'] },
  { k: 'SAP', s: R, j: 'Penyediaan Tenaga Ahli QA', n: 145700000, m: -9, b: 6, t: ['Putri Ayu'], kirim: 7, fp: 8, bayar: 33 },
  { k: 'SAP', s: A, j: 'Penyediaan Tenaga Ahli Data', n: 216500000, m: -4, b: 5, t: ['Galih Pratama'], kirim: 12, fp: 5, bayar: null },
  { k: 'SAP', s: A, j: 'Penyediaan Business Analyst', n: 245300000, m: -2, b: 6, t: ['Wulan Sari', 'Rendi Saputra'], kirim: 60, tahan: ['SIK belum terbit', 'Bayu Setiawan'] },
  { k: 'SAP', s: R, j: 'Pengembangan Dasbor Monitoring', n: 257700000, m: -1, b: 4, bagi: [20, 60, 20], t: ['Tim Proyek Dasbor'], kirim: 14, fp: 7, bayar: 40 },
  { k: 'DLN', s: R, j: 'Penyediaan Tenaga Ahli Integrasi', n: 277100000, m: -8, b: 12, t: ['Hafiz Ramadhan'], kirim: 2, fp: 11, bayar: 29 },
  { k: 'DLN', s: A, j: 'Implementasi Sistem Pelaporan', n: 798200000, m: -6, b: 9, bagi: [20, 30, 40, 10], t: ['Tim Proyek Pelaporan'], kirim: 5, fp: 0, bayar: 47 },
  { k: 'LKA', s: A, j: 'Alih Daya Admin Operasional', n: 81900000, m: -3, b: 6, gaji: 10, t: ['Dewi Anggraini'], kirim: 4, fp: 1, bayar: 15 },
  { k: 'LKA', s: A, j: 'Alih Daya Staf Dokumentasi', n: 56100000, m: -6, b: 6, gaji: 10, t: ['Yoga Permana'], kirim: 4, fp: 1, bayar: 14 },
  { k: 'LKA', s: R, j: 'Alih Daya Staf Layanan', n: 214500000, m: -4, b: 5, gaji: 10, t: ['Rizal Fauzi', 'Tania Kirana', 'Bima Aditya'], kirim: 15, fp: 3, bayar: 37 },
  { k: 'LKA', s: A, j: 'Alih Daya Staf Verifikasi', n: 63900000, m: -2, b: 3, gaji: 10, t: ['Lia Amelia'], kirim: 47, tahan: ['Menunggu konfirmasi klien', 'Mega Safitri'] },
  { k: 'CND', s: R, j: 'Penyediaan Frontend Engineer', n: 69300000, m: -2, b: 4, t: ['Arya Wibowo'], kirim: 4, fp: 0, bayar: 19 },
  { k: 'CND', s: A, j: 'Penyediaan DevOps Engineer', n: 141200000, m: -5, b: 6, t: ['Reza Firmansyah'], kirim: 2, fp: 0, bayar: 33 },
  { k: 'MSS', s: A, j: 'Pengembangan Aplikasi Pemesanan', n: 282200000, m: -5, b: 5, bagi: [25, 25, 25, 25], t: ['Tim Proyek Pemesanan'], kirim: 1, fp: 0, bayar: 13 },
  { k: 'MSS', s: R, j: 'Modul Laporan Penjualan', n: 25600000, m: -2, b: 1, bagi: [100], t: ['Tim Proyek Laporan'], kirim: 1, fp: 0, bayar: 13 },
  { k: 'KBM', s: R, j: 'Penyediaan System Analyst', n: 64800000, m: -4, b: 3, t: ['Citra Ningrum'], kirim: 0, fp: 0, bayar: 29 },
  { k: 'WKT', s: A, j: 'Penyediaan Fullstack Engineer', n: 73900000, m: -4, b: 3, t: ['Ilham Maulana'], kirim: 2, fp: 0, bayar: 83 },
  { k: 'WKT', s: R, j: 'Penyediaan Backend Engineer', n: 74800000, m: -6, b: 3, t: ['Vino Alamsyah'], kirim: 7, fp: 0, bayar: null },
  { k: 'KBM', s: A, j: 'Penyediaan Product Designer', n: 129600000, m: 1, b: 6, t: ['Salsa Nabila'], status: SPK_STATUS.MENUNGGU },
  { k: 'CND', s: R, j: 'Penyediaan Scrum Master', n: 153400000, m: 1, b: 6, t: ['Oka Pradana'], status: SPK_STATUS.DRAFT },
  { k: 'MSS', s: A, j: 'Pengembangan Aplikasi Gudang', n: 126300000, m: -2, b: 3, bagi: [50, 50], t: ['Tim Proyek Gudang'], status: SPK_STATUS.DIBATALKAN },
];

const awalBulan = (hariIni, geser) => {
  const [y, m] = hariIni.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + geser, 1)).toISOString().slice(0, 10);
};

const terminProyek = (spk, bagi, bulan, hariIni, mulai) => {
  let sisa = spk.nominalSPK;
  return bagi.map((p, i) => {
    const dpp = i === bagi.length - 1 ? sisa : Math.round(spk.nominalSPK * p / 100);
    sisa -= dpp;
    return terminKosong({ ke: i + 1, dpp, akhir: tambahHari(awalBulan(hariIni, mulai + Math.ceil(bulan * (i + 1) / bagi.length)), -1) });
  });
};

const ATURAN_FEE = [
  { namaSales: A, namaClient: '', jenis: FEE_JENIS.PERSEN, basis: FEE_BASIS.TAGIHAN, tiers: [{ min: 0, nilai: 1 }, { min: 100000000, nilai: 1.5 }] },
  { namaSales: R, namaClient: '', jenis: FEE_JENIS.PERSEN, basis: FEE_BASIS.TAGIHAN, tiers: [{ min: 0, nilai: 1 }] },
  { namaSales: A, namaClient: KLIEN.LKA[0], jenis: FEE_JENIS.FLAT, basis: FEE_BASIS.TAGIHAN, tiers: [{ min: 0, nilai: 50000 }] },
].map(r => ({ ...r, berlakuMulai: '2020-01-01', aktif: true }));

// ID selalu baru setiap kali dimuat, supaya tidak bentrok dengan contoh lama yang disimpan user
const aturanBaru = (kode) => ATURAN_FEE.map((r, i) => ({ ...r, id: `${kode}_fee${i + 1}` }));
export const buatDataContoh = (hariIni = tanggalLokal(), kode = newId(AWALAN), aturan = aturanBaru(kode)) => {
  const urutan = {};
  let nomorInvoice = 0;
  let data = DAFTAR.map((d, i) => {
    const [namaClient, jenisClient, namaPIC, alamatClient] = KLIEN[d.k];
    urutan[d.k] = (urutan[d.k] || 0) + 1;
    const mulai = awalBulan(hariIni, d.m);
    const formal = ![SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU].includes(d.status);
    const dibuat = [tambahHari(mulai, -8), hariIni].sort()[0];
    const spk = {
      id: `${kode}_${i + 1}`, contoh: true, namaClient, jenisClient, namaPIC, groupClient: '', alamatClient, namaSales: d.s,
      talents: d.t.map((nama, x) => ({ id: `t${x + 1}`, nama, onboard: mulai, offboard: '' })),
      nomorSPK: formal ? `SPK/${d.k}/${mulai.slice(0, 4)}/${String(urutan[d.k] * 7 + 12).padStart(3, '0')}` : '', judulSPK: d.j,
      tanggalTerbit: formal ? tambahHari(mulai, -12) : '', tanggalDiterima: formal ? tambahHari(mulai, -8) : '',
      periodeStart: mulai, periodeEnd: tambahHari(awalBulan(hariIni, d.m + d.b), -1), nominalSPK: d.n, jenisTagihan: d.bagi ? 'Termin' : 'Bulanan',
      skemaTagihan: d.gaji ? SKEMA.GAJI : SKEMA.PENUH, persenMfee: d.gaji || '', rekeningPembayaran: 'Rekening perusahaan (contoh)', deskripsi: '',
      status: d.status || SPK_STATUS.AKTIF, invoices: [], billingPlan: [], createdAt: `${dibuat}T00:00:00.000Z`,
    };
    if (d.status) return spk;
    const termins = d.bagi ? terminProyek(spk, d.bagi, d.b, hariIni, d.m) : buatTermin(spk);
    return { ...spk, ...(d.bagi ? { terminManual: true } : {}), termins: termins.map(t => {
      const bast = tambahHari(t.akhir, 4);
      return bast <= tambahHari(hariIni, 5) ? { ...t, tanggalBAST: bast } : t;
    }) };
  });

  // Invoice, faktur, dan pembayaran disusun menurut tanggal kirim, dengan hitungan yang sama seperti di form
  const kejadian = data.flatMap((spk, i) => (spk.termins || []).filter(t => t.tanggalBAST).map(t => ({ i, id: t.id, kirim: tambahHari(t.tanggalBAST, DAFTAR[i].kirim) })))
    .sort((a, b) => a.kirim.localeCompare(b.kirim));
  kejadian.forEach(({ i, id, kirim }) => {
    const d = DAFTAR[i];
    const spk = data[i];
    const termin = spk.termins.find(t => t.id === id);
    if (kirim > hariIni) {
      if (d.tahan && termin.tanggalBAST <= hariIni) data[i] = { ...spk, termins: spk.termins.map(t => (t.id === id ? { ...t, alasanTertahan: d.tahan[0], picInternal: d.tahan[1] } : t)) };
      return;
    }
    nomorInvoice += 1;
    let inv = lengkapiInvoice(invoiceKosong({
      nomorInvoice: `INV/${kirim.slice(0, 4)}/${kirim.slice(5, 7)}/${String(nomorInvoice).padStart(4, '0')}`, termin: termin.ke, terminId: id,
      ...pecahNilai(termin.dpp, spk), deliveryDate: kirim, nomorResi: `RESI${100200 + nomorInvoice * 37}`,
    }), spk, data, aturan);
    const tglFaktur = tambahHari(kirim, d.fp ?? 0);
    const tglBayar = d.bayar == null ? null : tambahHari(kirim, d.bayar);
    if (tglFaktur <= hariIni) {
      inv = { ...inv, status: INVOICE_STATUS.FAKTUR_TERKIRIM, faktur: { nomorFaktur: `FP-CONTOH-${String(nomorInvoice).padStart(4, '0')}`, nominalFaktur: calcInvoice(inv.dpp, inv.gaji).total, tanggalFaktur: tglFaktur, alasanPenggantian: '' } };
      if (tglBayar && tglBayar <= hariIni) {
        inv = kunciFee({ ...inv, status: INVOICE_STATUS.DONE, payment: { nominal: kasInvoice(inv, spk), tanggal: tglBayar } }, spk, aturan, data);
        const tglFee = tambahHari(tglBayar, 21);
        if (tglFee <= hariIni) inv = { ...inv, feeAEStatus: FEE_STATUS.DIBAYAR, feeDibayarPada: tglFee };
      }
    }
    data = data.map((s, x) => (x === i ? pasangInvoice(s, inv) : s));
  });
  // SPK yang semua tagihannya sudah lunas ditandai Selesai
  return data.map(s => (s.status === SPK_STATUS.AKTIF && s.termins.every(t => t.invoiceId) && s.invoices.every(x => x.status === INVOICE_STATUS.DONE) ? { ...s, status: SPK_STATUS.SELESAI } : s));
};

// spk.contoh: true = masih asli, 'diubah' = contoh yang sudah diubah user
export const adaContoh = (spkData) => spkData.some(s => s.contoh);
const isiSPK = ({ _checksum, _tampered, ...o }) => JSON.stringify(o);
export const tandaiContohDiubah = (baru, lama) => {
  const asal = new Map(lama.filter(s => s.contoh).map(s => [s.id, s]));
  return baru.map(s => {
    const l = asal.get(s.id);
    if (!l || s === l || s.contoh === 'diubah') return s;
    // Sekali diubah tetap diubah, walau yang disimpan berasal dari salinan layar yang lebih lama
    return l.contoh === 'diubah' || isiSPK(s) !== isiSPK(l) ? { ...s, contoh: 'diubah' } : s;
  });
};

// Menambah data contoh tanpa menyentuh data yang sudah ada
const BATAS_CONTOH = [{ namaClient: KLIEN.SAP[0], tanggal: 10 }, { namaClient: KLIEN.DLN[0], tanggal: 0 }];
// Contoh lama yang disimpan user memakai nomor yang sama, jadi muatan berikutnya diberi akhiran -2, -3, dan seterusnya
const nomorUnik = (contoh, ada) => {
  const semua = (list) => list.flatMap(s => [s.nomorSPK, ...(s.invoices || []).map(i => i.nomorInvoice), ...(s.termins || []).map(t => t.nomorInvoice)]).filter(Boolean).map(normalisasi);
  const dipakai = new Set(semua(ada));
  const nomorContoh = semua(contoh);
  const bentrok = (akhir) => nomorContoh.some(x => dipakai.has(x + akhir));
  let n = 1;
  while (bentrok(n === 1 ? '' : `-${n}`)) n += 1;
  const akhiran = n === 1 ? '' : `-${n}`;
  const ubah = (o, k) => (o[k] ? { ...o, [k]: o[k] + akhiran } : o);
  return akhiran ? contoh.map(s => ({ ...ubah(s, 'nomorSPK'), invoices: s.invoices.map(i => ubah(i, 'nomorInvoice')), ...(s.termins ? { termins: s.termins.map(t => ubah(t, 'nomorInvoice')) } : {}) })) : contoh;
};

export const muatDataContoh = (spkData) => {
  if (adaContoh(spkData)) return;
  const kode = newId(AWALAN);
  const aturan = aturanBaru(kode);
  saveSPK([...spkData, ...nomorUnik(buatDataContoh(tanggalLokal(), kode, aturan), spkData)]); // lebih dulu, supaya tarif contoh tidak tertinggal sendirian bila penyimpanan penuh
  const rules = loadFeeRules();
  const bentrok = (r) => rules.some(x => x.aktif && normalisasi(x.namaSales) === normalisasi(r.namaSales) && normalisasi(x.namaClient) === normalisasi(r.namaClient));
  saveFeeRules([...rules, ...aturan.filter(r => !bentrok(r))]);
  const batas = loadBatasFaktur();
  const kurang = BATAS_CONTOH.filter(c => !batas.some(b => normalKlien(b.namaClient) === normalKlien(c.namaClient)));
  saveBatasFaktur([...batas, ...kurang.map((c, i) => ({ ...c, id: `${kode}_bf${i + 1}` }))]);
};

// Yang dihapus hanya yang masih persis seperti aslinya. Tarif, batas, atau SPK contoh yang sudah diubah menjadi milik user.
const KOLOM_FEE = ['namaSales', 'namaClient', 'jenis', 'basis', 'berlakuMulai', 'aktif', 'tiers'];
const sama = (a, b, kolom) => kolom.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
export const hapusDataContoh = (spkData, { termasukDiubah = false } = {}) => {
  saveFeeRules(loadFeeRules().filter(r => !(String(r.id).startsWith(AWALAN) && ATURAN_FEE.some(c => sama(c, r, KOLOM_FEE)))));
  saveBatasFaktur(loadBatasFaktur().filter(b => !(String(b.id).startsWith(AWALAN) && BATAS_CONTOH.some(c => sama(c, b, ['namaClient', 'tanggal'])))));
  saveSPK(spkData.filter(s => !(s.contoh === true || (s.contoh && termasukDiubah))).map(({ contoh, ...s }) => s));
};

// Kunjungan pertama di browser yang belum punya data
export const isiDataContohAwal = () => {
  try { if (!adaData(LS.SPK)) muatDataContoh([]); } catch { /* aplikasi tetap terbuka tanpa data contoh */ }
};
