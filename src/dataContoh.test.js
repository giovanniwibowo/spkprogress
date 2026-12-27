import { adaContoh, buatDataContoh, hapusDataContoh, isiDataContohAwal, muatDataContoh, tandaiContohDiubah } from './dataContoh';
import { kunciFee, loadFeeRules, saveFeeRules } from './feeAE';
import { cariBatas, klienTanpaBatas, loadBatasFaktur, saveBatasFaktur } from './batasFaktur';
import { daftarKejar } from './termin';
import { calcInvoice, kasInvoice, loadSPKWithIntegrityCheck, nilaiTagihan, saveSPK } from './utils';

beforeEach(() => localStorage.clear());

test.each(['2026-12-27', '2027-01-01', '2027-02-28', '2028-02-29', '2027-07-31'])('data contoh konsisten bila dimuat %s', (hari) => {
  const data = buatDataContoh(hari);
  expect(data.length).toBeGreaterThanOrEqual(20);
  const nomor = data.flatMap(s => s.invoices.map(i => i.nomorInvoice));
  expect(nomor.length).toBeGreaterThan(40);
  expect(new Set(nomor).size).toBe(nomor.length);
  const spk = data.map(s => s.nomorSPK).filter(Boolean);
  expect(new Set(spk).size).toBe(spk.length);
  data.forEach(s => {
    if (s.termins) expect(s.termins.reduce((a, t) => a + t.dpp, 0)).toBe(s.nominalSPK);
    s.invoices.forEach(i => {
      const t = s.termins.find(x => x.invoiceId === i.id);
      expect([t.dpp, t.ke, i.total]).toEqual([nilaiTagihan(i), i.termin, calcInvoice(i.dpp, i.gaji).total]);
      [i.deliveryDate, i.faktur?.tanggalFaktur, i.payment?.tanggal, i.feeDibayarPada].filter(Boolean).forEach(d => expect(d <= hari).toBe(true));
      if (i.payment) expect(i.payment.nominal).toBe(kasInvoice(i, s));
    });
  });
  data.forEach(s => [s.tanggalTerbit, s.tanggalDiterima, s.createdAt.slice(0, 10)].forEach(d => expect(d <= hari).toBe(true)));
  expect(new Set(data.map(s => s.status)).size).toBe(5);
});
test('daftar kejar contoh memuat semua jenis tindakan utama', () => {
  isiDataContohAwal();
  const jenis = new Set(daftarKejar(loadSPKWithIntegrityCheck()).map(r => r.tindakan));
  ['kirim', 'bayar'].forEach(t => expect(jenis.has(t)).toBe(true));
});
test('fee contoh sama dengan hitungan aplikasi', () => {
  muatDataContoh([]);
  const data = loadSPKWithIntegrityCheck();
  const rules = loadFeeRules();
  data.forEach(s => s.invoices.filter(i => i.payment && i.feeAEStatus === 'Belum dibayar').forEach(i => expect(kunciFee(i, s, rules, data).feeAE).toBe(i.feeAE)));
});
test('hanya mengisi browser yang belum punya data, dan bisa dihapus bersih', () => {
  isiDataContohAwal();
  const d = loadSPKWithIntegrityCheck();
  expect([adaContoh(d), d.some(s => s._tampered), cariBatas('PT Samudra Arta Persada')]).toEqual([true, false, 10]);
  hapusDataContoh([...d, { id: 'asli', namaClient: 'Asli', invoices: [] }]);
  isiDataContohAwal();
  expect([loadSPKWithIntegrityCheck().map(s => s.id), loadFeeRules(), cariBatas('PT Samudra Arta Persada')]).toEqual([['asli'], [], null]);
  saveSPK([]);
  isiDataContohAwal();
  expect(loadSPKWithIntegrityCheck()).toEqual([]);
});
test('yang sudah diubah user tidak ikut terhapus', () => {
  isiDataContohAwal();
  saveFeeRules(loadFeeRules().map(r => (r.namaSales === 'Rina Kusuma' ? { ...r, tiers: [{ min: 0, nilai: 3 }] } : r)));
  saveBatasFaktur(loadBatasFaktur().map(b => (b.tanggal === 10 ? { ...b, tanggal: 20 } : b)));
  const d = loadSPKWithIntegrityCheck();
  const diedit = tandaiContohDiubah(d.map((s, i) => (i === 0 ? { ...s, namaClient: 'Klien Saya' } : { ...s })), d);
  expect(diedit.filter(s => s.contoh === 'diubah').map(s => s.namaClient)).toEqual(['Klien Saya']);
  hapusDataContoh(diedit);
  const sisa = loadSPKWithIntegrityCheck();
  expect([sisa.map(s => s.namaClient), adaContoh(sisa), sisa.some(s => s._tampered)]).toEqual([['Klien Saya'], false, false]);
  expect([loadFeeRules().map(r => r.namaSales), loadBatasFaktur().map(b => b.tanggal)]).toEqual([['Rina Kusuma'], [20]]);
  hapusDataContoh(diedit, { termasukDiubah: true });
  expect(loadSPKWithIntegrityCheck()).toEqual([]);
});
test('klien BUMN tanpa batas faktur diberi tahu, 0 berarti sengaja tanpa batas', () => {
  const s = { namaClient: 'PT Lama', jenisClient: 'BUMN', invoices: [{ status: 'Faktur Terkirim' }] };
  expect(klienTanpaBatas([s, s, { ...s, namaClient: 'B', jenisClient: 'Swasta' }])).toEqual(['PT Lama']);
  saveBatasFaktur([{ id: 1, namaClient: 'Lama', tanggal: 0 }]);
  expect([klienTanpaBatas([s]), cariBatas('PT Lama')]).toEqual([[], null]);
});
test('tanda diubah tidak hilang pada simpan berikutnya dari salinan layar lama', () => {
  isiDataContohAwal();
  const awal = loadSPKWithIntegrityCheck();
  const layar = { ...awal[0], namaPIC: 'X' };
  const satu = tandaiContohDiubah([layar, ...awal.slice(1)], awal);
  const dua = tandaiContohDiubah([{ ...layar, namaPIC: 'Y' }, ...satu.slice(1)], satu);
  const kembali = tandaiContohDiubah([{ ...awal[0] }, ...satu.slice(1)], satu);
  expect([satu[0].contoh, dua[0].contoh, kembali[0].contoh, satu[1].contoh]).toEqual(['diubah', 'diubah', 'diubah', true]);
});
test('muat, simpan sebagian, lalu muat lagi: semua id tetap unik', () => {
  isiDataContohAwal();
  const d = loadSPKWithIntegrityCheck();
  saveFeeRules(loadFeeRules().map(r => ({ ...r, aktif: false })));
  saveBatasFaktur(loadBatasFaktur().map(b => ({ ...b, namaClient: 'Ganti ' + b.tanggal })));
  hapusDataContoh(tandaiContohDiubah(d.map((s, i) => (i < 2 ? { ...s, namaPIC: 'X' } : s)), d));
  muatDataContoh(loadSPKWithIntegrityCheck());
  const hasil = loadSPKWithIntegrityCheck();
  expect(hasil).toHaveLength(d.length + 2);
  [hasil.map(x => x.nomorSPK), hasil.flatMap(x => x.invoices.map(i => i.nomorInvoice))].forEach(l => { const isi = l.filter(Boolean); expect(new Set(isi).size).toBe(isi.length); });
  [hasil, loadFeeRules(), loadBatasFaktur(), hasil.flatMap(s => s.invoices), hasil.flatMap(s => s.termins || [])].forEach(l => expect(new Set(l.map(x => x.id)).size).toBe(l.length));
});
