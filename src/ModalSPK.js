import React, { useState } from 'react';
import { Modal, ModalHeader, Btn, Input, Select, Textarea, Grid, SectionTitle } from './ui';
import { generateTOP } from './data';

const emptyTalent = () => ({ nama: '', onboard: '', offboard: '' });

export default function ModalSPK({ onClose, onSave }) {
  const [form, setForm] = useState({
    nomorSPK: '', judulSPK: '', namaClient: '', jenisClient: '',
    namaPIC: '', groupClient: '', alamatClient: '',
    tglTerbitSPK: '', tglDiterimaSPK: '', periodeSPK: '',
    jenisTagihan: '', totalTermin: '1', periodePenagihan: '',
    deskripsiPenagihan: '', namaSales: '', rekeningPembayaran: '', nominalSPK: '',
  });
  const [talents, setTalents] = useState([emptyTalent()]);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});

  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const addTalent = () => setTalents(t => [...t, emptyTalent()]);
  const removeTalent = (i) => setTalents(t => t.filter((_, idx) => idx !== i));
  const setTalent = (i, k, v) => setTalents(t => t.map((x, idx) => idx === i ? { ...x, [k]: v } : x));

  const validateStep1 = () => {
    const e = {};
    if (!form.nomorSPK) e.nomorSPK = 'Wajib diisi';
    if (!form.judulSPK) e.judulSPK = 'Wajib diisi';
    if (!form.namaClient) e.namaClient = 'Wajib diisi';
    if (!form.jenisClient) e.jenisClient = 'Wajib diisi';
    if (!form.namaPIC) e.namaPIC = 'Wajib diisi';
    if (!form.tglTerbitSPK) e.tglTerbitSPK = 'Wajib diisi';
    if (!form.tglDiterimaSPK) e.tglDiterimaSPK = 'Wajib diisi';
    if (!form.periodeSPK) e.periodeSPK = 'Wajib diisi';
    if (!form.jenisTagihan) e.jenisTagihan = 'Wajib diisi';
    if (!form.namaSales) e.namaSales = 'Wajib diisi';
    if (!form.rekeningPembayaran) e.rekeningPembayaran = 'Wajib diisi';
    if (!form.nominalSPK) e.nominalSPK = 'Wajib diisi';
    if (talents[0].nama === '') e.talent0 = 'Minimal 1 talent wajib diisi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validateStep1()) setStep(2); };

  const handleSave = () => {
    const id = 'SPK-' + Date.now();
    const n = parseInt(form.totalTermin) || 1;
    const tops = generateTOP(n);
    const dppPerTermin = form.nominalSPK
      ? Math.round((parseFloat(form.nominalSPK.replace(/\D/g, '')) / 1.11) / n)
      : 0;

    const termin = tops.map((top, i) => ({
      id: 't' + (i + 1), no: i + 1,
      deskripsi: `Termin ${i + 1} dari ${n}`,
      top, tglJadwal: '',
      nominalDPP: dppPerTermin,
      invoice: null, faktur: null, payment: null,
      status: 'Draft',
    }));

    const spk = {
      ...form,
      id,
      nominalSPK: parseFloat(String(form.nominalSPK).replace(/\D/g, '')),
      totalTermin: n,
      talents: talents.filter(t => t.nama),
      termin,
    };
    onSave(spk);
    onClose();
  };

  const inputStyle = (key) => errors[key] ? { borderColor: 'var(--red)' } : {};

  return (
    <Modal onClose={onClose} width={620}>
      <ModalHeader
        title={step === 1 ? 'Tambah SPK Baru' : 'Atur Termin & Jadwal'}
        subtitle={step === 1 ? 'Langkah 1 dari 2 — Data Kontrak & Client' : 'Langkah 2 dari 2 — Konfigurasi Pembayaran'}
        onClose={onClose}
      />

      <div style={{ padding: '16px 20px 20px' }}>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <>
            <SectionTitle>Identitas SPK</SectionTitle>
            <Input label="Nomor SPK" value={form.nomorSPK} onChange={set('nomorSPK')} required
              placeholder="misal: B.1242/P-DRB/03/2026" style={inputStyle('nomorSPK')} />
            <Input label="Judul SPK" value={form.judulSPK} onChange={set('judulSPK')} required
              placeholder="Nama/judul pekerjaan" style={inputStyle('judulSPK')} />
            <Grid>
              <Input label="Tanggal Terbit SPK" type="date" value={form.tglTerbitSPK}
                onChange={set('tglTerbitSPK')} required style={inputStyle('tglTerbitSPK')} />
              <Input label="Tanggal Diterima" type="date" value={form.tglDiterimaSPK}
                onChange={set('tglDiterimaSPK')} required style={inputStyle('tglDiterimaSPK')} />
            </Grid>
            <Input label="Periode SPK" value={form.periodeSPK} onChange={set('periodeSPK')} required
              placeholder="misal: 6 bulan (Mar–Sep 2026)" style={inputStyle('periodeSPK')} />

            <SectionTitle>Data Client</SectionTitle>
            <Grid>
              <Input label="Nama Client" value={form.namaClient} onChange={set('namaClient')} required
                placeholder="Nama perusahaan" style={inputStyle('namaClient')} />
              <Select label="Jenis Client" value={form.jenisClient} onChange={set('jenisClient')}
                options={['BUMN', 'Swasta']} required />
            </Grid>
            <Grid>
              <Input label="Nama PIC Client" value={form.namaPIC} onChange={set('namaPIC')} required
                style={inputStyle('namaPIC')} />
              <Input label="Group Client" value={form.groupClient} onChange={set('groupClient')}
                placeholder="misal: Telkom Group (opsional)" />
            </Grid>
            <Textarea label="Alamat Client" value={form.alamatClient} onChange={set('alamatClient')} rows={2} />

            <SectionTitle>Talent</SectionTitle>
            {talents.map((t, i) => (
              <div key={i} style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px', marginBottom: 8, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Talent {i + 1}
                  </span>
                  {i > 0 && <Btn size="sm" variant="danger" onClick={() => removeTalent(i)}>Hapus</Btn>}
                </div>
                <Input label="Nama Talent" value={t.nama} onChange={v => setTalent(i, 'nama', v)} required={i === 0}
                  style={i === 0 && errors.talent0 ? { borderColor: 'var(--red)' } : {}} />
                <Grid>
                  <Input label="Tanggal Onboard" type="date" value={t.onboard} onChange={v => setTalent(i, 'onboard', v)} required />
                  <Input label="Tanggal Offboard" type="date" value={t.offboard} onChange={v => setTalent(i, 'offboard', v)}
                    note="Opsional, isi jika sudah selesai" />
                </Grid>
              </div>
            ))}
            <Btn size="sm" variant="ghost" onClick={addTalent} style={{ marginBottom: 14 }}>+ Tambah Talent</Btn>

            <SectionTitle>Penagihan & Sales</SectionTitle>
            <Grid>
              <Select label="Jenis Tagihan" value={form.jenisTagihan} onChange={set('jenisTagihan')}
                options={['Bulanan', 'Per Fitur Bulanan', 'Termin']} required />
              <Input label="Total Termin / Periode" type="number" value={form.totalTermin}
                onChange={set('totalTermin')} note="Jumlah termin pembayaran (contoh: 3 → TOP 1/3, 2/3, 3/3)" />
            </Grid>
            <Input label="Periode Penagihan" value={form.periodePenagihan} onChange={set('periodePenagihan')}
              placeholder="misal: Bulanan per bulan berjalan" />
            <Textarea label="Deskripsi Perencanaan Penagihan" value={form.deskripsiPenagihan}
              onChange={set('deskripsiPenagihan')} rows={2} />
            <Grid>
              <Input label="Nama Sales / AE" value={form.namaSales} onChange={set('namaSales')} required
                style={inputStyle('namaSales')} />
              <Input label="Nominal SPK (Rp)" type="number" value={form.nominalSPK}
                onChange={set('nominalSPK')} required placeholder="Nilai total termasuk PPN"
                style={inputStyle('nominalSPK')} />
            </Grid>
            <Textarea label="Rekening Pembayaran" value={form.rekeningPembayaran}
              onChange={set('rekeningPembayaran')} required rows={2}
              placeholder="Bank, Nomor Rekening, Atas Nama" />

            {Object.keys(errors).length > 0 && (
              <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: 'var(--red)', marginBottom: 10 }}>
                Mohon lengkapi field yang wajib diisi sebelum melanjutkan.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Btn variant="ghost" onClick={onClose}>Batal</Btn>
              <Btn onClick={handleNext}>Lanjut →</Btn>
            </div>
          </>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <>
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px', marginBottom: 16, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 2 }}>Sistem akan membuat <strong style={{ color: 'var(--text)' }}>{form.totalTermin} termin</strong> dengan pilihan TOP:</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {generateTOP(form.totalTermin).map(t => (
                  <span key={t} style={{ background: 'rgba(59,130,246,.15)', color: 'var(--accent)', padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{t}</span>
                ))}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>
                DPP per termin (estimasi): <strong style={{ color: 'var(--text)' }}>
                  {form.nominalSPK
                    ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
                        .format(Math.round((parseFloat(String(form.nominalSPK).replace(/\D/g, '')) / 1.11) / parseInt(form.totalTermin || 1)))
                    : '—'}
                </strong> (Nominal SPK exclude PPN ÷ jumlah termin)
              </div>
            </div>

            <SectionTitle>Jadwal Termin (opsional — bisa diisi nanti)</SectionTitle>
            {generateTOP(form.totalTermin).map((top, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ background: 'rgba(59,130,246,.15)', color: 'var(--accent)', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{top}</span>
                <input type="date" placeholder="Jadwal tagihan"
                  id={`jadwal-${i}`}
                  style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none' }}
                />
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 16 }}>
              <Btn variant="ghost" onClick={() => setStep(1)}>← Kembali</Btn>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" onClick={onClose}>Batal</Btn>
                <Btn variant="green" onClick={() => {
                  // read jadwal from inputs
                  const tops = generateTOP(form.totalTermin);
                  const jadwalMap = tops.map((_, i) => {
                    const el = document.getElementById(`jadwal-${i}`);
                    return el ? el.value : '';
                  });
                  // inject jadwal then save
                  const n = parseInt(form.totalTermin) || 1;
                  const dppPerTermin = form.nominalSPK
                    ? Math.round((parseFloat(String(form.nominalSPK).replace(/\D/g, '')) / 1.11) / n)
                    : 0;
                  const id = 'SPK-' + Date.now();
                  const termin = tops.map((top, i) => ({
                    id: 't' + (i + 1), no: i + 1,
                    deskripsi: `Termin ${i + 1} dari ${n}`,
                    top, tglJadwal: jadwalMap[i],
                    nominalDPP: dppPerTermin,
                    invoice: null, faktur: null, payment: null,
                    status: 'Draft',
                  }));
                  const spk = {
                    ...form, id,
                    nominalSPK: parseFloat(String(form.nominalSPK).replace(/\D/g, '')),
                    totalTermin: n, talents: talents.filter(t => t.nama), termin,
                  };
                  onSave(spk);
                  onClose();
                }}>Simpan SPK</Btn>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
