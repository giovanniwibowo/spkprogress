import React, { useState } from 'react';
import { formatRp } from '../utils';
import { barisFee, bulanFee, daftarBulan, namaBulan, ringkasFee } from '../slipFee';
import { FEE_STATUS, labelNilai, statusFee } from '../feeAE';
import { Badge, Btn, Select } from './UI';
import SlipFee from './SlipFee';

// Kata-kata status dari sudut pandang Sales
const STATUS = {
  [FEE_STATUS.BELUM_DIBAYAR]: ['Belum dibayarkan', 'bg-yellow-100 text-yellow-800'],
  [FEE_STATUS.DIBAYAR]: ['Sudah dibayarkan', 'bg-green-100 text-green-800'],
};
const MENUNGGU = ['Menunggu konfirmasi Admin', 'bg-gray-100 text-gray-600'];

export default function FeeSaya({ spkData, user }) {
  const [pilihan, setPilihan] = useState('');
  const [slip, setSlip] = useState(false);
  const semua = barisFee(spkData, user.name);
  const daftar = daftarBulan(semua);
  const bulan = daftar.includes(pilihan) ? pilihan : '';
  const rows = bulan ? semua.filter(r => bulanFee(r) === bulan) : semua;
  const { belum, sudah, menunggu } = ringkasFee(rows);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Fee Saya</h2>
        <p className="text-sm text-gray-500">Fee dari invoice yang sudah dibayar klien</p>
      </div>
      {daftar.length > 0 && (
        <div className="flex items-end gap-3 flex-wrap">
          <Select label="Bulan klien membayar" value={bulan} onChange={e => setPilihan(e.target.value)} options={[{ value: '', label: 'Semua bulan' }, ...daftar.map(b => ({ value: b, label: namaBulan(b) }))]} />
          <Btn onClick={() => setSlip(true)} disabled={!bulan}>Lihat Slip</Btn>
          {!bulan && <p className="text-xs text-gray-500 pb-2">Pilih bulan untuk membuka slip.</p>}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[['Belum dibayarkan', formatRp(belum)], ['Sudah dibayarkan', formatRp(sudah)], ['Menunggu konfirmasi Admin', `${menunggu} invoice`]].map(([l, v]) => (
          <div key={l} className="bg-white rounded-xl border border-gray-200 p-4"><p className="text-xs text-gray-500">{l}</p><p className="text-lg font-bold text-gray-800">{v}</p></div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {rows.length === 0 ? <div className="text-center py-12 text-gray-500 text-sm">Belum ada invoice yang dibayar klien. Fee muncul di sini setelah Finance mencatat pembayarannya.</div> : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>{['Invoice', 'Klien', 'Dibayar klien', 'DPP', 'Tarif', 'Fee', 'Status', 'Tanggal fee dibayarkan'].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ spk, inv }) => {
                const [label, warna] = STATUS[statusFee(inv)] || MENUNGGU;
                const pasti = Boolean(STATUS[statusFee(inv)]);
                return (
                  <tr key={inv.id}>
                    <td data-label="Invoice" className="px-3 py-3 font-medium">{inv.nomorInvoice}</td>
                    <td data-label="Klien" className="px-3 py-3 text-xs">{spk.namaClient}</td>
                    <td data-label="Dibayar klien" className="px-3 py-3 text-xs whitespace-nowrap">{inv.payment?.tanggal || '-'}</td>
                    <td data-label="DPP" className="px-3 py-3 text-xs whitespace-nowrap">{formatRp(inv.dpp)}</td>
                    <td data-label="Tarif" className="px-3 py-3 text-xs whitespace-nowrap">{inv.feeDetail ? labelNilai(inv.feeDetail.jenis, inv.feeDetail.nilai) : '-'}</td>
                    <td data-label="Fee" className="px-3 py-3 font-medium whitespace-nowrap">{pasti ? formatRp(inv.feeAE) : '-'}</td>
                    <td data-label="Status" className="px-3 py-3"><Badge label={label} className={warna} /></td>
                    <td data-label="Tanggal fee dibayarkan" className="px-3 py-3 text-xs whitespace-nowrap">{inv.feeDibayarPada || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {slip && bulan && <SlipFee rows={rows} bulan={bulan} namaSales={user.name} onClose={() => setSlip(false)} />}
    </div>
  );
}
