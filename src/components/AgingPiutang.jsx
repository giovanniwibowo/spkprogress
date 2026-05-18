import React, { useState, useMemo } from 'react';
import { INV_STATUS, INV_COLOR, AGE_COLOR } from '../constants';
import { fmtRp, fmtDate, diffDays, ageLabel, calcPajak, exportInvoice } from '../utils';
import { Badge, Btn, Empty } from './UI';

export default function AgingPiutang({ spkList, currentUser }) {
  const [filterBucket, setFilterBucket] = useState('');

  const rows = useMemo(() => {
    const list = currentUser.role === 'Sales'
      ? spkList.filter(s => s.namaSales === currentUser.nama)
      : spkList;
    const r = [];
    list.forEach(spk => {
      (spk.invoices || []).filter(i => i.status !== INV_STATUS.DONE).forEach(inv => {
        const age = diffDays(inv.deliveryDate) ?? 0;
        const bucket = age <= 30 ? '0-30' : age <= 60 ? '31-60' : age <= 90 ? '61-90' : '>90';
        const p = calcPajak(inv.nominalDPP);
        r.push({ spk, inv, age, bucket, p });
      });
    });
    r.sort((a, b) => b.age - a.age);
    return r;
  }, [spkList, currentUser]);

  const filtered = filterBucket ? rows.filter(r => r.bucket === filterBucket) : rows;
  const total = filtered.reduce((a, r) => a + r.p.total, 0);

  const buckets = [
    { key: '0-30',  label: '0 – 30 hari',  color: '#22C55E' },
    { key: '31-60', label: '31 – 60 hari', color: '#EAB308' },
    { key: '61-90', label: '61 – 90 hari', color: '#F97316' },
    { key: '>90',   label: '> 90 hari',    color: '#EF4444' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Aging Piutang</div>
          <div style={{ fontSize: 13, color: '#64748B' }}>Invoice yang belum lunas</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="ghost" size="sm" onClick={() => exportInvoice(spkList)}>⬇ Export Excel</Btn>
        </div>
      </div>

      {/* Bucket filter chips */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button onClick={() => setFilterBucket('')}
          style={{ padding: '4px 12px', borderRadius: 99, background: !filterBucket ? '#3B82F6' : '#1E293B', color: !filterBucket ? '#fff' : '#94A3B8', border: '1px solid #334155', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
          Semua ({rows.length})
        </button>
        {buckets.map(b => {
          const cnt = rows.filter(r => r.bucket === b.key).length;
          return (
            <button key={b.key} onClick={() => setFilterBucket(filterBucket === b.key ? '' : b.key)}
              style={{ padding: '4px 12px', borderRadius: 99, background: filterBucket === b.key ? b.color : '#1E293B', color: filterBucket === b.key ? '#fff' : b.color, border: `1px solid ${b.color}55`, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
              {b.label} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Total */}
      {filtered.length > 0 && (
        <div style={{ background: '#1E293B', borderRadius: 10, padding: '10px 14px', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: '#64748B' }}>Total Outstanding ({filtered.length} invoice)</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#F97316' }}>{fmtRp(total)}</span>
        </div>
      )}

      {/* Table */}
      {filtered.length === 0 ? <Empty icon="✅" text="Tidak ada piutang outstanding" /> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 4px', fontSize: 12 }}>
            <thead>
              <tr style={{ color: '#64748B', textTransform: 'uppercase', letterSpacing: '.05em', fontSize: 10 }}>
                {['Client', 'Invoice', 'Status', 'Nominal', 'Delivery', 'Umur', 'Faktur', 'Bucket'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 700 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ spk, inv, age, bucket, p }) => {
                const color = AGE_COLOR(age);
                return (
                  <tr key={inv.id} style={{ background: '#1E293B' }}>
                    <td style={{ padding: '8px', borderRadius: '8px 0 0 8px' }}>
                      <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{spk.namaClient}</div>
                      <div style={{ color: '#64748B' }}>{spk.namaSales}</div>
                    </td>
                    <td style={{ padding: '8px', color: '#94A3B8' }}>{inv.nomorInvoice || `Termin ${inv.terminKe}`}</td>
                    <td style={{ padding: '8px' }}><Badge label={inv.status} color={INV_COLOR[inv.status]} /></td>
                    <td style={{ padding: '8px', color: '#3B82F6', fontWeight: 600 }}>{fmtRp(p.total)}</td>
                    <td style={{ padding: '8px', color: '#94A3B8' }}>{fmtDate(inv.deliveryDate)}</td>
                    <td style={{ padding: '8px' }}>
                      <span style={{ color, fontWeight: 700 }}>{ageLabel(age)}</span>
                    </td>
                    <td style={{ padding: '8px', color: '#94A3B8' }}>{inv.faktur ? inv.faktur.nomorFaktur : '—'}</td>
                    <td style={{ padding: '8px', borderRadius: '0 8px 8px 0' }}>
                      <span style={{ background: color + '22', color, padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700, border: `1px solid ${color}44` }}>{bucket} hr</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
