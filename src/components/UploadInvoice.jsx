import React, { useRef, useState } from 'react';
import { LOG_KATEGORI } from '../constants';
import { addActivityLog, formatRp } from '../utils';
import { loadFeeRules } from '../feeAE';
import { bacaFileInvoice, downloadTemplateInvoice, periksaImporInvoice, terapkanImporInvoice } from '../invoice';
import { Alert, Btn, Modal } from './UI';

export default function UploadInvoice({ spkData, user, onSave, onClose }) {
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(false);
  const fileRef = useRef();
  const valid = (hasil || []).filter(h => h.valid);

  const pilih = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setHasil(null); setMemuat(true);
    try {
      const isi = await bacaFileInvoice(file);
      if (isi.ok) setHasil(periksaImporInvoice(isi.rows, spkData));
      else setError(isi.error);
    } catch {
      setError('File tidak bisa diperiksa. Pakai Template Invoice, lalu coba lagi.');
    } finally {
      setMemuat(false);
    }
  };

  const simpan = () => {
    onSave(terapkanImporInvoice(hasil, spkData, loadFeeRules()));
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'CREATE', kategori: LOG_KATEGORI.INVOICE,
      aksi: `Upload ${valid.length} invoice dari file Excel`, newValue: valid.map(h => `${h.nomor} (${h.nomorSPK})`).join(', '), referensiLabel: 'Upload Invoice' });
    onClose();
  };

  return (
    <Modal title="Upload Invoice" onClose={onClose} size="lg">
      <div className="space-y-3">
        <p className="text-sm text-gray-600">Isi Template Invoice, lalu pilih filenya. Datanya diperiksa dulu dan belum tersimpan sampai kamu menekan Simpan.</p>
        <div className="flex gap-2 flex-wrap">
          <Btn size="sm" variant="ghost" onClick={downloadTemplateInvoice}>Unduh Template Invoice</Btn>
          <input ref={fileRef} type="file" accept=".xlsx" aria-label="File invoice" className="hidden" onChange={pilih} />
          <Btn size="sm" variant="secondary" onClick={() => fileRef.current.click()} disabled={memuat}>{memuat ? 'Memeriksa...' : 'Pilih File'}</Btn>
        </div>
        {error && <Alert type="danger">{error}</Alert>}
        {hasil && (
          <>
            <p className="text-sm font-medium text-gray-800">{valid.length} baris siap disimpan, {hasil.length - valid.length} baris bermasalah</p>
            <div className="overflow-auto max-h-[45vh] border border-gray-200 rounded-xl">
              <table className="tabel-kartu w-full text-xs">
                <thead className="bg-gray-50"><tr>{['Baris', 'SPK', 'Invoice', 'Nilai sebelum PPN', 'Hasil'].map(h => <th key={h} className="px-3 py-2 text-left font-semibold text-gray-600">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {hasil.map(h => (
                    <tr key={h.row} className={h.valid ? '' : 'bg-red-50'}>
                      <td data-label="Baris" className="px-3 py-2">{h.row}</td>
                      <td data-label="SPK" className="px-3 py-2"><div>{h.namaClient || '-'}</div><div className="text-gray-500">{h.nomorSPK}</div></td>
                      <td data-label="Invoice" className="px-3 py-2">{h.nomor || '-'}</td>
                      <td data-label="Nilai sebelum PPN" className="px-3 py-2 whitespace-nowrap">{h.nilai > 0 ? formatRp(h.nilai) : '-'}</td>
                      <td data-label="Hasil" className={`px-3 py-2 ${h.valid ? 'text-green-700' : 'text-red-700'}`}>{h.valid ? 'Siap disimpan' : h.errors.join('. ')}{h.valid && h.peringatan.length > 0 && <div className="text-orange-700">Periksa: {h.peringatan.join('. ')}</div>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {valid.length > 0 && valid.length < hasil.length && <p className="text-xs text-gray-600">Baris bermasalah dilewati. Betulkan di file, lalu upload lagi baris itu saja.</p>}
          </>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={simpan} disabled={valid.length === 0}>Simpan {valid.length > 0 ? `${valid.length} Invoice` : 'Invoice'}</Btn>
      </div>
    </Modal>
  );
}
