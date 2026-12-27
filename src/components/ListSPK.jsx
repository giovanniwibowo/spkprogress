import React, { useState, useRef } from 'react';
import { SPK_STATUS, SPK_STATUS_COLOR, ROLES, SKEMA } from '../constants';
import { formatRp, parseNominal, addActivityLog, exportInvoiceToExcel, exportSPKToExcel, downloadTemplateSPK, parseImportFile, newId, normalisasi, sanitizeString, addChecksum } from '../utils';
import { selaraskanTermin } from '../termin';
import { Btn, Badge } from './UI';
import ModalSPK from './ModalSPK';
import ModalDetail from './ModalDetail';
import UploadInvoice from './UploadInvoice';
import { adaContoh, hapusDataContoh, muatDataContoh } from '../dataContoh';

export default function ListSPK({ spkData, user, onSave, onMuatUlang }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showModalSPK, setShowModalSPK] = useState(false);
  const [editSPK, setEditSPK] = useState(null);
  const [detailSPK, setDetailSPK] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [uploadInvoice, setUploadInvoice] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef();

  // [SEC-FIX] Sales only sees own SPK
  const visible = spkData.filter(s => {
    if (user.role === ROLES.SALES && normalisasi(s.namaSales) !== normalisasi(user.name)) return false;
    if (filterStatus && s.status !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return (s.namaClient || '').toLowerCase().includes(q) ||
             (s.nomorSPK || '').toLowerCase().includes(q) ||
             (s.namaSales || '').toLowerCase().includes(q);
    }
    return true;
  });

  const handleSaveSPK = (hasil, isEdit, alasan) => {
    const current = [...spkData];
    const lama = isEdit ? spkData.find(s => s.id === hasil.id) : null;
    const spkObj = selaraskanTermin(hasil, lama);
    const nilaiTermin = (o) => (o?.termins || []).map(t => `${t.ke}: ${t.dpp}`).join(', ');
    if (isEdit) {
      const idx = current.findIndex(s => s.id === spkObj.id);
      const old = current[idx];
      // Catat hanya field yang berubah, dengan nilai lama dan baru
      const beda = Object.keys(spkObj).filter(k => !k.startsWith('_') && !['invoices', 'termins', 'perluCekTermin'].includes(k) && JSON.stringify(old[k] ?? '') !== JSON.stringify(spkObj[k] ?? ''));
      const ambil = (o) => Object.fromEntries(beda.map(k => [k, o[k] ?? '']));
      current[idx] = addChecksum(spkObj);
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'UPDATE', kategori: 'SPK', aksi: `Mengubah SPK ${spkObj.namaClient}. Alasan: ${alasan}`, oldValue: ambil(old), newValue: ambil(spkObj), referensiId: spkObj.id, referensiLabel: `${spkObj.namaClient} — ${spkObj.nomorSPK || 'Pre-SPK'}` });
      if (nilaiTermin(lama) !== nilaiTermin(spkObj)) addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'UPDATE', kategori: 'Termin', aksi: 'Jadwal termin disesuaikan dengan perubahan SPK', oldValue: nilaiTermin(lama), newValue: nilaiTermin(spkObj), referensiId: spkObj.id, referensiLabel: `${spkObj.namaClient} — ${spkObj.nomorSPK || 'Pre-SPK'}` });
    } else {
      const newSPK = addChecksum({ ...spkObj, id: newId('spk'), invoices: [], billingPlan: [], createdAt: new Date().toISOString() });
      current.push(newSPK);
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'CREATE', kategori: 'SPK', aksi: `Membuat SPK baru ${spkObj.namaClient}`, oldValue: '', newValue: spkObj.status, referensiId: newSPK.id, referensiLabel: `${spkObj.namaClient} — ${spkObj.nomorSPK || 'Pre-SPK'}` });
    }
    onSave(current);
    setShowModalSPK(false);
    setEditSPK(null);
  };

  const handleDelete = (id) => {
    const spk = spkData.find(s => s.id === id);
    if (!spk || spk.status !== SPK_STATUS.DRAFT || (spk.invoices || []).length > 0) return;
    if (!window.confirm('Hapus SPK Draft ini? Tindakan ini tidak dapat dibatalkan.')) return;
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'DELETE', kategori: 'SPK', aksi: `Menghapus SPK Draft ${spk.namaClient}`, oldValue: spk.namaClient, newValue: '', referensiId: spk.id, referensiLabel: spk.namaClient });
    onSave(spkData.filter(s => s.id !== id));
  };

  const handleDetailSave = (updated) => {
    const current = spkData.map(s => s.id === updated.id ? addChecksum(updated) : s);
    onSave(current);
    setDetailSPK(updated);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !canUpload) return;
    e.target.value = '';
    setImporting(true);
    const result = await parseImportFile(file, user, spkData);
    setImporting(false);
    if (!result.ok) { alert(result.error); return; }
    if (result.results.length === 0) { alert('File tidak berisi data. Isi minimal satu baris di bawah judul kolom.'); return; }
    setImportResult(result.results);
  };

  const confirmImport = () => {
    const validRows = importResult.filter(r => r.valid);
    const newSPKs = validRows.map(r => {
      const talents = [];
      if (r.data['Nama Talent 1']) talents.push({ id: newId('t'), nama: sanitizeString(r.data['Nama Talent 1']), onboard: r.data['Tanggal Onboard Talent 1'] || '' });
      if (r.data['Nama Talent 2']) talents.push({ id: newId('t'), nama: sanitizeString(r.data['Nama Talent 2']), onboard: r.data['Tanggal Onboard Talent 2'] || '' });
      return addChecksum({ id: newId('spk'), namaClient: sanitizeString(r.data['Nama Client'] || ''), jenisClient: r.data['Jenis Client'] || '', namaPIC: sanitizeString(r.data['Nama PIC'] || ''), namaSales: sanitizeString(r.data['Nama Sales'] || ''), talents, nomorSPK: sanitizeString(r.data['Nomor SPK'] || ''), nominalSPK: Math.round(parseNominal(r.data['Nominal SPK'])) || '', jenisTagihan: r.data['Jenis Tagihan'] || '', skemaTagihan: r.data['Skema Tagihan'] || SKEMA.PENUH, persenMfee: r.data['Skema Tagihan'] === SKEMA.GAJI ? r.data['Management Fee (%)'] : '', status: r.data['Status SPK'] || SPK_STATUS.DRAFT, invoices: [], billingPlan: [], createdAt: new Date().toISOString() });
    });
    const merged = [...spkData, ...newSPKs];
    onSave(merged);
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'CREATE', kategori: 'SPK', aksi: `Import ${newSPKs.length} SPK dari file Excel`, oldValue: '', newValue: `${newSPKs.length} records`, referensiId: '', referensiLabel: 'Import Excel' });
    setImportResult(null);
    alert(`Import berhasil: ${newSPKs.length} SPK ditambahkan.`);
  };

  const punyaContoh = adaContoh(spkData);
  const ubahContoh = () => {
    if (punyaContoh) {
      const asli = spkData.filter(s => s.contoh === true).length;
      const diubah = spkData.filter(s => s.contoh && s.contoh !== true);
      if (!window.confirm(`Hapus ${asli} SPK contoh beserta invoice, tarif fee, dan batas faktur contoh yang belum kamu ubah? Data buatanmu sendiri tetap ada.`)) return;
      const termasukDiubah = diubah.length > 0 && window.confirm(`${diubah.length} SPK contoh sudah pernah kamu ubah: ${diubah.map(s => s.nomorSPK || s.namaClient).join(', ')}.\n\nOK: hapus juga. Batal: simpan sebagai data milikmu.`);
      hapusDataContoh(spkData, { termasukDiubah });
    } else {
      if (spkData.length > 0 && !window.confirm('Tambahkan data contoh ke data yang sudah ada? Angka di Dashboard akan tercampur, dan tarif fee contoh untuk Andi Wijaya dan Rina Kusuma juga berlaku untuk SPK milikmu dengan nama sales itu.')) return;
      try { muatDataContoh(spkData); } catch { window.alert('Data contoh gagal dimuat karena penyimpanan browser penuh.'); return; }
    }
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: punyaContoh ? 'DELETE' : 'CREATE', kategori: 'SPK', aksi: punyaContoh ? 'Menghapus data contoh' : 'Memuat data contoh', referensiLabel: 'Data contoh' });
    onMuatUlang();
  };

  // [SEC-FIX] Role-based button visibility (not just disabled — completely hidden)
  const canCreateSPK = [ROLES.ADMIN, ROLES.SALES].includes(user.role);
  const canDeleteDraft = user.role === ROLES.ADMIN;
  const canUploadInvoice = [ROLES.ADMIN, ROLES.FINANCE].includes(user.role);
  const canUpload = canCreateSPK; // Finance tidak membuat SPK, termasuk lewat upload

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Daftar SPK</h2>
          <p className="text-sm text-gray-500">{visible.length} SPK ditampilkan</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canUpload && <Btn variant="ghost" size="sm" onClick={downloadTemplateSPK}>⬇ Template SPK</Btn>}
          {canUpload && (
            <>
              <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={handleImport} />
              <Btn variant="secondary" size="sm" onClick={() => fileRef.current.click()} disabled={importing}>
                {importing ? 'Memvalidasi...' : '⬆ Upload SPK'}
              </Btn>
            </>
          )}
          <Btn variant="secondary" size="sm" onClick={() => exportSPKToExcel(visible)}>Export SPK</Btn>
          <Btn variant="secondary" size="sm" onClick={() => exportInvoiceToExcel(visible)} disabled={!visible.some(s => (s.invoices || []).length > 0)}>Export Invoice</Btn>
          {canUploadInvoice && <Btn variant="secondary" size="sm" onClick={() => setUploadInvoice(true)}>Upload Invoice</Btn>}
          {canCreateSPK && <Btn size="sm" onClick={() => setShowModalSPK(true)}>+ Tambah SPK</Btn>}
        </div>
      </div>

      {(punyaContoh || user.role === ROLES.ADMIN) && (
        <div className="flex items-center justify-between gap-3 flex-wrap bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 text-sm text-blue-900">
          <span>{punyaContoh ? 'Berisi data contoh. Nama klien, talent, dan nomornya fiktif.' : 'Tidak ada data contoh.'}</span>
          {user.role === ROLES.ADMIN && <Btn size="sm" variant="secondary" onClick={ubahContoh}>{punyaContoh ? 'Hapus Data Contoh' : 'Muat Data Contoh'}</Btn>}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Cari client, nomor SPK, sales..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-64"
        />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">Semua Status</option>
          {Object.values(SPK_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Import preview */}
      {importResult && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <h4 className="font-semibold text-gray-800 text-sm">Preview Import ({importResult.filter(r => r.valid).length} valid, {importResult.filter(r => !r.valid).length} error)</h4>
          <div className="overflow-x-auto max-h-60 overflow-y-auto">
            <table className="tabel-kartu w-full text-xs">
              <thead><tr className="bg-gray-50"><th className="px-2 py-1 text-left">Baris</th><th className="px-2 py-1 text-left">Client</th><th className="px-2 py-1 text-left">Status</th><th className="px-2 py-1 text-left">Error</th></tr></thead>
              <tbody>
                {importResult.map(r => (
                  <tr key={r.row} className={r.valid ? 'bg-green-50' : 'bg-red-50'}>
                    <td data-label="Baris" className="px-2 py-1">{r.row}</td>
                    <td data-label="Client" className="px-2 py-1">{r.data['Nama Client']}</td>
                    <td data-label="Status" className="px-2 py-1">{r.valid ? '✓ Valid' : '✗ Error'}</td>
                    <td data-label="Error" className="px-2 py-1 text-red-600">{r.errors.join('; ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <Btn size="sm" onClick={confirmImport} disabled={!importResult.some(r => r.valid)}>Konfirmasi Import ({importResult.filter(r => r.valid).length} baris)</Btn>
            <Btn variant="secondary" size="sm" onClick={() => setImportResult(null)}>Batal</Btn>
          </div>
        </div>
      )}

      {/* SPK Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">Tidak ada SPK ditemukan</div>
        ) : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Nomor SPK / Client', 'Status', 'Sales', 'Nominal SPK', 'Invoice', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map(spk => {
                const invCount = (spk.invoices || []).length;
                const outstanding = (spk.invoices || []).filter(i => i.status !== 'Done Payment').length;
                return (
                  <tr key={spk.id} className={`hover:bg-gray-50 ${spk._tampered ? 'bg-red-50' : ''}`}>
                    <td data-label="Nomor SPK / Client" className="px-4 py-3">
                      <div className="font-medium text-gray-800">{spk.namaClient}</div>
                      <div className="text-xs text-gray-400">{spk.nomorSPK || <span className="italic">Pre-SPK</span>}</div>
                      {spk._tampered && <span className="text-xs text-red-600 font-semibold">⚠ Data mungkin dimanipulasi</span>}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge label={spk.status} className={SPK_STATUS_COLOR[spk.status]} />
                    </td>
                    <td data-label="Sales" className="px-4 py-3 text-gray-600 text-xs">{spk.namaSales}</td>
                    <td data-label="Nominal SPK" className="px-4 py-3 text-gray-700 text-sm">{spk.nominalSPK ? formatRp(parseNominal(spk.nominalSPK)) : <span className="text-gray-400 italic">-</span>}</td>
                    <td data-label="Invoice" className="px-4 py-3 text-xs text-gray-500">
                      {invCount > 0 ? `${invCount} invoice (${outstanding} outstanding)` : <span className="italic">-</span>}
                    </td>
                    <td data-label="Aksi" className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Btn variant="ghost" size="sm" onClick={() => setDetailSPK(spk)}>Detail</Btn>
                        {/* [SEC-FIX] Edit only shown if allowed */}
                        {(user.role === ROLES.ADMIN || (user.role === ROLES.FINANCE && [SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF].includes(spk.status)) || (user.role === ROLES.SALES && normalisasi(spk.namaSales) === normalisasi(user.name) && [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF].includes(spk.status))) && (
                          <Btn variant="secondary" size="sm" onClick={() => { setEditSPK(spk); setShowModalSPK(true); }}>Edit</Btn>
                        )}
                        {/* [SEC-FIX] Delete only shown to Admin, only for Draft */}
                        {canDeleteDraft && spk.status === SPK_STATUS.DRAFT && (
                          <Btn variant="danger" size="sm" onClick={() => handleDelete(spk.id)}>Hapus</Btn>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showModalSPK && (
        <ModalSPK
          spk={editSPK}
          spkData={spkData}
          user={user}
          onSave={handleSaveSPK}
          onClose={() => { setShowModalSPK(false); setEditSPK(null); }}
        />
      )}

      {uploadInvoice && <UploadInvoice spkData={spkData} user={user} onSave={onSave} onClose={() => setUploadInvoice(false)} />}

      {detailSPK && (
        <ModalDetail
          spk={detailSPK}
          spkData={spkData}
          user={user}
          onSave={handleDetailSave}
          onClose={() => setDetailSPK(null)}
        />
      )}
    </div>
  );
}
