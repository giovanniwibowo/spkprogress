import { SKEMA } from './constants';
import { calcInvoice, kasDiharapkan, kasInvoice, pecahNilai } from './utils';
import { lengkapiInvoice, invoiceKosong, pasangInvoice, periksaImporInvoice, terapkanImporInvoice } from './invoice';
import { buatTermin, daftarKejar } from './termin';

const H = '2026-06-15';
const spk = (o = {}) => ({ id: 's1', nomorSPK: 'SPK/1', namaClient: 'PT Contoh', jenisClient: 'Swasta', namaSales: 'Andi', status: 'Aktif', nominalSPK: 33000000, jenisTagihan: 'Bulanan', periodeStart: '2026-01-01', periodeEnd: '2026-03-31', invoices: [], ...o });
const gaji = (o) => spk({ skemaTagihan: SKEMA.GAJI, persenMfee: 10, ...o });
const denganTermin = (s) => ({ ...s, termins: buatTermin(s) });
const baris = (o = {}) => ({ 'Nomor SPK': 'spk/1', 'Nomor Invoice': 'INV-1', 'Termin ke-': 1, 'TOP (hari)': 30, 'Delivery Date': '01/02/2026', 'Nominal DPP': '', Gaji: '', 'Tanggal BAST': '31/01/2026', 'Nomor Resi': '', ...o });

test('gaji + management fee: pajak hanya dari fee', () => {
  expect(calcInvoice(1000000, 10000000)).toEqual({ dpp: 1000000, gaji: 10000000, vat: 110000, pph23: 20000, total: 11110000 });
  expect(kasDiharapkan(1000000, 'Swasta', 10000000)).toBe(11090000);
  expect(kasDiharapkan(1000000, 'BUMN', 10000000)).toBe(10980000);
  expect(calcInvoice(1000000).total).toBe(1110000);
});
test('nilai termin dipecah tanpa selisih rupiah', () => {
  expect(pecahNilai(11000000, gaji())).toEqual({ gaji: 10000000, dpp: 1000000 });
  [1, 7, 10999999, 33333333].forEach(n => { const p = pecahNilai(n, gaji()); expect(p.gaji + p.dpp).toBe(n); });
  expect(pecahNilai(11000000, spk())).toEqual({ gaji: 0, dpp: 11000000 });
});
test('fee AE persen dihitung dari management fee', () => {
  const rules = [{ id: 'r', aktif: true, namaSales: 'Andi', namaClient: '', berlakuMulai: '2020-01-01', jenis: 'persen', basis: 'tagihan', tiers: [{ min: 0, nilai: 1 }] }];
  const inv = lengkapiInvoice(invoiceKosong({ nomorInvoice: 'A', dpp: 1000000, gaji: 10000000 }), gaji(), [], rules);
  expect([inv.total, inv.gaji, inv.feeAE]).toEqual([11110000, 10000000, 9800]);
});
test('invoice memperbarui nilai termin dengan gaji + fee', () => {
  const s = denganTermin(gaji());
  const inv = lengkapiInvoice(invoiceKosong({ nomorInvoice: 'A', terminId: s.termins[0].id, dpp: 900000, gaji: 9000000 }), s, [], []);
  const h = pasangInvoice(s, inv);
  expect(h.termins[0]).toMatchObject({ invoiceId: inv.id, dpp: 9900000, nomorInvoice: 'A' });
  expect(h.termins[1].dpp).toBe(11000000);
  expect(buatTermin({ ...h, termins: undefined }).reduce((a, t) => a + t.dpp, 0)).toBe(33000000);
});
test('daftar kejar memakai uang yang diterima dari gaji + fee', () => {
  const s = denganTermin(gaji());
  s.termins[0].tanggalBAST = '2026-06-01';
  expect(daftarKejar([s], H).find(r => r.tindakan === 'kirim').nilai).toBe(11090000);
  const isi = pasangInvoice(s, lengkapiInvoice(invoiceKosong({ nomorInvoice: 'A', terminId: s.termins[0].id, dpp: 1000000, gaji: 10000000, deliveryDate: '2026-06-01' }), s, [], []));
  expect(daftarKejar([isi], H).find(r => r.tindakan === 'faktur').nilai).toBe(kasInvoice(isi.invoices[0], isi));
});
describe('upload invoice', () => {
  const cek = (rows, data) => periksaImporInvoice(rows, data, H);
  test('nilai kosong diambil dari termin, BAST dari file', () => {
    const data = [denganTermin(spk())];
    const h = cek([baris(), baris({ 'Nomor Invoice': 'INV-2', 'Termin ke-': '2', 'Nominal DPP': 'Rp 11.000.000' })], data);
    expect(h.map(x => x.errors)).toEqual([[], []]);
    const s = terapkanImporInvoice(h, data, [])[0];
    expect(s.invoices.map(i => [i.nomorInvoice, i.dpp, i.total])).toEqual([['INV-1', 11000000, 12210000], ['INV-2', 11000000, 12210000]]);
    expect(s.termins.map(t => [Boolean(t.invoiceId), t.tanggalBAST])).toEqual([[true, '2026-01-31'], [true, '2026-01-31'], [false, '']]);
    expect(s.invoices[0]).not.toHaveProperty('tanggalBAST');
    expect(cek([baris()], [s])[0].errors.join()).toMatch('sudah dipakai');
    expect(cek([baris({ 'Nomor Invoice': 'X' })], [s])[0].errors).toEqual(['Termin 1 sudah punya invoice']);
  });
  test('skema gaji', () => {
    const data = [denganTermin(gaji())];
    const [a, b, c, d] = cek([baris(), baris({ 'Nomor Invoice': 'B', 'Termin ke-': 2, Gaji: 9000000 }), baris({ 'Nomor Invoice': 'C', 'Termin ke-': 3, Gaji: 9000000, 'Nominal DPP': 9000000 }), baris({ 'Nomor Invoice': 'D', 'Termin ke-': 4 })], data);
    expect([a.form.gaji, a.form.dpp, b.form.gaji, b.form.dpp]).toEqual([10000000, 1000000, 9000000, 900000]);
    expect([c.valid, d.valid]).toEqual([false, false]);
  });
  test.each([
    [{ 'Nomor SPK': 'X' }, 'tidak ditemukan'], [{ 'Nomor Invoice': '' }, 'wajib diisi'], [{ 'Termin ke-': 9 }, 'hanya punya 3'], [{ 'Termin ke-': 1.5 }, 'angka mulai dari 1'],
    [{ 'TOP (hari)': 366 }, '0 sampai 365'], [{ 'TOP (hari)': '' }, '0 sampai 365'], [{ 'Delivery Date': '31/02/2026' }, 'dd/mm/yyyy'], [{ 'Delivery Date': '16/06/2026' }, 'masa depan'],
    [{ 'Tanggal BAST': '' }, 'belum punya BAST'], [{ 'Tanggal BAST': 'x' }, 'tidak terbaca'], [{ 'Nominal DPP': 5 }, 'berbeda dari nilai termin'], [{ Gaji: 5 }, 'hanya untuk SPK'],
  ])('menolak %j', (o, pesan) => expect(cek([baris(o)], [denganTermin(spk())])[0].errors.join()).toMatch(pesan));
  test('nilai yang bukan angka utuh, terlalu kecil, atau tanggal palsu ditolak', () => {
    const g = [denganTermin(gaji())];
    ['9,5 juta', '10jt', 'x', -5, 4].forEach(v => expect(cek([baris({ Gaji: v })], g)[0].valid).toBe(false));
    expect(cek([baris({ 'Nominal DPP': '10jt' })], [spk()])[0].valid).toBe(false);
    [20261221, 1022026000, 1, 0, -3].forEach(v => expect(cek([baris({ 'Delivery Date': v })], [denganTermin(spk())])[0].errors.join()).toMatch('dd/mm/yyyy'));
    expect(cek([baris({ 'Delivery Date': 46054 })], [denganTermin(spk())])[0].form.deliveryDate).toBe('2026-02-01');
    ['12,5', -10, 0, 101].forEach(p => expect(cek([baris()], [{ ...g[0], persenMfee: p }])[0].valid).toBe(false));
  });
  test('peringatan bila nilai termin berubah atau melebihi nominal SPK', () => {
    const [a, b] = cek([baris({ Gaji: 10000000 }), baris({ 'Nomor Invoice': 'B', 'Termin ke-': 2, Gaji: 900000000 })], [denganTermin(gaji())]);
    expect(a.peringatan).toEqual([]);
    expect(b.valid).toBe(true);
    expect(b.peringatan.join()).toMatch(/berubah dari.*melebihi nominal SPK/);
  });
  test('jadwal dari invoice lama memakai nomor termin invoice sebagai bulan', () => {
    const inv = (n) => ({ id: 'i' + n, termin: n, dpp: 11000000, deliveryDate: '2026-03-01', nomorInvoice: 'L' + n });
    const s = denganTermin(spk({ invoices: [inv(2), inv(3)] }));
    expect(s.termins.map(t => [t.ke, t.invoiceId, t.dpp])).toEqual([[1, null, 11000000], [2, 'i2', 11000000], [3, 'i3', 11000000]]);
    expect(cek([baris({ 'Termin ke-': 3 })], [s])[0].errors).toEqual(['Termin 3 sudah punya invoice']);
    expect(cek([baris()], [s])[0].valid).toBe(true);
    expect(buatTermin(spk({ invoices: [inv(7)] })).map(t => t.ke)).toEqual([1, 2, 3]);
  });
  test('ganda di file, SPK tidak aktif, dan SPK tanpa termin', () => {
    const data = [denganTermin(spk())];
    expect(cek([baris(), baris({ 'Nomor Invoice': 'inv-1 ', 'Termin ke-': 2 })], data)[1].errors).toEqual(['Nomor Invoice sudah dipakai']);
    expect(cek([baris(), baris({ 'Nomor Invoice': 'Z' })], data)[1].errors.join()).toMatch('muncul dua kali');
    expect(cek([baris()], [spk({ status: 'Draft' })])[0].errors.join()).toMatch('berstatus Draft');
    expect(cek([baris()], [spk()])[0].errors).toEqual(['Nominal DPP wajib diisi']);
    expect(cek([baris({ 'Nominal DPP': 5000, Gaji: '-' })], [spk()])[0].valid).toBe(true);
  });
});
