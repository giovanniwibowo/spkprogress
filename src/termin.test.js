import { bacaDaftar } from './storage';
import { loadFeeRules } from './feeAE';
import { bacaPersen, bagiRata, buatTermin, daftarKejar, pecahBulan, rapikanPembagian, selaraskanTermin, statusTermin } from './termin';
import { cariBatas, saveBatasFaktur } from './batasFaktur';
import { getFakturStatus, loadSPKWithIntegrityCheck } from './utils';

const spk = (o = {}) => ({ id: 's1', namaClient: 'PT. Samudra Arta (Persero) Tbk', jenisClient: 'BUMN', status: 'Aktif', nominalSPK: 100000000, jenisTagihan: 'Bulanan', periodeStart: '2026-01-01', periodeEnd: '2026-03-31', invoices: [], ...o });
const H = '2026-06-15';
beforeEach(() => { localStorage.clear(); saveBatasFaktur([{ id: 0, namaClient: 'Samudra Arta', tanggal: 10 }]); });

test('periode dipecah per bulan, termasuk akhir bulan dan sisa hari', () => {
  expect(pecahBulan('2026-01-01', '2026-03-31')).toEqual([{ mulai: '2026-01-01', akhir: '2026-01-31' }, { mulai: '2026-02-01', akhir: '2026-02-28' }, { mulai: '2026-03-01', akhir: '2026-03-31' }]);
  expect(pecahBulan('2026-01-15', '2026-03-01').map(p => p.akhir)).toEqual(['2026-02-14', '2026-03-01']);
  expect(pecahBulan('2026-01-31', '2026-03-30').map(p => p.mulai)).toEqual(['2026-01-31', '2026-02-28']);
  expect(pecahBulan('2026-03-01', '2026-01-01')).toEqual([]);
});
test('bagi rata selalu berjumlah sama dengan nominal', () => {
  [[100000000, 3], [1000001, 7], [5, 5]].forEach(([n, k]) => expect(bagiRata(n, k).reduce((a, b) => a + b, 0)).toBe(n));
});
test('jadwal termin dibuat saat aktif, sekali saja', () => {
  const s = selaraskanTermin(spk());
  expect(s.termins.map(t => t.dpp)).toEqual([33333333, 33333333, 33333334]);
  expect(selaraskanTermin(spk({ status: 'Menunggu SPK' })).termins).toBeUndefined();
  expect(buatTermin(spk({ jenisTagihan: 'Termin' }))).toHaveLength(1);
  expect(selaraskanTermin(s, s)).toBe(s);
});
test('perubahan nominal atau periode menyesuaikan termin tanpa menghapus isian', () => {
  const s = selaraskanTermin(spk());
  expect(selaraskanTermin({ ...s, periodeEnd: '2026-02-28' }, s).termins).toHaveLength(2);
  const isi = { ...s, termins: s.termins.map((t, i) => (i === 0 ? { ...t, tanggalBAST: '2026-02-01' } : t)) };
  const naik = selaraskanTermin({ ...isi, nominalSPK: 200000000 }, isi);
  expect(naik.termins.reduce((a, t) => a + t.dpp, 0)).toBe(200000000);
  expect(naik.termins[0].tanggalBAST).toBe('2026-02-01');
});
test('SPK lama dengan invoice: invoice menjadi termin, sisanya termin baru', () => {
  const s = spk({ invoices: [{ id: 'i1', termin: 1, dpp: 40000000, deliveryDate: '2026-02-01', nomorInvoice: 'A' }] });
  expect(buatTermin(s).map(t => [t.dpp, t.invoiceId])).toEqual([[40000000, 'i1'], [30000000, null], [30000000, null]]);
  expect(buatTermin({ ...s, jenisTagihan: 'Termin' }).map(t => t.dpp)).toEqual([40000000, 60000000]);
});
test('pembagian persen: pembulatan dirapikan, total salah ditolak', () => {
  const r = (...d) => d.map((dpp, i) => ({ id: i, dpp, invoiceId: null }));
  expect(rapikanPembagian(r(33330000, 33330000, 33330000), 100000000).rows.map(x => x.dpp)).toEqual([33330000, 33330000, 33340000]);
  expect(rapikanPembagian(r(40000000, 50000000), 100000000).error).toMatch('kurang 10%');
  expect(rapikanPembagian(r(60000000, 50000000), 100000000).error).toMatch('lebih 10%');
  expect(rapikanPembagian(r(100000000, 0), 100000000).error).toMatch('Termin 2');
  expect([bacaPersen('33,33'), bacaPersen('50.5'), bacaPersen('1,2,3')]).toEqual([33.33, 50.5, NaN]);
});
test('status termin mengikuti BAST dan invoice', () => {
  const s = spk();
  const st = (tanggalBAST) => statusTermin({ tanggalBAST }, s, H);
  expect([st(''), st('2026-06-16'), st(H), st('2026-06-14')]).toEqual(['belum_bast', 'terjadwal', 'siap', 'terlambat']);
});
test('batas faktur hanya untuk klien yang terdaftar', () => {
  expect(cariBatas('PT Samudra Arta')).toBe(10);
  expect(cariBatas('samudra  arta')).toBe(10);
  expect(cariBatas('PT Lain')).toBeNull();
  expect(getFakturStatus('2026-05-20', 'Samudra Arta', '2026-06-10')).toMatchObject({ sisa: 0, status: 'Jatuh Tempo', tanggalExpired: '2026-06-10' });
  expect(getFakturStatus('2026-12-20', 'Samudra Arta', '2027-01-11').status).toBe('Expired');
  expect(getFakturStatus('2020-01-01', 'PT Lain', H)).toBeNull();
  saveBatasFaktur([{ id: 1, namaClient: 'PT Lain', tanggal: 15 }]);
  expect([cariBatas('Lain'), cariBatas('Samudra Arta')]).toEqual([15, null]);
});
test('daftar kejar memilih tindakan yang benar', () => {
  const inv = (id, o) => ({ id, nomorInvoice: id, termin: 1, dpp: 1000000, top: 30, status: 'Faktur Terkirim', ...o });
  const t = (id, o) => ({ id, ke: 1, dpp: 1000000, tanggalBAST: '', akhir: '', invoiceId: null, ...o });
  const s = spk({
    termins: [t('telat', { tanggalBAST: '2026-06-01' }), t('dekat', { tanggalBAST: '2026-06-22' }), t('jauh', { tanggalBAST: '2026-06-23' }), t('tanpa', { akhir: '2026-05-31' }), t('berjalan', { akhir: '2026-06-30' })],
    invoices: [inv('belumfp', { status: 'Terkirim', deliveryDate: '2026-06-10' }), inv('basi', { deliveryDate: '2026-05-01', faktur: { tanggalFaktur: '2026-05-02' } }),
      inv('jatuh', { deliveryDate: '2026-05-10', faktur: { tanggalFaktur: '2026-06-02' } }), inv('aman', { deliveryDate: '2026-06-10', faktur: { tanggalFaktur: '2026-06-11' } }), inv('lunas', { status: 'Done Payment', deliveryDate: '2026-01-01' })],
  });
  const hasil = Object.fromEntries(daftarKejar([s], H).map(r => [r.id, [r.tindakan, r.telat, r.mendesak]]));
  expect(hasil).toEqual({ telat: ['kirim', 14, true], dekat: ['kirim', -7, false], tanpa: ['bast', 15, true], belumfp: ['faktur', -25, false], basi: ['pengganti', 5, true], jatuh: ['bayar', 6, true] });
  expect(daftarKejar([{ ...s, status: 'Dibatalkan', invoices: [] }], H)).toEqual([]);
});

test('periode berubah: isian ikut pindah, isian yang akan hilang diberi tanda', () => {
  const s = selaraskanTermin(spk());
  const isi = { ...s, termins: s.termins.map((t, i) => (i === 0 ? { ...t, catatan: 'x' } : t)) };
  const panjang = selaraskanTermin({ ...isi, periodeEnd: '2026-05-31' }, isi);
  expect(panjang.termins.map(t => t.dpp)).toEqual([20000000, 20000000, 20000000, 20000000, 20000000]);
  expect([panjang.termins[0].catatan, panjang.perluCekTermin]).toEqual(['x', false]);
  const geser = selaraskanTermin({ ...isi, periodeStart: '2026-02-01' }, isi);
  expect([geser.termins.length, geser.termins[0].catatan, geser.perluCekTermin]).toEqual([3, 'x', true]);
  expect(selaraskanTermin({ ...s, terminManual: true, periodeEnd: '2026-05-31' }, s)).toMatchObject({ perluCekTermin: true, termins: s.termins });
});
test('nominal dikosongkan lalu diisi lagi tidak menjadikan DPP nol', () => {
  const s = selaraskanTermin(spk());
  const kosong = selaraskanTermin({ ...s, nominalSPK: '', status: 'Menunggu SPK' }, s);
  expect(selaraskanTermin({ ...kosong, nominalSPK: 50000000, status: 'Aktif' }, kosong).termins.reduce((a, t) => a + t.dpp, 0)).toBe(50000000);
});
test('SPK Aktif lama tanpa jadwal tidak dibuatkan jadwal saat diedit', () => {
  expect(selaraskanTermin(spk({ namaPIC: 'B' }), spk()).termins).toBeUndefined();
  expect(selaraskanTermin(spk(), spk({ status: 'Menunggu SPK' })).termins).toHaveLength(3);
});
test('data rusak: tidak error, isi asli disalin', () => {
  ['{}', 'null', '5', '"x"', 'abc{', '[null]'].forEach(v => {
    localStorage.setItem('k', v);
    expect(bacaDaftar('k')).toEqual([]);
    expect(localStorage.getItem('k_rusak')).toBe(v);
  });
  localStorage.setItem('spk_fee_ae', '[{}, {"namaSales":"A","tiers":[null]}]');
  ['01/12/2026', 'x', '2026-99-99'].forEach(t => expect(getFakturStatus(t, 'Samudra Arta', H)).toBeNull());
  localStorage.setItem('spk_data', JSON.stringify([{ id: 'a', invoices: [null], termins: [null, { id: 't' }], talents: {} }]));
  expect(loadSPKWithIntegrityCheck()[0]).toMatchObject({ invoices: [], termins: [{ id: 't' }], talents: [], _tampered: true });
  expect(loadFeeRules()).toEqual([]);
  const inv = (o) => ({ id: 'x', status: 'Terkirim', dpp: 1, termin: 1, ...o });
  expect(daftarKejar([spk({ invoices: [inv({}), inv({ deliveryDate: '2026-06-01', top: 300000000 })] })], H)).toHaveLength(2);
});
