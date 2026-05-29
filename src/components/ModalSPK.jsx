import React, { useState } from 'react';
import { Modal, Input, Select, Btn, Alert } from './UI';
import { SPK_STATUS, ROLES } from '../constants';
import { sanitizeString, parseNominal } from '../utils';

const EMPTY = { namaClient: '', jenisClient: 'Swasta', namaPIC: '', groupClient: '', alamatClient: '', namaSales: '', talents: [{ id: 't1', nama: '', onboard: '', offboard: '' }], nomorSPK: '', judulSPK: '', tanggalTerbit: '', tanggalDiterima: '', periodeStart: '', periodeEnd: '', nominalSPK: '', jenisTagihan: '', rekeningPembayaran: '', deskripsi: '', status: SPK_STATUS.DRAFT };

export default function ModalSPK({ spk, user, onSave, onClose }) {
  const isEdit = !!spk;
  const [form, setForm] = useState(spk ? { ...spk } : { ...EMPTY, namaSales: user.role === ROLES.SALES ? user.name : '' });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: sanitizeString(v) }));

  const setTalent = (i, k, v) => {
    const t = [...form.talents];
    t[i] = { ...t[i], [k]: sanitizeString(v) };
    setForm(f => ({ ...f, talents: t }));
  };

  const addTalent = () => setForm(f => ({ ...f, talents: [...f.talents, { id: 't' + Date.now(), nama: '', onboard: '', offboard: '' }] }));

  const removeTalent = (i) => {
    // [SEC-FIX] Cannot remove talent that already has invoices
    if (isEdit && (spk.invoices || []).length > 0) {
      alert('Tidak dapat menghapus talent karena sudah ada invoice terkait.');
      return;
    }
    const t = form.talents.filter((_, idx) => idx !== i);
    if (t.length === 0) return;
    setForm(f => ({ ...f, talents: t }));
  };

  const validate = () => {
    const e = {};
    if (!form.namaClient) e.namaClient = 'Wajib diisi';
    if (!form.jenisClient) e.jenisClient = 'Wajib diisi';
    if (!form.namaPIC) e.namaPIC = 'Wajib diisi';
    if (!form.namaSales) e.namaSales = 'Wajib diisi';
    if (!form.talents[0]?.nama) e.talent0 = 'Nama Talent 1 wajib diisi';
    if (!form.talents[0]?.onboard) e.onboard0 = 'Tanggal onboard wajib diisi';

    if (form.status === SPK_STATUS.AKTIF) {
      if (!form.alamatClient) e.alamatClient = 'Wajib untuk status Aktif';
      if (!form.nomorSPK) e.nomorSPK = 'Wajib untuk status Aktif';
      if (!form.judulSPK) e.judulSPK = 'Wajib untuk status Aktif';
      if (!form.tanggalTerbit) e.tanggalTerbit = 'Wajib untuk status Aktif';
      if (!form.tanggalDiterima) e.tanggalDiterima = 'Wajib untuk status Aktif';
      if (!form.periodeStart || !form.periodeEnd) e.periode = 'Wajib untuk status Aktif';
      if (!form.nominalSPK) e.nominalSPK = 'Wajib untuk status Aktif';
      if (!form.jenisTagihan) e.jenisTagihan = 'Wajib untuk status Aktif';
      if (!form.rekeningPembayaran) e.rekeningPembayaran = 'Wajib untuk status Aktif';
    }

    // [SEC-FIX] Nominal must be positive
    if (form.nominalSPK && parseNominal(form.nominalSPK) <= 0) e.nominalSPK = 'Nominal harus lebih dari 0';

    // [SEC-FIX] Locked fields if invoice exists
    if (isEdit && (spk.invoices || []).length > 0 && [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk.status)) {
      if (form.nomorSPK !== spk.nomorSPK) e.nomorSPK = 'Tidak dapat diubah karena sudah ada invoice';
      if (parseNominal(form.nominalSPK) !== parseNominal(spk.nominalSPK)) e.nominalSPK = 'Tidak dapat diubah karena sudah ada invoice';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({ ...form, nominalSPK: parseNominal(form.nominalSPK) }, isEdit);
  };

  // [SEC-FIX] Status options depend on role
  const statusOptions = () => {
    if (!isEdit) {
      if (user.role === ROLES.SALES) return [SPK_STATUS.DRAFT];
      if (user.role === ROLES.ADMIN) return [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF];
      return [SPK_STATUS.DRAFT];
    }
    const transitions = {
      [ROLES.ADMIN]: Object.values(SPK_STATUS),
      [ROLES.SALES]: [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU],
      [ROLES.FINANCE]: [SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF, SPK_STATUS.SELESAI],
    };
    return transitions[user.role] || [form.status];
  };

  const hasInvoices = isEdit && (spk.invoices || []).length > 0;

  return (
    <Modal title={isEdit ? 'Edit SPK' : 'Tambah SPK Baru'} onClose={onClose} size="lg">
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">

        {hasInvoices && [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk.status) && (
          <Alert type="warning">Nomor SPK, Nominal, Jenis Tagihan, dan Periode tidak dapat diubah karena sudah ada invoice terkait.</Alert>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Input label="Nama Client" value={form.namaClient} onChange={e => set('namaClient', e.target.value)} required error={errors.namaClient} />
          <Select label="Jenis Client" value={form.jenisClient} onChange={e => set('jenisClient', e.target.value)} options={['Swasta', 'BUMN']} required />
          <Input label="Nama PIC Client" value={form.namaPIC} onChange={e => set('namaPIC', e.target.value)} required error={errors.namaPIC} />
          <Input label="Group Client" value={form.groupClient} onChange={e => set('groupClient', e.target.value)} />
          <Input label="Alamat Client" value={form.alamatClient} onChange={e => set('alamatClient', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.alamatClient} className="col-span-2" />
          <Input label="Nama Sales" value={form.namaSales} onChange={e => set('namaSales', e.target.value)} required disabled={user.role === ROLES.SALES} error={errors.namaSales} />
          <Select label="Status SPK" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} options={statusOptions()} required />
        </div>

        {/* Talents */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-gray-600">Talent *</label>
            <Btn variant="ghost" size="sm" onClick={addTalent}>+ Tambah Talent</Btn>
          </div>
          {form.talents.map((t, i) => (
            <div key={t.id} className="flex gap-2 mb-2 items-end">
              <Input label={i === 0 ? 'Nama Talent 1' : `Nama Talent ${i + 1}`} value={t.nama} onChange={e => setTalent(i, 'nama', e.target.value)} required={i === 0} error={i === 0 ? errors.talent0 : ''} className="flex-1" />
              <Input label="Onboard" value={t.onboard} onChange={e => setTalent(i, 'onboard', e.target.value)} type="date" required={i === 0} error={i === 0 ? errors.onboard0 : ''} />
              <Input label="Offboard" value={t.offboard || ''} onChange={e => setTalent(i, 'offboard', e.target.value)} type="date" />
              {i > 0 && <Btn variant="danger" size="sm" onClick={() => removeTalent(i)} className="mb-0.5">✕</Btn>}
            </div>
          ))}
        </div>

        {/* SPK fields */}
        <div className="border-t pt-3">
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Data SPK Formal {form.status !== SPK_STATUS.AKTIF && <span className="text-gray-400 font-normal">(opsional untuk Draft/Menunggu)</span>}</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nomor SPK" value={form.nomorSPK} onChange={e => set('nomorSPK', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.nomorSPK} disabled={hasInvoices && [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk?.status)} />
            <Input label="Judul SPK" value={form.judulSPK} onChange={e => set('judulSPK', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.judulSPK} />
            <Input label="Tanggal Terbit SPK" value={form.tanggalTerbit} onChange={e => setForm(f => ({ ...f, tanggalTerbit: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.tanggalTerbit} />
            <Input label="Tanggal SPK Diterima" value={form.tanggalDiterima} onChange={e => setForm(f => ({ ...f, tanggalDiterima: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.tanggalDiterima} />
            <Input label="Periode Mulai" value={form.periodeStart} onChange={e => setForm(f => ({ ...f, periodeStart: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.periode} />
            <Input label="Periode Selesai" value={form.periodeEnd} onChange={e => setForm(f => ({ ...f, periodeEnd: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} />
            <Input label="Nominal SPK (IDR)" value={form.nominalSPK} onChange={e => setForm(f => ({ ...f, nominalSPK: e.target.value }))} type="number" min="1" required={form.status === SPK_STATUS.AKTIF} error={errors.nominalSPK} disabled={hasInvoices && [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk?.status)} />
            <Select label="Jenis Tagihan" value={form.jenisTagihan} onChange={e => setForm(f => ({ ...f, jenisTagihan: e.target.value }))} options={['', 'Bulanan', 'Per Fitur Bulanan', 'Termin']} required={form.status === SPK_STATUS.AKTIF} disabled={hasInvoices && [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI].includes(spk?.status)} />
            <Input label="Rekening Pembayaran" value={form.rekeningPembayaran} onChange={e => set('rekeningPembayaran', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.rekeningPembayaran} className="col-span-2" />
          </div>
        </div>

        {/* Alasan jika edit */}
        {isEdit && (
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Alasan Perubahan *</label>
            <textarea
              value={form._alasanEdit || ''}
              onChange={e => setForm(f => ({ ...f, _alasanEdit: e.target.value }))}
              placeholder="Minimal 10 karakter..."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {errors.alasan && <span className="text-xs text-red-500">{errors.alasan}</span>}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={handleSubmit}>{isEdit ? 'Simpan Perubahan' : 'Simpan SPK'}</Btn>
      </div>
    </Modal>
  );
}
