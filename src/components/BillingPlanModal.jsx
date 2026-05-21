import React, { useState } from 'react';
import { Modal, Btn, Field, Input } from './UI';
import { genId, formatRupiah } from '../utils';

export default function BillingPlanModal({ spk, onClose, onSave }) {
  const [entries, setEntries] = useState(spk.billingPlan ? [...spk.billingPlan] : []);
  const [editIdx, setEditIdx] = useState(null);
  const [form, setForm] = useState({ termin: '', estimasiTanggal: '', estimasiNominal: '', keterangan: '' });
  const [errors, setErrors] = useState({});

  function openAdd() {
    const nextTermin = entries.length > 0 ? Math.max(...entries.map(e => e.termin)) + 1 : 1;
    setForm({ termin: String(nextTermin), estimasiTanggal: '', estimasiNominal: '', keterangan: '' });
    setEditIdx('new');
    setErrors({});
  }

  function openEdit(idx) {
    const e = entries[idx];
    setForm({
      termin: String(e.termin),
      estimasiTanggal: e.estimasiTanggal,
      estimasiNominal: e.estimasiNominal ? String(e.estimasiNominal) : '',
      keterangan: e.keterangan || '',
    });
    setEditIdx(idx);
    setErrors({});
  }

  function validate() {
    const errs = {};
    if (!form.termin || isNaN(parseInt(form.termin))) errs.termin = 'Termin wajib diisi';
    if (!form.estimasiTanggal) errs.estimasiTanggal = 'Estimasi tanggal wajib diisi';
    return errs;
  }

  function saveEntry() {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    const newEntry = {
      id: editIdx === 'new' ? genId() : entries[editIdx].id,
      termin: parseInt(form.termin),
      estimasiTanggal: form.estimasiTanggal,
      estimasiNominal: form.estimasiNominal ? parseFloat(form.estimasiNominal) : null,
      keterangan: form.keterangan,
      status: editIdx === 'new' ? 'Belum Dibuat' : entries[editIdx].status,
      invoiceId: editIdx === 'new' ? null : entries[editIdx].invoiceId,
    };

    let updated;
    if (editIdx === 'new') {
      updated = [...entries, newEntry].sort((a, b) => a.termin - b.termin);
    } else {
      updated = entries.map((e, i) => i === editIdx ? newEntry : e);
    }
    setEntries(updated);
    setEditIdx(null);
  }

  function deleteEntry(idx) {
    if (entries[idx].status === 'Invoice Dibuat') return; // cannot delete linked
    setEntries(entries.filter((_, i) => i !== idx));
  }

  function handleSave() {
    onSave(entries);
  }

  return (
    <Modal title={`Billing Plan — ${spk.namaClient} (${spk.nomorSPK || 'Draft'})`} onClose={onClose} size="xl">
      <div className="space-y-4">
        {/* Header info */}
        <div className="bg-blue-50 rounded-xl p-4 grid grid-cols-3 gap-3 text-sm">
          <div><span className="text-gray-500">Nominal SPK:</span> <span className="font-semibold">{formatRupiah(spk.nominalSPK)}</span></div>
          <div><span className="text-gray-500">Sales:</span> <span className="font-semibold">{spk.namaSales}</span></div>
          <div><span className="text-gray-500">Jenis Tagihan:</span> <span className="font-semibold">{spk.jenisPembayaran}</span></div>
        </div>

        {/* Entry form */}
        {editIdx !== null && (
          <div className="border border-blue-200 bg-blue-50 rounded-xl p-4 space-y-3">
            <h4 className="text-sm font-semibold text-blue-800">{editIdx === 'new' ? '+ Tambah Rencana Termin' : 'Edit Rencana Termin'}</h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Termin ke-" required error={errors.termin}>
                <Input type="number" value={form.termin} onChange={e => setForm(f => ({ ...f, termin: e.target.value }))} />
              </Field>
              <Field label="Estimasi Tanggal Kirim Invoice" required error={errors.estimasiTanggal}>
                <Input type="date" value={form.estimasiTanggal} onChange={e => setForm(f => ({ ...f, estimasiTanggal: e.target.value }))} />
              </Field>
              <Field label="Estimasi Nominal DPP (opsional)">
                <Input type="number" value={form.estimasiNominal} onChange={e => setForm(f => ({ ...f, estimasiNominal: e.target.value }))} placeholder="0" />
              </Field>
              <Field label="Keterangan">
                <Input value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Catatan opsional" />
              </Field>
            </div>
            <div className="flex gap-2 justify-end">
              <Btn variant="secondary" size="sm" onClick={() => setEditIdx(null)}>Batal</Btn>
              <Btn variant="primary" size="sm" onClick={saveEntry}>Simpan Entri</Btn>
            </div>
          </div>
        )}

        {/* Entries table */}
        {entries.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">Belum ada rencana penagihan. Klik "+ Tambah" untuk menambahkan.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-xs">
                  <th className="px-3 py-2 text-left">Termin</th>
                  <th className="px-3 py-2 text-left">Estimasi Kirim</th>
                  <th className="px-3 py-2 text-left">Est. Nominal DPP</th>
                  <th className="px-3 py-2 text-left">Keterangan</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => {
                  const linked = entry.status === 'Invoice Dibuat';
                  return (
                    <tr key={entry.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">Termin {entry.termin}</td>
                      <td className="px-3 py-2">{entry.estimasiTanggal || '-'}</td>
                      <td className="px-3 py-2">{entry.estimasiNominal ? formatRupiah(entry.estimasiNominal) : '-'}</td>
                      <td className="px-3 py-2 text-gray-500">{entry.keterangan || '-'}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium
                          ${entry.status === 'Invoice Dibuat' ? 'bg-green-100 text-green-800' :
                            entry.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-700'}`}>
                          {entry.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {!linked && (
                          <div className="flex gap-1 justify-center">
                            <button onClick={() => openEdit(idx)} className="text-blue-600 hover:underline text-xs">Edit</button>
                            <button onClick={() => deleteEntry(idx)} className="text-red-500 hover:underline text-xs">Hapus</button>
                          </div>
                        )}
                        {linked && <span className="text-xs text-gray-400">Terkunci</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <Btn variant="outline" size="sm" onClick={openAdd}>+ Tambah Rencana</Btn>
          <div className="flex gap-2">
            <Btn variant="secondary" onClick={onClose}>Tutup</Btn>
            <Btn variant="primary" onClick={handleSave}>Simpan Billing Plan</Btn>
          </div>
        </div>
      </div>
    </Modal>
  );
}
