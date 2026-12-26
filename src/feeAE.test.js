import { kasDiharapkan, parseNominal, parseTanggal } from './utils';
import { FEE_STATUS, cariRule, hitungFee, kunciFee, ruleTerpakai, statusFee, validateFeeRule } from './feeAE';

const rule = (o = {}) => ({ id: 'r1', namaSales: 'Sales A', namaClient: '', jenis: 'persen', basis: 'tagihan', berlakuMulai: '2026-01-01', aktif: true, tiers: [{ min: 0, nilai: 1 }], ...o });
const bayar = (id, dpp, tanggal) => ({ id, dpp, status: 'Done Payment', payment: { nominal: dpp, tanggal } });
const hitung = (rules, o = {}) => hitungFee({ rules, namaSales: 'Sales A', namaClient: 'Klien X', dpp: 100000000, tanggal: '2026-06-15', ...o });
const TIER = [{ min: 0, nilai: 1 }, { min: 100000000, nilai: 1.5 }, { min: 200000000, nilai: 2 }];

test('persen dihitung dari DPP dikurangi PPh 23', () => {
  expect(hitung([rule()]).fee).toBe(980000);
  expect(hitung([rule({ tiers: [{ min: 0, nilai: 0.5 }] })]).fee).toBe(490000);
});
test('nominal tetap tidak bergantung pada DPP', () => {
  expect(hitung([rule({ jenis: 'flat', tiers: [{ min: 0, nilai: 50000 }] })]).fee).toBe(50000);
});
test('tier berpindah tepat di batas bawah', () => {
  const r = [rule({ tiers: TIER })];
  expect(hitung(r, { dpp: 99999999 }).detail.tier).toBe(1);
  expect(hitung(r, { dpp: 100000000 }).detail.tier).toBe(2);
  expect(hitung(r, { dpp: 200000000 }).fee).toBe(3920000);
});
test('akumulasi bulan dan tahun hanya menghitung tagihan terbayar milik sales itu', () => {
  const spkData = [
    { namaSales: 'sales  a', namaClient: 'Klien X', invoices: [bayar('a', 60000000, '2026-06-01'), bayar('b', 90000000, '2026-05-01'), bayar('c', 500000000, '2026-06-20'), { id: 'd', dpp: 500000000, status: 'Terkirim' }] },
    { namaSales: 'Sales B', namaClient: 'Klien X', invoices: [bayar('e', 500000000, '2026-06-01')] },
  ];
  expect(hitung([rule({ basis: 'bulan', tiers: TIER })], { dpp: 50000000, spkData }).detail.dasarTier).toBe(110000000);
  expect(hitung([rule({ basis: 'tahun', tiers: TIER })], { dpp: 50000000, spkData }).detail.dasarTier).toBe(200000000);
  expect(hitung([rule({ basis: 'bulan', tiers: TIER })], { dpp: 60000000, spkData, invoiceId: 'a' }).detail.dasarTier).toBe(60000000);
});
test('memilih tarif menurut tanggal, pengecualian klien, dan status aktif', () => {
  const rules = [rule(), rule({ id: 'r2', berlakuMulai: '2026-07-01' }), rule({ id: 'r3', namaClient: 'Klien X' }), rule({ id: 'r4', namaClient: 'Klien Y', aktif: false })];
  const cari = (namaClient, tanggal) => cariRule(rules, { namaSales: ' SALES a ', namaClient, tanggal })?.id;
  expect(cari('Lain', '2026-06-30')).toBe('r1');
  expect(cari('Lain', '2026-07-01')).toBe('r2');
  expect(cari('klien x', '2026-08-01')).toBe('r3');
  expect(cari('Klien Y', '2026-06-01')).toBe('r1');
  expect(cari('Lain', '2025-12-31')).toBeUndefined();
});
test('tanpa tarif tidak diam-diam memakai 1%', () => {
  const inv = kunciFee(bayar('a', 1000000, '2026-06-01'), { namaSales: 'Sales Z' }, [rule()], []);
  expect(inv).toMatchObject({ feeAE: 0, feeAEStatus: FEE_STATUS.BELUM_DIATUR, feeDetail: null });
});
test('fee yang sudah dibayar tidak dihitung ulang', () => {
  const inv = { ...bayar('a', 1000000, '2026-06-01'), feeAE: 12345, feeAEStatus: FEE_STATUS.DIBAYAR };
  expect(kunciFee(inv, { namaSales: 'Sales A' }, [rule()], [])).toBe(inv);
});
test('validasi menolak tarif yang salah', () => {
  const tiers = (t) => validateFeeRule(rule({ tiers: t })).tiers;
  expect(validateFeeRule(rule())).toEqual({});
  expect(validateFeeRule(rule({ namaSales: ' ' })).namaSales).toBeTruthy();
  expect(validateFeeRule(rule({ berlakuMulai: '' })).berlakuMulai).toBeTruthy();
  expect(tiers([])).toBeTruthy();
  expect(tiers([{ min: 5, nilai: 1 }])).toBeTruthy();
  expect(tiers([{ min: 0, nilai: '' }])).toBeTruthy();
  expect(tiers([{ min: 0, nilai: -1 }])).toBeTruthy();
  expect(tiers([{ min: 0, nilai: 101 }])).toBeTruthy();
  expect(tiers([{ min: 0, nilai: 1 }, { min: 0, nilai: 2 }])).toBeTruthy();
  expect(validateFeeRule(rule({ id: 'baru', namaSales: 'sales a' }), [rule()]).umum).toBeTruthy();
});
test('tarif yang pernah dipakai terdeteksi', () => {
  expect(ruleTerpakai('r1', [{ invoices: [{ feeDetail: { ruleId: 'r1' } }] }])).toBe(true);
  expect(ruleTerpakai('r1', [{ invoices: [{}] }])).toBe(false);
});
test('hitung ulang tagihan bertanggal bayar sama memberi angka yang sama', () => {
  const rules = [rule({ basis: 'bulan', tiers: [{ min: 0, nilai: 1 }, { min: 100000000, nilai: 2 }] })];
  const spk = { namaSales: 'Sales A', namaClient: 'Klien X', invoices: [] };
  const a = kunciFee(bayar('a', 60000000, '2026-06-10'), spk, rules, [spk]);
  a.feeDetail.dikunciPada = '2026-06-10T01:00:00.000Z';
  spk.invoices.push(a);
  const b = kunciFee(bayar('b', 60000000, '2026-06-10'), spk, rules, [spk]);
  spk.invoices.push(b);
  expect([a.feeAE, b.feeAE]).toEqual([588000, 1176000]);
  expect(kunciFee(a, spk, rules, [spk]).feeAE).toBe(588000);
  expect(kunciFee(b, spk, rules, [spk]).feeAE).toBe(1176000);
});
test('data v2.3 tidak dianggap fee sudah dibayar', () => {
  const lama = { ...bayar('a', 100000000, '2026-06-01'), feeAE: 980000, feeAEStatus: 'Done Payment' };
  expect(statusFee(lama)).toBe(FEE_STATUS.DATA_LAMA);
  expect(kunciFee(lama, { namaSales: 'Sales Z' }, [], [])).toBe(lama);
  expect(kunciFee(lama, { namaSales: 'Sales A' }, [rule()], []).feeAEStatus).toBe(FEE_STATUS.BELUM_DIBAYAR);
});
test('nominal Indonesia dan internasional terbaca benar', () => {
  const kasus = { '300.000.000': 300000000, '300.000': 300000, 'Rp 1.234.567,89': 1234567.89, '1,234,567.89': 1234567.89, '1234567.89': 1234567.89, '1500000': 1500000, abc: 0, '-5': 0 };
  Object.entries(kasus).forEach(([teks, hasil]) => expect(parseNominal(teks)).toBe(hasil));
  expect(parseNominal(1234.567)).toBe(1234.567);
});
test('tanggal impor terbaca dan tanggal mustahil ditolak', () => {
  expect(parseTanggal('01/04/2026')).toBe('2026-04-01');
  expect(parseTanggal('2026-4-1')).toBe('2026-04-01');
  expect(parseTanggal(46113)).toBe('2026-04-01');
  expect(parseTanggal('31/02/2026')).toBe('');
});
test('kas diharapkan berbeda untuk BUMN dan swasta', () => {
  expect(kasDiharapkan(100000000, 'BUMN')).toBe(98000000);
  expect(kasDiharapkan(100000000, 'Swasta')).toBe(109000000);
});
