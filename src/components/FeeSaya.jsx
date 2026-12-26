import React from 'react';
import { INVOICE_STATUS } from '../constants';
import { formatRp, normalisasi } from '../utils';
import { FEE_STATUS, labelNilai, statusFee } from '../feeAE';
import { Badge } from './UI';

// Kata-kata status dari sudut pandang Sales
const STATUS = {
  [FEE_STATUS.BELUM_DIBAYAR]: ['Belum dibayarkan', 'bg-yellow-100 text-yellow-800'],
  [FEE_STATUS.DIBAYAR]: ['Sudah dibayarkan', 'bg-green-100 text-green-800'],
};
const MENUNGGU = ['Menunggu konfirmasi Admin', 'bg-gray-100 text-gray-600'];

export default function FeeSaya({ spkData, user }) {
  const rows = [];
  spkData.filter(s => normalisasi(s.namaSales) === normalisasi(user.name)).forEach(spk =>
    (spk.invoices || []).filter(i => i.status === INVOICE_STATUS.DONE || i.feeAEStatus === FEE_STATUS.DIBAYAR).forEach(inv => rows.push({ spk, inv })));
  rows.sort((a, b) => (b.inv.payment?.tanggal || '').localeCompare(a.inv.payment?.tanggal || ''));

  const total = (status) => rows.filter(r => statusFee(r.inv) === status).reduce((a, r) => a + (Number(r.inv.feeAE) || 0), 0);
  const menunggu = rows.filter(r => !STATUS[statusFee(r.inv)]).length;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Fee Saya</h2>
        <p className="text-sm text-gray-500">Fee dari invoice yang sudah dibayar klien</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[['Belum dibayarkan', formatRp(total(FEE_STATUS.BELUM_DIBAYAR))], ['Sudah dibayarkan', formatRp(total(FEE_STATUS.DIBAYAR))], ['Menunggu konfirmasi Admin', `${menunggu} invoice`]].map(([l, v]) => (
          <div key={l} className="bg-white rounded-xl border border-gray-200 p-4"><p className="text-xs text-gray-500">{l}</p><p className="text-lg font-bold text-gray-800">{v}</p></div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {rows.length === 0 ? <div className="text-center py-12 text-gray-500 text-sm">Belum ada invoice yang dibayar klien. Fee muncul di sini setelah Finance mencatat pembayarannya.</div> : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>{['Invoice', 'Klien', 'Dibayar klien', 'DPP', 'Tarif', 'Fee', 'Status', 'Tanggal fee dibayarkan'].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ spk, inv }) => {
                const [label, warna] = STATUS[statusFee(inv)] || MENUNGGU;
                const pasti = Boolean(STATUS[statusFee(inv)]);
                return (
                  <tr key={inv.id}>
                    <td className="px-3 py-3 font-medium">{inv.nomorInvoice}</td>
                    <td className="px-3 py-3 text-xs">{spk.namaClient}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{inv.payment?.tanggal || '-'}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{formatRp(inv.dpp)}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{inv.feeDetail ? labelNilai(inv.feeDetail.jenis, inv.feeDetail.nilai) : '-'}</td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">{pasti ? formatRp(inv.feeAE) : '-'}</td>
                    <td className="px-3 py-3"><Badge label={label} className={warna} /></td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{inv.feeDibayarPada || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
