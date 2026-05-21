import React, { useState } from 'react';
import { Modal, Btn, Field, Input, Select, Textarea } from './UI';
import { calcTax, genId, formatRupiah } from '../utils';
import { JENIS_CLIENT, JENIS_TAGIHAN } from '../constants';

const EMPTY_TALENT = { nama: '', onboard: '', offboard: '' };

const STATUS_OPTS = ['Draft', 'Menunggu SPK', 'Aktif'];

const REQUIRED_FOR_AKTIF = ['namaClient', 'jenisClient', 'namaPIC', 'namaSales', 'alamatClient',
  'nomorSPK', 'judulSPK', 'tanggalTerbit', 'tanggalDiterima',
  'periodeStart', 'periodeEnd', 'nominalSPK', 'jenisPembayaran', 'rekening'];

export default function ModalSPK({ spk, onClose, onSave, currentUser }) {
  const isEdit = !!spk;
  const hasInvoice = isEdit && (spk.invoices || []).length > 0;

  const [form, setForm] = useState(isEdit ? { ...spk } : {
    id: genId(),
    nomorSPK: '', judulSPK: '', namaClient: '', jenisClient: '', namaPIC: '',
    groupClient: '', alamatClient: '', tanggalTerbit: '', tanggalDiterima: '',
    periodeStart: '', periodeEnd: '',
    talents: [{ ...EMPTY_TALENT }],
    jenisPembayaran: '', rekening: '', namaSales: currentUser?.role === 'Sales' ? currentUser.nama : '',
    nominalSPK: '', status: 'Draft', deskripsiRencana: '',
    invoices: [], billingPlan: [], auditTrail: [],
  });

  const [errors, setErrors] = useState({});

  function set(key, val) { setForm(f => ({ ...f, [key]: val })); }

  function setTalent(idx, key, val) {
    const t = [...form.talents];
    t[idx] = { ...t[idx], [key]: val };
    setForm(f => ({ ...f, talents: t }));
  }
  function addTalent() { setForm(f => ({ ...f, talents: [...f.talents, { ...EMPTY_TALENT }] })); }
  function removeTalent(idx) {
    if (form.talents.length === 1) return;
    setForm(f => ({ ...f, talents: f.talents.filter((_, i) => i !== idx) }));
  }

  function isLocked(field) {
    if (!isEdit || !hasInvoice) return false;
    return ['nomorSPK', 'nominalSPK', 'jenisPembayaran', 'periodeStart', 'periodeEnd'].includes(field);
  }

  function validate() {
    const errs = {};
    // Always required
    ['namaClient', 'jenisClient', 'namaPIC', 'namaSales'].forEach(k => {
      if (!form[k]) errs[k] = 'Wajib diisi';
    });
    if (!form.talents[0]?.nama) errs['talent0nama'] = 'Minimal 1 talent wajib diisi';
    if (!form.talents[0]?.onboard) errs['talent0onboard'] = 'Tanggal onboard wajib diisi';
    // Aktif requires more
    if (form.status === 'Aktif') {
      REQUIRED_FOR_AKTIF.forEach(k => {
        if (!form[k]) errs[k] = 'Wajib diisi untuk status Aktif';
      });
    }
    return errs;
  }

  function handleSave() {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onSave({ ...form, nominalSPK: parseFloat(form.nominalSPK) || 0 });
  }

  const calcInfo = form.nominalSPK && form.jenisClient
    ? calcTax(parseFloat(form.nominalSPK) || 0, form.jenisClient) : null;

  return (
    <Modal title={isEdit ? 'Edit SPK' : 'Tambah SPK Baru'} onClose={onClose} size="xl">
      <div className="space-y-6">

        {/* Status */}
        <div className="bg-gray-50 rounded-xl p-4">
          <Field label="Status SPK" required>
            <Select value={form.status} onChange={e => set('status', e.target.value)}
              options={STATUS_OPTS}
              disabled={isEdit && (spk.status === 'Selesai' || spk.status === 'Dibatalkan')} />
          </Field>
          {form.status === 'Draft' && (
            <p className="text-xs text-yellow-700 mt-2 bg-yellow-50 rounded px-2 py-1">
              ℹ️ Status Draft: Invoice dan Billing Plan tidak dapat dibuat sampai SPK berstatus Aktif.
            </p>
          )}
          {form.status === 'Aktif' && (
            <p className="text-xs text-blue-700 mt-2 bg-blue-50 rounded px-2 py-1">
              ✅ Status Aktif: Semua field wajib harus terisi.
            </p>
          )}
        </div>

        {/* Client Info */}
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Informasi Client</h4>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nama Client" required error={errors.namaClient}>
              <Input value={form.namaClient} onChange={e => set('namaClient', e.target.value)} />
            </Field>
            <Field label="Jenis Client" required error={errors.jenisClient}>
              <Select value={form.jenisClient} onChange={e => set('jenisClient', e.target.value)}
                options={JENIS_CLIENT} placeholder="Pilih jenis client" />
            </Field>
            <Field label="Nama PIC Client" required error={errors.namaPIC}>
              <Input value={form.namaPIC} onChange={e => set('namaPIC', e.target.value)} />
            </Field>
            <Field label="Group Client">
              <Input value={form.groupClient} onChange={e => set('groupClient', e.target.value)} />
            </Field>
            <Field label={`Alamat Client${form.status === 'Aktif' ? ' *' : ''}`} error={errors.alamatClient}>
              <Input value={form.alamatClient} onChange={e => set('alamatClient', e.target.value)} />
            </Field>
            <Field label="Nama Sales" required error={errors.namaSales}>
              <Input value={form.namaSales} onChange={e => set('namaSales', e.target.value)}
                disabled={currentUser?.role === 'Sales'} />
            </Field>
          </div>
        </div>

        {/* Talent */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-gray-700">Talent</h4>
            <Btn variant="outline" size="sm" onClick={addTalent}>+ Tambah Talent</Btn>
          </div>
          {form.talents.map((t, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-3 mb-2 bg-gray-50 rounded-xl p-3">
              <Field label={`Nama Talent ${idx + 1}`} required={idx === 0} error={errors[`talent${idx}nama`]}>
                <Input value={t.nama} onChange={e => setTalent(idx, 'nama', e.target.value)} />
              </Field>
              <Field label="Tanggal Onboard" required={idx === 0} error={errors[`talent${idx}onboard`]}>
                <Input type="date" value={t.onboard} onChange={e => setTalent(idx, 'onboard', e.target.value)} />
              </Field>
              <Field label="Tanggal Offboard">
                <div className="flex gap-2 items-center">
                  <Input type="date" value={t.offboard} onChange={e => setTalent(idx, 'offboard', e.target.value)} />
                  {form.talents.length > 1 && (
                    <button onClick={() => removeTalent(idx)} className="text-red-500 text-xs hover:underline whitespace-nowrap">Hapus</button>
                  )}
                </div>
              </Field>
            </div>
          ))}
        </div>

        {/* SPK Formal (required when Aktif) */}
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">
            Detail SPK Formal {form.status !== 'Aktif' && <span className="text-gray-400 font-normal text-xs">(opsional untuk Draft/Menunggu)</span>}
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <Field label={form.status === 'Aktif' ? 'Nomor SPK *' : 'Nomor SPK'} error={errors.nomorSPK}>
              <Input value={form.nomorSPK} onChange={e => set('nomorSPK', e.target.value)}
                disabled={isLocked('nomorSPK')}
                title={isLocked('nomorSPK') ? 'Tidak dapat diubah karena sudah ada invoice' : ''} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Judul SPK *' : 'Judul SPK'} error={errors.judulSPK}>
              <Input value={form.judulSPK} onChange={e => set('judulSPK', e.target.value)} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Tanggal Terbit SPK *' : 'Tanggal Terbit SPK'} error={errors.tanggalTerbit}>
              <Input type="date" value={form.tanggalTerbit} onChange={e => set('tanggalTerbit', e.target.value)} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Tanggal SPK Diterima *' : 'Tanggal SPK Diterima'} error={errors.tanggalDiterima}>
              <Input type="date" value={form.tanggalDiterima} onChange={e => set('tanggalDiterima', e.target.value)} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Periode SPK Mulai *' : 'Periode Mulai'} error={errors.periodeStart}>
              <Input type="date" value={form.periodeStart} onChange={e => set('periodeStart', e.target.value)}
                disabled={isLocked('periodeStart')} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Periode SPK Selesai *' : 'Periode Selesai'} error={errors.periodeEnd}>
              <Input type="date" value={form.periodeEnd} onChange={e => set('periodeEnd', e.target.value)}
                disabled={isLocked('periodeEnd')} />
            </Field>
          </div>
        </div>

        {/* Financial */}
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Informasi Keuangan</h4>
          <div className="grid grid-cols-2 gap-3">
            <Field label={form.status === 'Aktif' ? 'Nominal SPK *' : 'Nominal SPK'} error={errors.nominalSPK}>
              <Input type="number" value={form.nominalSPK} onChange={e => set('nominalSPK', e.target.value)}
                disabled={isLocked('nominalSPK')}
                title={isLocked('nominalSPK') ? 'Tidak dapat diubah karena sudah ada invoice' : ''}
                placeholder="0" />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Jenis Tagihan *' : 'Jenis Tagihan'} error={errors.jenisPembayaran}>
              <Select value={form.jenisPembayaran} onChange={e => set('jenisPembayaran', e.target.value)}
                options={JENIS_TAGIHAN} placeholder="Pilih jenis tagihan"
                disabled={isLocked('jenisPembayaran')} />
            </Field>
            <Field label={form.status === 'Aktif' ? 'Rekening Pembayaran *' : 'Rekening Pembayaran'} error={errors.rekening}>
              <Input value={form.rekening} onChange={e => set('rekening', e.target.value)} />
            </Field>
          </div>
          {calcInfo && (
            <div className="mt-3 bg-blue-50 rounded-xl p-3 grid grid-cols-3 gap-2 text-xs text-blue-800">
              <div><span className="opacity-70">VAT 11%: </span><strong>{formatRupiah(calcInfo.vat)}</strong></div>
              <div><span className="opacity-70">PPh23 2%: </span><strong>{formatRupiah(calcInfo.pph23)}</strong></div>
              <div><span className="opacity-70">Fee AE 1%: </span><strong>{formatRupiah(calcInfo.feeAE)}</strong></div>
            </div>
          )}
        </div>

        <Field label="Deskripsi Perencanaan Penagihan">
          <Textarea value={form.deskripsiRencana} onChange={e => set('deskripsiRencana', e.target.value)}
            placeholder="Catatan rencana penagihan (opsional)" />
        </Field>

        {hasInvoice && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
            🔒 Beberapa field dikunci karena sudah ada invoice terkait.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <Btn variant="secondary" onClick={onClose}>Batal</Btn>
          <Btn variant="primary" onClick={handleSave}>{isEdit ? 'Simpan Perubahan' : 'Tambah SPK'}</Btn>
        </div>
      </div>
    </Modal>
  );
}
