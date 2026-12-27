import React, { useState } from 'react';
import { ROLES } from '../constants';
import { formatRp, parseNominal, diffDays, normalisasi, getAgingBucket, getAgingColor, exportAgingToExcel } from '../utils';
import { Btn, Badge } from './UI';

export default function AgingPiutang({ spkData, user }) {
  const [bucket, setBucket] = useState('');

  const rows = [];
  const myData = user.role === ROLES.SALES ? spkData.filter(s => normalisasi(s.namaSales) === normalisasi(user.name)) : spkData;

  myData.forEach(spk => {
    (spk.invoices || []).filter(i => i.status !== 'Done Payment').forEach(inv => {
      const aging = diffDays(inv.deliveryDate);
      const b = aging !== null ? getAgingBucket(aging) : '-';
      rows.push({ spk, inv, aging, bucket: b });
    });
  });

  const filtered = bucket ? rows.filter(r => r.bucket === bucket) : rows;

  const totals = { '0-30': 0, '31-60': 0, '61-90': 0, '>90': 0 };
  rows.forEach(r => { if (totals[r.bucket] !== undefined) totals[r.bucket]++; });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Aging Piutang</h2>
          <p className="text-sm text-gray-500">{filtered.length} invoice outstanding</p>
        </div>
        <Btn variant="secondary" size="sm" disabled={rows.length === 0} onClick={() => exportAgingToExcel(myData)}>Export Excel</Btn>
      </div>

      {/* Summary buckets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[['0-30', 'bg-green-100 text-green-800'], ['31-60', 'bg-yellow-100 text-yellow-800'], ['61-90', 'bg-orange-100 text-orange-800'], ['>90', 'bg-red-100 text-red-800']].map(([b, c]) => (
          <button key={b} onClick={() => setBucket(bucket === b ? '' : b)} className={`rounded-xl p-3 text-center transition-all ${c} ${bucket === b ? 'ring-2 ring-offset-1 ring-gray-400' : 'opacity-80 hover:opacity-100'}`}>
            <p className="text-xl font-bold">{totals[b]}</p>
            <p className="text-xs font-medium">{b} hari</p>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">Tidak ada data aging</div>
        ) : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Invoice', 'Client', 'Sales', 'Total', 'Delivery', 'Umur', 'Bucket', 'Status'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(({ spk, inv, aging, bucket: b }) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td data-label="Invoice" className="px-3 py-2 font-medium text-gray-800">{inv.nomorInvoice}</td>
                  <td data-label="Client" className="px-3 py-2 text-gray-600">{spk.namaClient}</td>
                  <td data-label="Sales" className="px-3 py-2 text-gray-500 text-xs">{spk.namaSales}</td>
                  <td data-label="Total" className="px-3 py-2 font-medium">{formatRp(parseNominal(inv.total))}</td>
                  <td data-label="Delivery" className="px-3 py-2 text-gray-500 text-xs">{inv.deliveryDate || '-'}</td>
                  <td data-label="Umur" className={`px-3 py-2 font-semibold text-sm ${getAgingColor(aging)}`}>{aging !== null ? `${aging}` : '-'}</td>
                  <td data-label="Bucket" className="px-3 py-2">
                    <Badge label={b} className={b === '0-30' ? 'bg-green-100 text-green-800' : b === '31-60' ? 'bg-yellow-100 text-yellow-800' : b === '61-90' ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'} />
                  </td>
                  <td data-label="Status" className="px-3 py-2 text-xs text-gray-500">{inv.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
