import React, { useState, useMemo } from 'react';
import { Btn, AtRiskBadge } from './UI';
import ModalSPK from './ModalSPK';
import ModalDetail from './ModalDetail';
import { SPK_STATUS_COLOR } from '../constants';
import { exportSPKsToExcel, downloadTemplateSPK, getSpkAtRiskSummary, addActivityLog } from '../utils';

export default function ListSPK({ spks, onUpdateSPKs, currentUser, showToast }) {
  const [search, setSearch]           = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterAtRisk, setFilterAtRisk] = useState(false);
  const [showAdd, setShowAdd]         = useState(false);
  const [editSPK, setEditSPK]         = useState(null);
  const [detailSPK, setDetailSPK]     = useState(null);

  const canCreate  = currentUser?.role === 'Admin' || currentUser?.role === 'Sales';
  const canFinance = currentUser?.role === 'Admin' || currentUser?.role === 'Finance';
  const sessionId  = currentUser?.sessionId || '';

  function log(params) {
    addActivityLog({ ...params, userId: currentUser.id, userName: currentUser.nama, userRole: currentUser.role, sessionId });
  }

  const mySpks = useMemo(() => {
    if (currentUser?.role === 'Sales') return spks.filter(s => s.namaSales === currentUser.nama);
    return spks;
  }, [spks, currentUser]);

  const filtered = useMemo(() => {
    let list = mySpks;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.namaClient?.toLowerCase().includes(q) ||
        s.nomorSPK?.toLowerCase().includes(q) ||
        s.namaSales?.toLowerCase().includes(q) ||
        (s.talents||[]).some(t=>t.nama?.toLowerCase().includes(q))
      );
    }
    if (filterStatus) list = list.filter(s => s.status === filterStatus);
    if (filterAtRisk) {
      list = list.filter(s => {
        const sum = getSpkAtRiskSummary(s);
        return sum.overdue + sum.dueToday + sum.upcoming > 0;
      });
    }
    return list;
  }, [mySpks, search, filterStatus, filterAtRisk]);

  function handleSaveSPK(form) {
    const exists = spks.some(s => s.id === form.id);
    const updated = exists ? spks.map(s => s.id === form.id ? form : s) : [...spks, form];
    log({
      actionType: exists ? 'UPDATE' : 'CREATE', kategori: 'SPK',
      aksi: exists ? `Mengedit SPK ${form.namaClient}` : `Menambahkan SPK ${form.namaClient}`,
      oldValue: exists ? spks.find(s=>s.id===form.id)?.status || '' : '',
      newValue: form.status,
      referensiId: form.id, referensiLabel: `${form.namaClient} — ${form.nomorSPK||'Draft'}`,
    });
    onUpdateSPKs(updated);
    setShowAdd(false); setEditSPK(null);
    showToast(exists ? 'SPK berhasil diperbarui' : 'SPK berhasil ditambahkan', 'success');
  }

  function handleUpdateSPK(updatedSPK) {
    onUpdateSPKs(spks.map(s => s.id === updatedSPK.id ? updatedSPK : s));
    setDetailSPK(updatedSPK);
  }

  function handleDelete(spk) {
    if (spk.status !== 'Draft') { showToast('Hanya SPK Draft yang dapat dihapus', 'error'); return; }
    if (!window.confirm(`Hapus SPK ${spk.namaClient}?`)) return;
    log({
      actionType: 'DELETE', kategori: 'SPK',
      aksi: `Menghapus SPK ${spk.namaClient}`,
      oldValue: `${spk.namaClient} — ${spk.nomorSPK||'Draft'}`, newValue: '',
      referensiId: spk.id, referensiLabel: spk.namaClient,
    });
    onUpdateSPKs(spks.filter(s => s.id !== spk.id));
    showToast('SPK dihapus', 'success');
  }

  function handleChangeStatus(spk, newStatus) {
    const updated = spks.map(s => s.id === spk.id ? { ...s, status: newStatus } : s);
    log({
      actionType: 'UPDATE', kategori: 'SPK',
      aksi: `Mengubah status SPK ${spk.namaClient} dari ${spk.status} menjadi ${newStatus}`,
      oldValue: spk.status, newValue: newStatus,
      referensiId: spk.id, referensiLabel: `${spk.namaClient} — ${spk.nomorSPK||'Draft'}`,
    });
    onUpdateSPKs(updated);
    showToast(`Status SPK diubah ke ${newStatus}`, 'success');
  }

  const statuses = ['Draft','Menunggu SPK','Aktif','Selesai','Dibatalkan'];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <input value={search} onChange={e=>setSearch(e.target.value)}
          placeholder="Cari client, nomor SPK, sales..."
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px] focus:outline-none focus:ring-2 focus:ring-blue-300" />
        <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
          <option value="">Semua Status</option>
          {statuses.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={()=>setFilterAtRisk(v=>!v)}
          className={`text-sm px-3 py-2 rounded-lg border transition-colors ${filterAtRisk?'bg-red-50 border-red-300 text-red-700 font-semibold':'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          🚨 At-Risk Only
        </button>
        <div className="flex gap-2 ml-auto">
          <Btn variant="outline" size="sm" onClick={downloadTemplateSPK}>⬇ Template</Btn>
          <Btn variant="outline" size="sm" onClick={()=>exportSPKsToExcel(filtered)}>📊 Export</Btn>
          {canCreate && <Btn variant="primary" size="sm" onClick={()=>setShowAdd(true)}>+ Tambah SPK</Btn>}
        </div>
      </div>
      <p className="text-xs text-gray-400">{filtered.length} SPK ditemukan</p>

      {/* Cards */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">📋</p><p>Tidak ada SPK ditemukan</p>
          </div>
        )}
        {filtered.map(spk => {
          const atRisk  = getSpkAtRiskSummary(spk);
          const overdue30 = spk.status==='Draft' && spk.talents?.[0]?.onboard &&
            Math.floor((new Date()-new Date(spk.talents[0].onboard+'T00:00:00'))/86400000)>30;
          return (
            <div key={spk.id} onClick={()=>setDetailSPK(spk)}
              className={`bg-white rounded-2xl border p-4 hover:shadow-md transition-shadow cursor-pointer
                ${atRisk.overdue>0?'border-red-300':atRisk.dueToday>0?'border-orange-300':atRisk.upcoming>0?'border-yellow-300':'border-gray-100'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-gray-900">{spk.namaClient}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${SPK_STATUS_COLOR[spk.status]}`}>{spk.status}</span>
                    {overdue30 && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">⚠️ Draft &gt;30 hari</span>}
                    {atRisk.overdue>0  && <AtRiskBadge phase="Overdue" />}
                    {atRisk.dueToday>0 && <AtRiskBadge phase="Due Today" />}
                    {atRisk.upcoming>0 && <AtRiskBadge phase="Upcoming" />}
                  </div>
                  <p className="text-sm text-gray-600">{spk.nomorSPK||<em className="text-gray-400">No. SPK belum ada</em>}</p>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                    <span>👤 {spk.namaSales}</span>
                    <span>🧑‍💻 {(spk.talents||[]).map(t=>t.nama).join(', ')}</span>
                    <span>💰 {spk.nominalSPK?`Rp ${(spk.nominalSPK/1000000).toFixed(0)}jt`:'-'}</span>
                    <span>📄 {(spk.invoices||[]).length} invoice</span>
                    {(spk.billingPlan||[]).length>0 && <span>📅 {spk.billingPlan.filter(b=>b.status!=='Invoice Dibuat').length} rencana pending</span>}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0" onClick={e=>e.stopPropagation()}>
                  {(currentUser?.role==='Admin'||(currentUser?.role==='Sales'&&spk.namaSales===currentUser?.nama)) && (
                    <>
                      <Btn variant="outline" size="sm" onClick={()=>setEditSPK(spk)}>Edit</Btn>
                      {spk.status==='Draft' && currentUser?.role!=='Finance' && (
                        <Btn variant="warning" size="sm" onClick={()=>handleChangeStatus(spk,'Menunggu SPK')}>→ Menunggu</Btn>
                      )}
                    </>
                  )}
                  {canFinance && spk.status==='Menunggu SPK' && (
                    <Btn variant="success" size="sm" onClick={()=>handleChangeStatus(spk,'Aktif')}>→ Aktif</Btn>
                  )}
                  {canFinance && spk.status==='Aktif' && (
                    <Btn variant="secondary" size="sm" onClick={()=>handleChangeStatus(spk,'Selesai')}>→ Selesai</Btn>
                  )}
                  {currentUser?.role==='Admin' && spk.status==='Draft' && (
                    <Btn variant="danger" size="sm" onClick={()=>handleDelete(spk)}>Hapus</Btn>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd    && <ModalSPK onClose={()=>setShowAdd(false)} onSave={handleSaveSPK} currentUser={currentUser} />}
      {editSPK    && <ModalSPK spk={editSPK} onClose={()=>setEditSPK(null)} onSave={handleSaveSPK} currentUser={currentUser} />}
      {detailSPK  && (
        <ModalDetail
          spk={spks.find(s=>s.id===detailSPK.id)||detailSPK}
          onClose={()=>setDetailSPK(null)}
          onUpdate={handleUpdateSPK}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
