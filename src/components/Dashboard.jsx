import React, { useMemo } from 'react';
import { SPK_STATUS, INV_STATUS, JOURNEY, SPK_COLOR, INV_COLOR, AGE_COLOR } from '../constants';
import { fmtRp, diffDays } from '../utils';

export default function Dashboard({ spkList, currentUser, onJourneyClick }) {
  const mySpk = currentUser.role === 'Sales'
    ? spkList.filter(s => s.namaSales === currentUser.nama)
    : spkList;

  const allInv = useMemo(() => mySpk.flatMap(s => (s.invoices || []).map(inv => ({ ...inv, spkId: s.id, namaClient: s.namaClient }))), [mySpk]);

  // Summary cards
  const totalNominal = mySpk.filter(s => s.statusSPK === SPK_STATUS.AKTIF).reduce((a, s) => a + (Number(s.nominalSPK) || 0), 0);
  const totalPiutang = allInv.filter(i => i.status !== INV_STATUS.DONE).reduce((a, i) => {
    const p = Number(i.nominalDPP) * 1.11;
    return a + p;
  }, 0);
  const draftCount = mySpk.filter(s => s.statusSPK === SPK_STATUS.DRAFT || s.statusSPK === SPK_STATUS.MENUNGGU).length;
  const doneCount = allInv.filter(i => i.status === INV_STATUS.DONE).length;

  // Journey counts
  const journeyCounts = {
    draft:    mySpk.filter(s => s.statusSPK === SPK_STATUS.DRAFT).length,
    menunggu: mySpk.filter(s => s.statusSPK === SPK_STATUS.MENUNGGU).length,
    aktif:    mySpk.filter(s => s.statusSPK === SPK_STATUS.AKTIF).length,
    invoice:  allInv.filter(i => i.status === INV_STATUS.TERKIRIM).length,
    faktur:   allInv.filter(i => i.status === INV_STATUS.FAKTUR).length,
    done:     allInv.filter(i => i.status === INV_STATUS.DONE).length,
  };

  // Aging buckets
  const aging = { a: 0, b: 0, c: 0, d: 0 };
  allInv.filter(i => i.status !== INV_STATUS.DONE).forEach(inv => {
    const age = diffDays(inv.deliveryDate) ?? 0;
    if (age <= 30) aging.a++;
    else if (age <= 60) aging.b++;
    else if (age <= 90) aging.c++;
    else aging.d++;
  });
  const agingMax = Math.max(...Object.values(aging), 1);

  const cards = [
    { label: 'Total Nilai SPK Aktif', value: fmtRp(totalNominal), color: '#3B82F6', icon: '📋' },
    { label: 'Total Piutang Outstanding', value: fmtRp(totalPiutang), color: '#F97316', icon: '💰' },
    { label: 'SPK Draft / Menunggu', value: draftCount, color: draftCount > 0 ? '#EAB308' : '#22C55E', icon: '⏳' },
    { label: 'Invoice Lunas (Done)', value: doneCount, color: '#22C55E', icon: '✅' },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Dashboard</div>
        <div style={{ fontSize: 13, color: '#64748B' }}>
          Selamat datang, <span style={{ color: '#F1F5F9', fontWeight: 600 }}>{currentUser.nama}</span>
          {currentUser.role === 'Sales' && <span style={{ color: '#64748B' }}> — menampilkan data SPK milik Anda</span>}
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        {cards.map(c => (
          <div key={c.label} style={{
            background: '#1E293B', borderRadius: 12, padding: '16px 18px',
            border: `1px solid ${c.color}33`,
          }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{c.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: c.color, marginBottom: 2 }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#64748B' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Journey Pipeline */}
      <div style={{ background: '#1E293B', borderRadius: 14, padding: 20, marginBottom: 20, border: '1px solid #334155' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Pipeline Journey</div>
        <div style={{ fontSize: 12, color: '#64748B', marginBottom: 18 }}>Klik tahap untuk melihat daftar SPK/Invoice di tahap tersebut</div>

        <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, overflowX: 'auto' }}>
          {JOURNEY.map((stage, idx) => {
            const count = journeyCounts[stage.key];
            const isLast = idx === JOURNEY.length - 1;
            return (
              <React.Fragment key={stage.key}>
                <button onClick={() => onJourneyClick && onJourneyClick(stage.key)}
                  style={{
                    flex: 1, minWidth: 100, background: count > 0 ? stage.bg : '#0F172A',
                    border: `1px solid ${count > 0 ? stage.color + '55' : '#1E293B'}`,
                    borderRadius: 10, padding: '14px 10px', cursor: 'pointer',
                    textAlign: 'center', transition: 'all .15s',
                    opacity: count === 0 ? 0.5 : 1,
                  }}>
                  <div style={{ fontSize: 26, fontWeight: 700, color: stage.color, lineHeight: 1 }}>{count}</div>
                  <div style={{ fontSize: 11, color: stage.color, fontWeight: 600, marginTop: 5, lineHeight: 1.3 }}>{stage.label}</div>
                </button>
                {!isLast && (
                  <div style={{ display: 'flex', alignItems: 'center', padding: '0 4px' }}>
                    <span style={{ color: '#334155', fontSize: 18 }}>›</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Aging bar chart */}
      <div style={{ background: '#1E293B', borderRadius: 14, padding: 20, border: '1px solid #334155' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Aging Piutang (invoice belum lunas)</div>
        {[
          { label: '0 – 30 hari', count: aging.a, color: '#22C55E' },
          { label: '31 – 60 hari', count: aging.b, color: '#EAB308' },
          { label: '61 – 90 hari', count: aging.c, color: '#F97316' },
          { label: '> 90 hari',    count: aging.d, color: '#EF4444' },
        ].map(row => (
          <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{ width: 100, fontSize: 12, color: '#94A3B8', flexShrink: 0 }}>{row.label}</div>
            <div style={{ flex: 1, background: '#0F172A', borderRadius: 99, height: 10, overflow: 'hidden' }}>
              <div style={{
                width: `${(row.count / agingMax) * 100}%`, height: '100%',
                background: row.color, borderRadius: 99, transition: 'width .5s ease',
              }} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: row.color, width: 24, textAlign: 'right' }}>{row.count}</div>
          </div>
        ))}
        {allInv.filter(i => i.status !== INV_STATUS.DONE).length === 0 && (
          <div style={{ textAlign: 'center', color: '#475569', fontSize: 13, padding: '12px 0' }}>
            🎉 Tidak ada piutang outstanding
          </div>
        )}
      </div>
    </div>
  );
}
