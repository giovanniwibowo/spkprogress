import React from 'react';
import { getAllAtRiskEntries } from '../utils';
import { AT_RISK_COLOR } from '../constants';

export default function AtRiskPanel({ spks, onClose, onNavigateSPK }) {
  const entries = getAllAtRiskEntries(spks);

  const overdue  = entries.filter(e => e.risk.phase === 'Overdue');
  const dueToday = entries.filter(e => e.risk.phase === 'Due Today');
  const upcoming = entries.filter(e => e.risk.phase === 'Upcoming');

  function renderGroup(items, phase) {
    if (items.length === 0) return null;
    const c = AT_RISK_COLOR[phase];
    return (
      <div key={phase}>
        <div className={`text-xs font-semibold uppercase tracking-wide px-4 py-2 ${c.badge}`}>
          {c.icon} {phase} ({items.length})
        </div>
        {items.map(({ spk, entry, risk }) => (
          <div key={entry.id}
            className={`px-4 py-3 border-l-4 ${c.border} hover:bg-gray-50 cursor-pointer`}
            onClick={() => { onNavigateSPK && onNavigateSPK(spk.id); onClose(); }}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-gray-800">{spk.namaClient}</p>
                <p className="text-xs text-gray-500">{spk.nomorSPK || 'Draft SPK'} · Termin {entry.termin}</p>
              </div>
              <div className="text-right text-xs text-gray-500 whitespace-nowrap">
                <p>{entry.estimasiTanggal || '-'}</p>
                {phase === 'Overdue' && risk.daysLate > 0 && (
                  <p className="text-red-600 font-semibold">Terlambat {risk.daysLate} hari</p>
                )}
              </div>
            </div>
            {entry.keterangan && <p className="text-xs text-gray-400 mt-0.5">{entry.keterangan}</p>}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="absolute right-0 top-12 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-800 text-sm">Invoice At-Risk</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">&times;</button>
      </div>

      {entries.length === 0 ? (
        <div className="px-4 py-8 text-center text-gray-400 text-sm">
          <span className="text-3xl block mb-2">✅</span>
          Semua billing plan on schedule!
        </div>
      ) : (
        <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
          {renderGroup(overdue, 'Overdue')}
          {renderGroup(dueToday, 'Due Today')}
          {renderGroup(upcoming, 'Upcoming')}
        </div>
      )}

      <div className="px-4 py-2 border-t border-gray-100 text-xs text-gray-400 text-center">
        {entries.length} entri perlu perhatian
      </div>
    </div>
  );
}
