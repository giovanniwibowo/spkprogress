import React, { useState } from 'react';
import { SPK_STATUS } from '../constants';
import { uid } from '../utils';
import { Modal, Input, Select, Textarea, Grid, SectionTitle, Btn } from './UI';

const EMPTY_TALENT = () => ({ id: uid(), nama: '', onboard: '', offboard: '' });

export default function ModalSPK({ spk, onClose, onSave, currentUser, auditReason }) {
  const isEdit = !!spk?.id;
  const canSetAktif = currentUser.role === 'Admin' || currentUser.role === 'Finance';
  const isSales = currentUser.role === 'Sales';

  const [form, setForm] = useState({
    nomorSPK: spk?.nomorSPK || '',
    judulSPK: spk?.judulSPK || '',
    namaClient: spk?.namaClient || '',
    jenisClient: spk?.jenisClient || '',
    namaPIC: spk?.namaPIC || '',
    groupClient: spk?.groupClient || '',
    alamatClient: spk?.alamatClient || '',
    tglTerbitSPK: spk?.tglTerbitSPK || '',
    tglDiterimaSPK: spk?.tglDiterimaSPK || '',
    periodeSPK: spk?.periodeSPK || '',
    jenisTagihan: spk?.jenisTagihan || '',
    periodePenagihan: spk?.periodePenagihan || '',
    deskripsiPenagihan: spk?.deskripsiPenagihan || '',
    namaSales: spk?.namaSales || (isSales ? currentUser.nama : ''),
    rekeningPembayaran: spk?.rekeningPembayaran || '',
    nominalSPK: spk?.nominalSPK || '',
    statusSPK: spk?.statusSPK || SPK_STATUS.DRAFT,
  });
  const [talents, setTalents] = useState(spk?.talents?.length ? spk.talents.map(t => ({ ...t, id: t.id || uid() })) : [EMPTY_TALENT()]);
  const [errors, setErrors] = useState({});
  const [reason, setReason] = useState('');

  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const isAktifTarget = form.statusSPK === SPK_STATUS.AKTIF;
  const hasInvoice = (spk?.invoices?.length || 0) > 0;

  const validate = () => {
    const e = {};
    if (!form.namaClient) e.namaClient = 'Wajib diisi';
    if (!form.jenisClient) e.jenisClient = 'Wajib diisi';
    if (!form.namaPIC) e.namaPIC = 'Wajib diisi';
    if (!form.namaSales) e.namaSales = 'Wajib diisi';
    if (!talents[0]?.nama) e.talent0nama = 'Wajib diisi';
    if (!talents[0]?.onboard) e.talent0onboard = 'Wajib diisi';
    if (isAktifTarget) {
      if (!form.nomorSPK) e.nomorSPK = 'Wajib untuk status Aktif';
      if (!form.judulSPK) e.judulSPK = 'Wajib untuk status Aktif';
      if (!form.nominalSPK) e.nominalSPK = 'Wajib untuk status Aktif';
      if (!form.periodeSPK) e.periodeSPK = 'Wajib untuk status Aktif';
      if (!form.tglDiterimaSPK) e.tglDiterimaSPK = 'Wajib untuk status Aktif';
      if (!form.jenisTagihan) e.jenisTagihan = 'Wajib untuk status Aktif';
      if (!form.alamatClient) e.alamatClient = 'Wajib untuk status Aktif';
      if (!form.rekeningPembayaran) e.rekeningPembayaran = 'Wajib untuk status Aktif';
    }
    if (isEdit && auditReason && !reason.trim()) e.reason = 'Alasan perubahan wajib diisi (min. 10 karakter)';
    if (isEdit && auditReason && reason.trim().length < 10) e.reason = 'Alasan perubahan min. 10 karakter';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const data = {
      ...spk,
      ...form,
      id: spk?.id || uid(),
      nominalSPK: Number(String(form.nominalSPK).replace(/\D/g, '')) || 0,
      talents: talents.filter(t => t.nama.trim()),
      invoices: spk?.invoices || [],
    };
    onSave(data, reason);
  };

  const statusOptions = () => {
    if (isSales) {
      return [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU].map(s => ({ value: s, label: s }));
    }
    return Object.values(SPK_STATUS).map(s => ({ value: s, label: s }));
  };

  const fieldLocked = (field) => {
    if (!isEdit) return false;
    if (hasInvoice && ['nomorSPK', 'nominalSPK', 'jenisTagihan', 'periodeSPK'].includes(field)) return true;
    if (spk?.statusSPK === SPK_STATUS.SELESAI || spk?.statusSPK === SPK_STATUS.DIBATALKAN) return true;
    return false;
  };

  return (
    <Modal title={isEdit ? `Edit SPK — ${spk.namaClient || 'Draft'}` : 'Tambah SPK Baru'} onClose={onClose} width={700}>
      {/* Status banner */}
      <div style={{
        background: form.statusSPK === SPK_STATUS.DRAFT ? '#1A1000' : form.statusSPK === SPK_STATUS.MENUNGGU ? '#1C1000' : '#0D1F3C',
        border: `1px solid ${form.statusSPK === SPK_STATUS.DRAFT ? '#92400E' : form.statusSPK === SPK_STATUS.MENUNGGU ? '#C2410C' : '#1D4ED8'}`,
        borderRadius: 8, padding: '8px 12px', marginBottom: 16, fontSize: 12, color: '#94A3B8',
      }}>
        {form.statusSPK === SPK_STATUS.DRAFT && '⚠️ Mode Draft — field ber-tanda (*) wajib diisi, sisanya bisa dilengkapi nanti saat SPK aktif.'}
        {form.statusSPK === SPK_STATUS.MENUNGGU && '🕐 Menunggu SPK — SPK sedang dalam proses. Invoice belum dapat dibuat.'}
        {form.statusSPK === SPK_STATUS.AKTIF && '✅ SPK Aktif — semua field wajib harus diisi untuk menyimpan.'}
        {form.statusSPK === SPK_STATUS.SELESAI && '🔒 SPK Selesai — data dikunci.'}
        {form.statusSPK === SPK_STATUS.DIBATALKAN && '🚫 SPK Dibatalkan — data dikunci.'}
      </div>

      <SectionTitle>Informasi Client</SectionTitle>
      <Grid cols={2}>
        <Input label="Nama Client" value={form.namaClient} onChange={set('namaClient')} required error={errors.namaClient} />
        <Select label="Jenis Client" value={form.jenisClient} onChange={set('jenisClient')} required
          options={['BUMN', 'Swasta']} error={errors.jenisClient} />
      </Grid>
      <Grid cols={2}>
        <Input label="Nama PIC" value={form.namaPIC} onChange={set('namaPIC')} required error={errors.namaPIC} />
        <Input label="Group Client" value={form.groupClient} onChange={set('groupClient')} />
      </Grid>
      <Textarea label={`Alamat Client${isAktifTarget ? ' *' : ''}`} value={form.alamatClient} onChange={set('alamatClient')} rows={2} error={errors.alamatClient} />

      <SectionTitle>Detail SPK</SectionTitle>
      <Grid cols={2}>
        <Input label={`Nomor SPK${isAktifTarget ? ' *' : ''}`} value={form.nomorSPK} onChange={set('nomorSPK')}
          readOnly={fieldLocked('nomorSPK')} error={errors.nomorSPK}
          title={fieldLocked('nomorSPK') ? 'Tidak dapat diubah karena sudah ada invoice terkait' : ''} />
        <Input label={`Judul SPK${isAktifTarget ? ' *' : ''}`} value={form.judulSPK} onChange={set('judulSPK')} error={errors.judulSPK} />
      </Grid>
      <Grid cols={2}>
        <Input label="Tanggal Terbit SPK" type="date" value={form.tglTerbitSPK} onChange={set('tglTerbitSPK')} />
        <Input label={`Tanggal Diterima${isAktifTarget ? ' *' : ''}`} type="date" value={form.tglDiterimaSPK}
          onChange={set('tglDiterimaSPK')} error={errors.tglDiterimaSPK} />
      </Grid>
      <Grid cols={2}>
        <Input label={`Periode SPK${isAktifTarget ? ' *' : ''}`} value={form.periodeSPK} onChange={set('periodeSPK')}
          placeholder="2026-01-01 s/d 2026-12-31"
          readOnly={fieldLocked('periodeSPK')} error={errors.periodeSPK} />
        <Input label={`Nominal SPK (Rp)${isAktifTarget ? ' *' : ''}`} value={form.nominalSPK}
          onChange={set('nominalSPK')} placeholder="120000000"
          readOnly={fieldLocked('nominalSPK')} error={errors.nominalSPK}
          title={fieldLocked('nominalSPK') ? 'Tidak dapat diubah karena sudah ada invoice terkait' : ''} />
      </Grid>
      <Grid cols={2}>
        <Select label={`Jenis Tagihan${isAktifTarget ? ' *' : ''}`} value={form.jenisTagihan} onChange={set('jenisTagihan')}
          options={['Bulanan', 'Per Fitur Bulanan', 'Termin']}
          readOnly={fieldLocked('jenisTagihan')} error={errors.jenisTagihan} />
        <Input label="Rekening Pembayaran" value={form.rekeningPembayaran} onChange={set('rekeningPembayaran')}
          error={errors.rekeningPembayaran}
          placeholder="BCA 123-456-789 a/n PT ..." />
      </Grid>
      <Input label="Periode Penagihan" value={form.periodePenagihan} onChange={set('periodePenagihan')} />
      <Textarea label="Deskripsi Perencanaan Penagihan" value={form.deskripsiPenagihan} onChange={set('deskripsiPenagihan')} rows={2} />

      <SectionTitle>Sales & Status</SectionTitle>
      <Grid cols={2}>
        <Input label="Nama Sales" value={form.namaSales} onChange={set('namaSales')} required
          readOnly={isSales} error={errors.namaSales} />
        <Select label="Status SPK" value={form.statusSPK} onChange={set('statusSPK')}
          options={statusOptions()} />
      </Grid>

      <SectionTitle>Talent</SectionTitle>
      {talents.map((t, i) => (
        <div key={t.id} style={{ background: '#273549', borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Talent {i + 1}</span>
            {i > 0 && <Btn size="sm" variant="danger" onClick={() => setTalents(ts => ts.filter((_, j) => j !== i))}>Hapus</Btn>}
          </div>
          <Grid cols={3}>
            <Input label={`Nama${i === 0 ? ' *' : ''}`} value={t.nama}
              onChange={v => setTalents(ts => ts.map((x, j) => j === i ? { ...x, nama: v } : x))}
              error={i === 0 ? errors.talent0nama : undefined} />
            <Input label={`Onboard${i === 0 ? ' *' : ''}`} type="date" value={t.onboard}
              onChange={v => setTalents(ts => ts.map((x, j) => j === i ? { ...x, onboard: v } : x))}
              error={i === 0 ? errors.talent0onboard : undefined} />
            <Input label="Offboard" type="date" value={t.offboard}
              onChange={v => setTalents(ts => ts.map((x, j) => j === i ? { ...x, offboard: v } : x))} />
          </Grid>
        </div>
      ))}
      <Btn size="sm" variant="ghost" onClick={() => setTalents(ts => [...ts, EMPTY_TALENT()])}>+ Tambah Talent</Btn>

      {isEdit && auditReason && (
        <>
          <SectionTitle>Alasan Perubahan</SectionTitle>
          <Textarea label="Alasan perubahan *" value={reason} onChange={setReason}
            placeholder="Jelaskan alasan perubahan data ini (min. 10 karakter)" rows={2} />
          {errors.reason && <div style={{ fontSize: 11, color: '#EF4444', marginTop: -8, marginBottom: 8 }}>{errors.reason}</div>}
        </>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="primary" onClick={handleSave}>{isEdit ? 'Simpan Perubahan' : 'Buat SPK'}</Btn>
      </div>
    </Modal>
  );
}
