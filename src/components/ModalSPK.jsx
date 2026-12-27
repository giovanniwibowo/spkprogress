import React, { useState } from 'react';
import { Modal, Input, Select, Btn, Alert } from './UI';
import { MFEE_BAWAAN, ROLES, SKEMA, SPK_STATUS } from '../constants';
import { formatRp, loadUsers, normalisasi, persenSah, sanitizeString, parseNominal } from '../utils';
import { bacaPersen, belumDitagih, belumTerbagi } from '../termin';
import RupiahInput from './RupiahInput';

const EMPTY = { namaClient: '', jenisClient: 'Swasta', namaPIC: '', groupClient: '', alamatClient: '', namaSales: '', talents: [{ id: 't1', nama: '', onboard: '', offboard: '' }], nomorSPK: '', judulSPK: '', tanggalTerbit: '', tanggalDiterima: '', periodeStart: '', periodeEnd: '', nominalSPK: '', jenisTagihan: '', skemaTagihan: SKEMA.PENUH, persenMfee: '', rekeningPembayaran: '', deskripsi: '', status: SPK_STATUS.DRAFT };

export default function ModalSPK({ spk, spkData = [], user, onSave, onClose }) {
  const isEdit = !!spk;
  const [form, setForm] = useState(spk ? { ...spk, _alasanEdit: '' } : { ...EMPTY, namaSales: user.role === ROLES.SALES ? user.name : '' });
  const [errors, setErrors] = useState({});

  // Sanitasi dilakukan saat simpan. Kalau dilakukan saat mengetik, spasi di ujung teks ikut terbuang.
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const setTalent = (i, k, v) => {
    const t = [...form.talents];
    t[i] = { ...t[i], [k]: v };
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

  const validate = (form) => {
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

    if (form.periodeStart && form.periodeEnd && form.periodeEnd < form.periodeStart) e.periodeEnd = 'Tidak boleh sebelum periode mulai';
    const offboardSalah = form.talents.find(t => t.onboard && t.offboard && t.offboard < t.onboard);
    if (offboardSalah) e.talents = `Offboard ${offboardSalah.nama || 'talent'} tidak boleh sebelum onboard`;
    if (form.talents.some((t, i) => i > 0 && (t.onboard || t.offboard) && !t.nama)) e.talents = 'Isi nama untuk setiap talent';
    if (form.nomorSPK && spkData.some(s => s.id !== spk?.id && normalisasi(s.nomorSPK) === normalisasi(form.nomorSPK))) e.nomorSPK = 'Nomor SPK sudah dipakai';
    if (isEdit && (form._alasanEdit || '').length < 10) e.alasan = 'Isi alasan minimal 10 karakter';

    const sisaTermin = isEdit ? belumDitagih(spk).length : 0;
    if (form.status === SPK_STATUS.SELESAI && spk?.status !== SPK_STATUS.SELESAI && sisaTermin > 0) e.status = `Masih ada ${sisaTermin} termin yang belum ditagih`;

    if (form.skemaTagihan === SKEMA.GAJI && !persenSah(bacaPersen(form.persenMfee))) e.persenMfee = 'Isi 1 sampai 100';

    // [SEC-FIX] Nominal must be positive
    if (form.nominalSPK && parseNominal(form.nominalSPK) <= 0) e.nominalSPK = 'Nominal harus lebih dari 0';

    // [SEC-FIX] Locked fields if invoice exists
    if (isEdit && (spk.invoices || []).length > 0) {
      if (form.nomorSPK !== spk.nomorSPK) e.nomorSPK = 'Tidak dapat diubah karena sudah ada invoice';
      if (parseNominal(form.nominalSPK) !== parseNominal(spk.nominalSPK)) e.nominalSPK = 'Tidak dapat diubah karena sudah ada invoice';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    const bersih = { ...form };
    Object.keys(bersih).forEach(k => { if (typeof bersih[k] === 'string') bersih[k] = sanitizeString(bersih[k]); });
    bersih.talents = form.talents.map(t => ({ ...t, nama: sanitizeString(t.nama) })).filter((t, i) => i === 0 || t.nama || t.onboard || t.offboard);
    if (!validate(bersih)) return;
    const { _alasanEdit, ...data } = bersih;
    const kurang = isEdit && data.status === SPK_STATUS.SELESAI && spk.status !== SPK_STATUS.SELESAI ? belumTerbagi(spk) : 0;
    if (kurang > 0 && !window.confirm(`Masih ada ${formatRp(kurang)} dari nominal SPK yang belum ditagih. Tetap tandai Selesai?`)) return;
    data.persenMfee = data.skemaTagihan === SKEMA.GAJI ? bacaPersen(data.persenMfee) : '';
    onSave({ ...data, nominalSPK: data.nominalSPK === '' ? '' : parseNominal(data.nominalSPK) }, isEdit, _alasanEdit);
  };

  // [SEC-FIX] Status options depend on role
  const statusOptions = () => {
    if (!isEdit) {
      if (user.role === ROLES.SALES) return [SPK_STATUS.DRAFT];
      if (user.role === ROLES.ADMIN) return [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF];
      return [SPK_STATUS.DRAFT];
    }
    // SPK yang sudah punya invoice tidak boleh mundur ke Draft, karena Draft bisa dihapus beserta invoice-nya.
    const adminOptions = (spk.invoices || []).length > 0 ? [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI, SPK_STATUS.DIBATALKAN] : Object.values(SPK_STATUS);
    const transitions = {
      [ROLES.ADMIN]: adminOptions,
      [ROLES.SALES]: spk.status === SPK_STATUS.AKTIF ? [SPK_STATUS.AKTIF] : [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU],
      [ROLES.FINANCE]: spk.status === SPK_STATUS.MENUNGGU ? [SPK_STATUS.MENUNGGU, SPK_STATUS.AKTIF] : [SPK_STATUS.AKTIF, SPK_STATUS.SELESAI],
    };
    const pilihan = transitions[user.role] || [];
    return pilihan.includes(spk.status) ? pilihan : [spk.status, ...pilihan];
  };

  const hasInvoices = isEdit && (spk.invoices || []).length > 0;
  // Pada SPK Aktif, Sales hanya memperbarui PIC, alamat, grup, dan talent. Data kontrak dipegang Finance/Admin.
  const salesAktif = isEdit && user.role === ROLES.SALES && spk.status === SPK_STATUS.AKTIF;
  const terkunci = hasInvoices || salesAktif;
  const daftarSales = [...new Set(loadUsers().filter(u => u.role === ROLES.SALES && u.active).map(u => u.name))];
  // Finance melengkapi data SPK formal dan status, bukan data klien, sales, atau talent.
  const finance = user.role === ROLES.FINANCE;

  return (
    <Modal title={isEdit ? 'Edit SPK' : 'Tambah SPK Baru'} onClose={onClose} size="lg">
      <div className="space-y-4 sm:max-h-[70vh] sm:overflow-y-auto pr-1">

        {salesAktif && <Alert type="info">SPK sudah Aktif. Kamu bisa memperbarui PIC, alamat, grup, dan talent. Untuk mengubah data kontrak, hubungi Finance atau Admin.</Alert>}
        {hasInvoices && !salesAktif && (
          <Alert type="warning">Nomor SPK, Jenis Client, Nominal, Jenis dan Skema Tagihan, serta Periode tidak dapat diubah karena sudah ada invoice terkait.</Alert>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Nama Client" value={form.namaClient} onChange={e => set('namaClient', e.target.value)} disabled={finance || salesAktif} required error={errors.namaClient} />
          <Select label="Jenis Client" value={form.jenisClient} onChange={e => set('jenisClient', e.target.value)} options={['Swasta', 'BUMN']} disabled={finance || terkunci} required />
          <Input label="Nama PIC Client" value={form.namaPIC} onChange={e => set('namaPIC', e.target.value)} disabled={finance} required error={errors.namaPIC} />
          <Input label="Group Client" value={form.groupClient} onChange={e => set('groupClient', e.target.value)} disabled={finance} />
          <Input label="Alamat Client" value={form.alamatClient} onChange={e => set('alamatClient', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.alamatClient} className="sm:col-span-2" />
          <Input label="Nama Sales" daftar={daftarSales} value={form.namaSales} onChange={e => set('namaSales', e.target.value)} required disabled={finance || user.role === ROLES.SALES} error={errors.namaSales} />
          <Select label="Status SPK" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} options={statusOptions()} required error={errors.status} />
        </div>

        {/* Talents */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-gray-600">Talent *</label>
            <Btn variant="ghost" size="sm" onClick={addTalent} disabled={finance}>+ Tambah Talent</Btn>
          </div>
          {form.talents.map((t, i) => (
            <div key={t.id} className="flex flex-wrap sm:flex-nowrap gap-2 mb-4 sm:mb-2 items-end">
              <Input label={i === 0 ? 'Nama Talent 1' : `Nama Talent ${i + 1}`} value={t.nama} onChange={e => setTalent(i, 'nama', e.target.value)} disabled={finance} required={i === 0} error={i === 0 ? errors.talent0 : ''} className="w-full sm:w-auto sm:flex-1" />
              <Input label="Onboard" value={t.onboard} onChange={e => setTalent(i, 'onboard', e.target.value)} disabled={finance} type="date" required={i === 0} error={i === 0 ? errors.onboard0 : ''} className="flex-1 sm:flex-none min-w-0" />
              <Input label="Offboard" value={t.offboard || ''} onChange={e => setTalent(i, 'offboard', e.target.value)} disabled={finance} type="date" className="flex-1 sm:flex-none min-w-0" />
              {i > 0 && !finance && <Btn variant="danger" size="sm" onClick={() => removeTalent(i)} className="mb-0.5">✕</Btn>}
            </div>
          ))}
          {errors.talents && <p className="text-xs text-red-500">{errors.talents}</p>}
        </div>

        {/* SPK fields */}
        <div className="border-t pt-3">
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Data SPK Formal {form.status !== SPK_STATUS.AKTIF && <span className="text-gray-400 font-normal">(opsional untuk Draft/Menunggu)</span>}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Nomor SPK" value={form.nomorSPK} onChange={e => set('nomorSPK', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.nomorSPK} disabled={terkunci} />
            <Input label="Judul SPK" value={form.judulSPK} onChange={e => set('judulSPK', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.judulSPK} disabled={salesAktif} />
            <Input label="Tanggal Terbit SPK" value={form.tanggalTerbit} onChange={e => setForm(f => ({ ...f, tanggalTerbit: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.tanggalTerbit} disabled={salesAktif} />
            <Input label="Tanggal SPK Diterima" value={form.tanggalDiterima} onChange={e => setForm(f => ({ ...f, tanggalDiterima: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.tanggalDiterima} disabled={salesAktif} />
            <Input label="Periode Mulai" value={form.periodeStart} onChange={e => setForm(f => ({ ...f, periodeStart: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.periode} disabled={terkunci} />
            <Input label="Periode Selesai" value={form.periodeEnd} onChange={e => setForm(f => ({ ...f, periodeEnd: e.target.value }))} type="date" required={form.status === SPK_STATUS.AKTIF} error={errors.periodeEnd} disabled={terkunci} />
            <RupiahInput label="Nominal SPK (IDR)" value={form.nominalSPK} onChange={v => set('nominalSPK', v)} required={form.status === SPK_STATUS.AKTIF} error={errors.nominalSPK} disabled={terkunci} />
            <Select label="Jenis Tagihan" value={form.jenisTagihan} onChange={e => setForm(f => ({ ...f, jenisTagihan: e.target.value }))} options={['', 'Bulanan', 'Per Fitur Bulanan', 'Termin']} required={form.status === SPK_STATUS.AKTIF} disabled={terkunci} error={errors.jenisTagihan} />
            <Select label="Skema Tagihan" value={form.skemaTagihan || SKEMA.PENUH} onChange={e => { const v = e.target.value; setForm(f => ({ ...f, skemaTagihan: v, persenMfee: f.persenMfee || (v === SKEMA.GAJI ? MFEE_BAWAAN : '') })); }} options={Object.values(SKEMA)} disabled={terkunci} />
            {form.skemaTagihan === SKEMA.GAJI
              ? <Input label="Management Fee (% dari gaji)" value={String(form.persenMfee ?? '').replace('.', ',')} onChange={e => set('persenMfee', e.target.value.replace(/[^\d.,]/g, ''))} required error={errors.persenMfee} disabled={terkunci} />
              : <div className="hidden sm:block" />}
            {form.skemaTagihan === SKEMA.GAJI && <p className="sm:col-span-2 text-xs text-gray-500">Isi Nominal SPK dengan total gaji + management fee sebelum PPN. PPN dan PPh 23 hanya dihitung dari management fee.</p>}
            <Input label="Rekening Pembayaran" value={form.rekeningPembayaran} onChange={e => set('rekeningPembayaran', e.target.value)} required={form.status === SPK_STATUS.AKTIF} error={errors.rekeningPembayaran} disabled={salesAktif} className="sm:col-span-2" />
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
