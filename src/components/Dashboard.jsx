import React, { useMemo } from 'react';
import { JOURNEY_STAGES } from '../constants';
import { formatRupiah, diffDays, getAgingBucket, getAllAtRiskEntries } from '../utils';


export default function Dashboard({ spks, user, onNavigateSPK }) {
  // ── Filter by role ──────────────────────────────────────────────────────────
  const mySpks = useMemo(() => {
    if (user.role === 'Sales') return spks.filter(s => s.namaSales === user.nama);
    return spks;
  }, [spks, user]);

  // ── Summary counts ──────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const aktif    = mySpks.filter(s => s.status === 'Aktif');
    const pending  = mySpks.filter(s => s.status === 'Draft' || s.status === 'Menunggu SPK');
    const allInv   = aktif.flatMap(s => s.invoices || []);
    const outstanding = allInv.filter(i => i.status !== 'Done Payment');
    const totalNilaiAktif  = aktif.reduce((sum, s) => sum + (s.nominalSPK || 0), 0);
    const totalInvoiceSent = allInv.length;
    const totalPiutang     = outstanding.reduce((sum, i) => sum + (i.totalInvoice || 0), 0);
    const totalFeeAE       = allInv.reduce((sum, i) => sum + (i.payment?.statusFeeAE === 'In Progress' ? (i.payment?.feeAE || 0) : 0), 0);
    return { aktif: aktif.length, pending: pending.length, totalNilaiAktif, totalInvoiceSent, totalPiutang, totalFeeAE };
  }, [mySpks]);

  // ── At-Risk Summary ─────────────────────────────────────────────────────────
  const atRiskEntries = useMemo(() => getAllAtRiskEntries(mySpks), [mySpks]);
  const atRisk = useMemo(() => ({
    overdue:  atRiskEntries.filter(e => e.risk.phase === 'Overdue').length,
    dueToday: atRiskEntries.filter(e => e.risk.phase === 'Due Today').length,
    upcoming: atRiskEntries.filter(e => e.risk.phase === 'Upcoming').length,
  }), [atRiskEntries]);

  const atRiskBorderColor = atRisk.overdue > 0 ? 'border-red-400' : atRisk.dueToday > 0 ? 'border-orange-400' : atRisk.upcoming > 0 ? 'border-yellow-400' : 'border-gray-200';

  // ── Billing Forecast ────────────────────────────────────────────────────────
  const forecast = useMemo(() => {
    const thisMonth  = [];
    const nextMonth  = [];
    const now = new Date();
    const thisY = now.getFullYear(); const thisM = now.getMonth();
    const nextM = thisM === 11 ? 0 : thisM + 1;
    const nextY = thisM === 11 ? thisY + 1 : thisY;

    mySpks.filter(s => s.status === 'Aktif').forEach(spk => {
      (spk.billingPlan || []).forEach(entry => {
        if (entry.status === 'Invoice Dibuat') return;
        if (!entry.estimasiTanggal) return;
        const d = new Date(entry.estimasiTanggal + 'T00:00:00');
        if (d.getFullYear() === thisY && d.getMonth() === thisM) thisMonth.push({ spk, entry });
        else if (d.getFullYear() === nextY && d.getMonth() === nextM) nextMonth.push({ spk, entry });
      });
    });
    thisMonth.sort((a, b) => a.entry.estimasiTanggal.localeCompare(b.entry.estimasiTanggal));
    nextMonth.sort((a, b) => a.entry.estimasiTanggal.localeCompare(b.entry.estimasiTanggal));

    const totalThisMonth = thisMonth.reduce((s, e) => s + (e.entry.estimasiNominal || 0), 0);
    const totalNextMonth = nextMonth.reduce((s, e) => s + (e.entry.estimasiNominal || 0), 0);
    return { thisMonth, nextMonth, totalThisMonth, totalNextMonth };
  }, [mySpks]);

  // ── Journey pipeline counts ─────────────────────────────────────────────────
  const journeyCounts = useMemo(() => {
    const counts = {};
    JOURNEY_STAGES.forEach(s => counts[s.id] = 0);
    mySpks.forEach(spk => {
      if (spk.status === 'Draft') counts.draft++;
      else if (spk.status === 'Menunggu SPK') counts.menunggu++;
      else if (spk.status === 'Aktif') {
        const invs = spk.invoices || [];
        const doneInvs = invs.filter(i => i.status === 'Done Payment');
        const fakturInvs = invs.filter(i => i.status === 'Faktur Terkirim');
        const terkirimInvs = invs.filter(i => i.status === 'Terkirim');
        if (doneInvs.length > 0) counts.done += doneInvs.length;
        if (fakturInvs.length > 0) counts.faktur += fakturInvs.length;
        if (terkirimInvs.length > 0) counts.invoice += terkirimInvs.length;
        counts.aktif++;
      } else if (spk.status === 'Selesai') counts.done++;
    });
    return counts;
  }, [mySpks]);

  // ── Aging breakdown ─────────────────────────────────────────────────────────
  const agingData = useMemo(() => {
    const buckets = { '0-30': 0, '31-60': 0, '61-90': 0, '>90': 0 };
    mySpks.forEach(s =>
      (s.invoices || []).filter(i => i.status !== 'Done Payment' && i.deliveryDate).forEach(i => {
        const days = diffDays(i.deliveryDate);
        buckets[getAgingBucket(days)]++;
      })
    );
    return buckets;
  }, [mySpks]);

  const agingColors = { '0-30': 'bg-green-500', '31-60': 'bg-yellow-500', '61-90': 'bg-orange-500', '>90': 'bg-red-500' };
  const maxAging = Math.max(...Object.values(agingData), 1);

  return (
    <div className="space-y-6">
      {/* ── Summary Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard icon="📋" label="SPK Aktif" value={stats.aktif} sub={formatRupiah(stats.totalNilaiAktif)} color="blue" />
        <SummaryCard icon="⚠️" label="SPK Pending" value={stats.pending} sub="Draft / Menunggu SPK" color="yellow" />
        <SummaryCard icon="📤" label="Invoice Terkirim" value={stats.totalInvoiceSent} sub={formatRupiah(stats.totalPiutang) + ' outstanding'} color="purple" />
        <SummaryCard icon="💰" label="Fee AE Pending" value={formatRupiah(stats.totalFeeAE)} sub="belum dibayar" color="green" />
      </div>

      {/* ── At-Risk Card ──────────────────────────────────────────────────── */}
      {(atRisk.overdue + atRisk.dueToday + atRisk.upcoming) > 0 && (
        <div className={`bg-white rounded-2xl border-2 ${atRiskBorderColor} shadow-sm p-5`}>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">🚨</span>
            <h3 className="font-semibold text-gray-800">Invoice At-Risk</h3>
            <span className="text-xs text-gray-400 ml-auto">Dari Billing Plan</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { phase: 'Overdue',   count: atRisk.overdue,   icon: '🔴', color: 'bg-red-50 border-red-200' },
              { phase: 'Due Today', count: atRisk.dueToday,  icon: '🟠', color: 'bg-orange-50 border-orange-200' },
              { phase: 'Upcoming',  count: atRisk.upcoming,  icon: '🟡', color: 'bg-yellow-50 border-yellow-200' },
            ].map(({ phase, count, icon, color }) => (
              <div key={phase} className={`rounded-xl border p-3 text-center ${color}`}>
                <div className="text-2xl font-bold text-gray-800">{count}</div>
                <div className="text-xs text-gray-600 mt-0.5">{icon} {phase}</div>
              </div>
            ))}
          </div>
          {atRisk.overdue > 0 && (
            <p className="text-xs text-red-600 mt-3 font-medium">⚠️ {atRisk.overdue} invoice melewati estimasi pengiriman. Segera tindak lanjuti!</p>
          )}
        </div>
      )}

      {/* ── Journey Pipeline ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Pipeline SPK</h3>
        <div className="flex items-stretch gap-0 overflow-x-auto pb-2">
          {JOURNEY_STAGES.map((stage, idx) => (
            <div key={stage.id} className="flex items-center min-w-0">
              <div className="flex flex-col items-center min-w-[90px] px-2">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg mb-1"
                  style={{ backgroundColor: stage.bg, color: stage.color }}>
                  {journeyCounts[stage.id] || 0}
                </div>
                <p className="text-xs text-gray-600 text-center leading-tight">{stage.label}</p>
              </div>
              {idx < JOURNEY_STAGES.length - 1 && (
                <div className="text-gray-300 text-lg flex-shrink-0">›</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Forecast Penagihan ────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">📅 Forecast Penagihan (Billing Plan)</h3>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Bulan Ini', items: forecast.thisMonth, total: forecast.totalThisMonth, color: 'blue' },
            { label: 'Bulan Depan', items: forecast.nextMonth, total: forecast.totalNextMonth, color: 'indigo' },
          ].map(({ label, items, total, color }) => (
            <div key={label} className={`rounded-xl border border-${color}-100 bg-${color}-50 p-4`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-700">{label}</span>
                <span className="text-sm font-bold text-gray-800">{formatRupiah(total)}</span>
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-gray-400">Tidak ada rencana tagihan</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {items.map(({ spk, entry }) => (
                    <div key={entry.id} className="bg-white rounded-lg px-3 py-2 text-xs border border-gray-100">
                      <p className="font-medium text-gray-800 truncate">{spk.namaClient}</p>
                      <p className="text-gray-500">Termin {entry.termin} · {entry.estimasiTanggal}
                        {entry.estimasiNominal ? ` · ${formatRupiah(entry.estimasiNominal)}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Aging Distribution ───────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Distribusi Aging Piutang</h3>
        <div className="space-y-2">
          {Object.entries(agingData).map(([bucket, count]) => (
            <div key={bucket} className="flex items-center gap-3 text-sm">
              <span className="w-16 text-xs text-gray-500 text-right">{bucket} hari</span>
              <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                <div className={`h-full rounded-full ${agingColors[bucket]} transition-all`}
                  style={{ width: `${(count / maxAging) * 100}%`, minWidth: count > 0 ? '2rem' : 0 }}>
                </div>
              </div>
              <span className="w-6 text-xs font-semibold text-gray-700">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, sub, color }) {
  const colors = {
    blue:   'bg-blue-50 border-blue-100',
    yellow: 'bg-yellow-50 border-yellow-100',
    purple: 'bg-purple-50 border-purple-100',
    green:  'bg-green-50 border-green-100',
  };
  return (
    <div className={`rounded-2xl border p-4 ${colors[color]}`}>
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-xl font-bold text-gray-800 mt-0.5">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
    </div>
  );
}
