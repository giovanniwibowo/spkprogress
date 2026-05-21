import React, { useMemo, useState } from 'react';
import { Btn } from './UI';
import { diffDays, getAgingBucket, exportAgingToExcel, getFakturExpiryLabel } from '../utils';
import { FakturExpiryBadge } from './UI';

const BUCKETS = ['0-30', '31-60', '61-90', '>90'];
const BUCKET_COLORS = {
  '0-30':  'bg-green-100 text-green-800',
  '31-60': 'bg-yellow-100 text-yellow-800',
  '61-90': 'bg-orange-100 text-orange-800',
  '>90':   'bg-red-100 text-red-800',
};
const BUCKET_BG = {
  '0-30':  'bg-green-50 border-green-200',
  '31-60': 'bg-yellow-50 border-yellow-200',
  '61-90': 'bg-orange-50 border-orange-200',
  '>90':   'bg-red-50 border-red-200',
};

export default function AgingPiutang({ spks }) {
  const [filterBucket, setFilterBucket] = useState('');

  const rows = useMemo(() => {
    const list = [];
    spks.forEach(s => {
      (s.invoices || [])
        .filter(inv => inv.status !== 'Done Payment' && inv.deliveryDate)
        .forEach(inv => {
          const aging = diffDays(inv.deliveryDate) || 0;
          const bucket = getAgingBucket(aging);
          const expiryInfo = inv.faktur?.tanggalFaktur
            ? getFakturExpiryLabel(inv.faktur.tanggalFaktur)
            : null;
          list.push({ spk: s, inv, aging, bucket, expiryInfo });
        });
    });
    return list.sort((a, b) => b.aging - a.aging);
  }, [spks]);

  const totals = useMemo(() => {
    const t = {};
    BUCKETS.forEach(b => { t[b] = { count: 0, total: 0 }; });
    rows.forEach(r => {
      if (t[r.bucket]) {
        t[r.bucket].count++;
        t[r.bucket].total += r.inv.totalInvoice || 0;
      }
    });
    return t;
  }, [rows]);

  const filtered = filterBucket ? rows.filter(r => r.bucket === filterBucket) : rows;

  return (
    <div className="space-y-4">
      {/* Summary bucket cards */}
      <div className="grid grid-cols-4 gap-3">
        {BUCKETS.map(b => (
          <button key={b}
            onClick={() => setFilterBucket(f => f === b ? '' : b)}
            className={`rounded-2xl border p-4 text-center transition-all hover:shadow-md
              ${filterBucket === b ? 'ring-2 ring-blue-400' : ''}
              ${BUCKET_BG[b]}`}>
            <p className="text-2xl font-bold text-gray-800">{totals[b]?.count ?? 0}</p>
            <p className="text-xs text-gray-600 mt-0.5">{b} hari</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Rp {((totals[b]?.total ?? 0) / 1000000).toFixed(1)}jt
            </p>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {filtered.length} invoice outstanding
          {filterBucket ? ` (filter: ${filterBucket} hari)` : ''}
        </p>
        <div className="flex gap-2">
          {filterBucket && (
            <Btn variant="outline" size="sm" onClick={() => setFilterBucket('')}>
              Reset Filter
            </Btn>
          )}
          <Btn variant="outline" size="sm" onClick={() => exportAgingToExcel(spks)}>
            📊 Export Aging
          </Btn>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-xs">
              <th className="px-4 py-3 text-left">Client / Invoice</th>
              <th className="px-4 py-3 text-left">Sales</th>
              <th className="px-4 py-3 text-left">Delivery Date</th>
              <th className="px-4 py-3 text-left">Total Invoice</th>
              <th className="px-4 py-3 text-left">Umur Piutang</th>
              <th className="px-4 py-3 text-left">Faktur</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  Tidak ada piutang outstanding
                </td>
              </tr>
            )}
            {filtered.map(({ spk, inv, aging, bucket, expiryInfo }) => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{spk.namaClient}</p>
                  <p className="text-xs text-gray-500">
                    {inv.nomorInvoice} · Termin {inv.termin}
                  </p>
                </td>
                <td className="px-4 py-3 text-gray-600">{spk.namaSales}</td>
                <td className="px-4 py-3 text-gray-600">{inv.deliveryDate}</td>
                <td className="px-4 py-3 font-medium">
                  Rp {((inv.totalInvoice || 0) / 1000000).toFixed(2)}jt
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${BUCKET_COLORS[bucket] || ''}`}>
                    {aging} hari ({bucket})
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {inv.faktur ? (
                    <div className="space-y-1">
                      <p className="text-gray-600">{inv.faktur.nomorFaktur}</p>
                      <FakturExpiryBadge expiryInfo={expiryInfo} />
                    </div>
                  ) : (
                    <span className="text-gray-400 italic">Belum ada faktur</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
