import React, { useState, useMemo } from 'react';
import { loadActivityLog, exportActivityLogToExcel, tanggalLokal } from '../utils';
import { ACTION_TYPE_COLOR, LOG_KATEGORI } from '../constants';
import { Btn, Badge } from './UI';

const PAGE_SIZE = 30;

export default function ActivityLog({ user }) {
  const [filterUser, setFilterUser] = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [filterActionType, setFilterActionType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);

  const logs = loadActivityLog().slice().reverse(); // newest first

  // Unique users from log
  const userNames = [...new Set(logs.map(l => l.userName))].sort();

  const filtered = useMemo(() => {
    return logs.filter(l => {
      if (filterUser && l.userName !== filterUser) return false;
      if (filterKategori && l.kategori !== filterKategori) return false;
      if (filterActionType && l.actionType !== filterActionType) return false;
      if (dateFrom && tanggalLokal(new Date(l.timestamp)) < dateFrom) return false;
      if (dateTo && tanggalLokal(new Date(l.timestamp)) > dateTo) return false;
      return true;
    });
  }, [logs, filterUser, filterKategori, filterActionType, dateFrom, dateTo]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setFilterUser(''); setFilterKategori(''); setFilterActionType('');
    setDateFrom(''); setDateTo(''); setPage(1);
  };

  const hasFilter = filterUser || filterKategori || filterActionType || dateFrom || dateTo;

  const fmtTs = (ts) => {
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' +
             d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch { return ts; }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Activity Log</h2>
          <p className="text-sm text-gray-500">
            Menampilkan {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari {filtered.length} aktivitas
          </p>
        </div>
        <Btn variant="secondary" size="sm" onClick={() => exportActivityLogToExcel(filtered)}>Export Excel</Btn>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <select value={filterUser} onChange={e => { setFilterUser(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">Semua User</option>
            {userNames.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <select value={filterKategori} onChange={e => { setFilterKategori(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">Semua Kategori</option>
            {Object.values(LOG_KATEGORI).map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={filterActionType} onChange={e => { setFilterActionType(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">Semua Action</option>
            {['CREATE', 'UPDATE', 'DELETE'].map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          {hasFilter && <Btn variant="ghost" size="sm" onClick={resetFilters}>✕ Reset Filter</Btn>}
        </div>
        {/* Active filter chips */}
        {hasFilter && (
          <div className="flex gap-2 flex-wrap mt-2">
            {filterUser && <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">User: {filterUser}</span>}
            {filterKategori && <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">Kategori: {filterKategori}</span>}
            {filterActionType && <span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_TYPE_COLOR[filterActionType]}`}>{filterActionType}</span>}
            {dateFrom && <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">Dari: {dateFrom}</span>}
            {dateTo && <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">Sampai: {dateTo}</span>}
          </div>
        )}
      </div>

      {/* Log table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {pageItems.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">Tidak ada aktivitas ditemukan</div>
        ) : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Waktu', 'User', 'Action', 'Kategori', 'Aksi', 'Referensi'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pageItems.map(l => (
                <React.Fragment key={l.id}>
                  <tr
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => setExpanded(expanded === l.id ? null : l.id)}
                  >
                    <td data-label="Waktu" className="px-3 py-2 text-xs text-gray-500 whitespace-nowrap">{fmtTs(l.timestamp)}</td>
                    <td data-label="User" className="px-3 py-2">
                      <span className="font-medium text-gray-800 text-xs">{l.userName}</span>
                      <span className="ml-1 text-gray-400 text-xs">({l.userRole})</span>
                    </td>
                    <td data-label="Action" className="px-3 py-2">
                      <Badge label={l.actionType} className={ACTION_TYPE_COLOR[l.actionType]} />
                    </td>
                    <td data-label="Kategori" className="px-3 py-2 text-xs text-gray-500">{l.kategori}</td>
                    <td data-label="Aktivitas" className="px-3 py-2 text-xs text-gray-700">{l.aksi}</td>
                    <td data-label="Referensi" className="px-3 py-2 text-xs text-gray-400">{l.referensiLabel}</td>
                  </tr>
                  {expanded === l.id && (
                    <tr className="bg-blue-50">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="text-xs space-y-1">
                          <div><span className="font-semibold text-gray-500 w-24 inline-block">Old Value:</span><span className="text-gray-700 font-mono">{l.oldValue || '—'}</span></div>
                          <div><span className="font-semibold text-gray-500 w-24 inline-block">New Value:</span><span className="text-gray-700 font-mono">{l.newValue || '—'}</span></div>
                          <div><span className="font-semibold text-gray-500 w-24 inline-block">Session ID:</span><span className="text-gray-400 font-mono">{l.sessionId}</span></div>
                          <div><span className="font-semibold text-gray-500 w-24 inline-block">Record ID:</span><span className="text-gray-400 font-mono">{l.referensiId}</span></div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Btn variant="secondary" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage === 1}>← Sebelumnya</Btn>
          <span className="text-sm text-gray-500">Halaman {safePage} dari {totalPages}</span>
          <Btn variant="secondary" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage === totalPages}>Berikutnya →</Btn>
        </div>
      )}
    </div>
  );
}
