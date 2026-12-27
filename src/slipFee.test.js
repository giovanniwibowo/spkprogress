import { barisFee, bulanFee, daftarBulan, namaBulan, ringkasFee } from './slipFee';

const inv = (id, tanggal, fee, status, o = {}) => ({ id, status: 'Done Payment', payment: { tanggal, nominal: 1 }, feeAE: fee, feeAEStatus: status, ...o });
const data = [
  { namaSales: 'Andi Wijaya', invoices: [inv('a', '2026-11-30', 100, 'Belum dibayar'), inv('b', '2026-12-01', 200, 'Fee dibayar'), inv('c', '2026-12-31', 300, 'Belum dibayar'), inv('d', '2026-12-05', 999, 'Done Payment'), { id: 'e', status: 'Terkirim', feeAE: 5, feeAEStatus: 'Estimasi' }] },
  { namaSales: 'andi  wijaya ', invoices: [inv('f', '2026-12-10', 0, 'Tarif belum diatur')] },
  { namaSales: 'Rina', invoices: [inv('g', '2026-12-10', 700, 'Belum dibayar')] },
  { namaSales: 'Andi Wijaya' },
];
test('hanya fee milik sales itu dari invoice yang sudah dibayar klien', () => {
  expect(barisFee(data, 'Andi Wijaya').map(r => r.inv.id)).toEqual(['c', 'f', 'd', 'b', 'a']);
});
test('bulan slip mengikuti tanggal klien membayar', () => {
  const rows = barisFee(data, 'Andi Wijaya');
  expect(daftarBulan(rows)).toEqual(['2026-12', '2026-11']);
  expect(namaBulan('2026-12')).toBe('Desember 2026');
  expect(bulanFee({ inv: {} })).toBe('');
  expect(bulanFee({ inv: { payment: { tanggal: '31/12/2026' } } })).toBe('');
});
test('fee yang menunggu konfirmasi tidak dijumlahkan', () => {
  const des = barisFee(data, 'Andi Wijaya').filter(r => bulanFee(r) === '2026-12');
  expect(ringkasFee(des)).toEqual({ belum: 300, sudah: 200, total: 500, menunggu: 2 });
});
