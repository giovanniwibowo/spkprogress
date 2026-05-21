import React, { useState, useMemo } from 'react';
import { Btn } from './UI';
import { loadActivityLog, exportActivityLogToExcel } from '../utils';
import { ACTION_TYPE_COLOR, LOG_KATEGORI } from '../constants';

const PAGE_SIZE = 30;

export default function ActivityLog({ users }) {
  const [filterUser,     setFilterUser]     = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo,   setFilterDateTo]   = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [filterAction,   setFilterAction]   = useState('');
  const [page,           setPage]           = useState(1);
  const [expandedId,     setExpandedId]     = useState(null);

  const allLogs = useMemo(() => loadActivityLog(), []);

  // unique users from logs
  const logUsers = useMemo(() => {
    const map = {};
    allLogs.forEach(l => { if (!map[l.userId]) map[l.userId] = l.userName; });
    return Object.entries(map).map(([id, name]) => ({ id, name }));
  }, [allLogs]);

  const filtered = useMemo(() => {
    return allLogs.filter(l => {
      if (filterUser && l.userId !== filterUser) return false;
      if (filterKategori && l.kategori !== filterKategori) return false;
      if (filterAction && l.actionType !== filterAction) return false;
      if (filterDateFrom) {
        const logDate = l.timestamp.slice(0,10);
        if (logDate < filterDateFrom) return false;
      }
      if (filterDateTo) {
        const logDate = l.timestamp.slice(0,10);
        if (logDate > filterDateTo) return false;
      }
      return true;
    });
  }, [allLogs, filterUser, filterKategori, filterAction, filterDateFrom, filterDateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  function resetFilters() {
    setFilterUser(''); setFilterDateFrom(''); setFilterDateTo('');
    setFilterKategori(''); setFilterAction(''); setPage(1);
  }

  function handleFilterChange(setter) {
    return (e) => { setter(e.target.value); setPage(1); };
  }

  const activeFilters = [
    filterUser     && { label: `User: ${logUsers.find(u=>u.id===filterUser)?.name||filterUser}`, clear: ()=>setFilterUser('') },
    filterKategori && { label: `Kategori: ${filterKategori}`, clear: ()=>setFilterKategori('') },
    filterAction   && { label: `Aksi: ${filterAction}`,       clear: ()=>setFilterAction('') },
    filterDateFrom && { label: `Dari: ${filterDateFrom}`,     clear: ()=>setFilterDateFrom('') },
    filterDateTo   && { label: `Sampai: ${filterDateTo}`,     clear: ()=>setFilterDateTo('') },
  ].filter(Boolean);

  function formatTimestamp(iso) {
    try {
      const d = new Date(iso);
      return {
        date: d.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}),
        time: d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
      };
    } catch { return { date: '-', time: '-' }; }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-700">Filter</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select value={filterUser} onChange={handleFilterChange(setFilterUser)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
            <option value="">Semua User</option>
            {logUsers.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <select value={filterKategori} onChange={handleFilterChange(setFilterKategori)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
            <option value="">Semua Kategori</option>
            {LOG_KATEGORI.map(k=><option key={k} value={k}>{k}</option>)}
          </select>
          <select value={filterAction} onChange={handleFilterChange(setFilterAction)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
            <option value="">Semua Action</option>
            {['CREATE','UPDATE','DELETE'].map(a=><option key={a} value={a}>{a}</option>)}
          </select>
          <input type="date" value={filterDateFrom} onChange={handleFilterChange(setFilterDateFrom)}
            placeholder="Dari tanggal"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
          <input type="date" value={filterDateTo} onChange={handleFilterChange(setFilterDateTo)}
            placeholder="Sampai tanggal"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
        </div>

        {/* Active filter chips */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center">
            {activeFilters.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                {f.label}
                <button onClick={f.clear} className="hover:text-red-600 font-bold">×</button>
              </span>
            ))}
            <button onClick={resetFilters} className="text-xs text-gray-400 hover:text-red-500">Reset semua</button>
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Menampilkan <strong>{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, filtered.length)}</strong> dari <strong>{filtered.length}</strong> aktivitas
        </p>
        <Btn variant="outline" size="sm" onClick={() => exportActivityLogToExcel(filtered)}>📊 Export Excel</Btn>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {paginated.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">📋</p>
            <p>Tidak ada aktivitas ditemukan</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs">
                <th className="px-4 py-3 text-left">User</th>
                <th className="px-4 py-3 text-left">Aksi</th>
                <th className="px-4 py-3 text-left">Tanggal</th>
                <th className="px-4 py-3 text-left">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.map(log => {
                const { date, time } = formatTimestamp(log.timestamp);
                const isExpanded = expandedId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-gray-50 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : log.id)}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{log.userName}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-xs text-gray-400">{log.userRole}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ACTION_TYPE_COLOR[log.actionType]||'bg-gray-100 text-gray-700'}`}>{log.actionType}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-gray-800">{log.aksi}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{log.kategori} · {log.referensiLabel}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{date}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap font-mono text-xs">{time}</td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-blue-50">
                        <td colSpan={4} className="px-4 py-3">
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <p className="text-gray-500 font-medium mb-1">Old Value</p>
                              <p className="bg-white rounded px-2 py-1 text-gray-700 border border-gray-200">{log.oldValue||'—'}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium mb-1">New Value</p>
                              <p className="bg-white rounded px-2 py-1 text-gray-700 border border-gray-200">{log.newValue||'—'}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium mb-1">Referensi ID</p>
                              <p className="text-gray-600 font-mono">{log.referensiId||'—'}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium mb-1">Session ID</p>
                              <p className="text-gray-600 font-mono">{log.sessionId||'—'}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Btn variant="outline" size="sm" onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}>← Sebelumnya</Btn>
          <span className="text-sm text-gray-600">Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong></span>
          <Btn variant="outline" size="sm" onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}>Berikutnya →</Btn>
        </div>
      )}
    </div>
  );
}
