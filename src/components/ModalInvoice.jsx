import React, { useState } from 'react';
import { INV_STATUS } from '../constants';
import { calcPajak, fmtRp, diffDays, ageLabel, uid } from '../utils';
import { Modal, Input, Select, Grid, SectionTitle, AutoField, Btn } from './UI';

// ── Add Invoice ───────────────────────────────────────────
export function ModalAddInvoice({ spk, onClose, onSave }) {
  const terminKe = (spk.invoices?.length || 0) + 1;
  const [form, setForm] = useState({
    nomorInvoice: '', terminKe, top: '', nominalDPP: '',
    deliveryDate: '', nomorResi: '',
  });
  const [errors, setErrors] = useState({});
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const p = calcPajak(form.nominalDPP);

  const validate = () => {
    const e = {};
    if (!form.nomorInvoice) e.nomorInvoice = 'Wajib';
    if (!form.nominalDPP) e.nominalDPP = 'Wajib';
    if (!form.deliveryDate) e.deliveryDate = 'Wajib';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({
      id: uid(), ...form,
      nominalnominalDPP: Number(form.nominalDPP) || 0,
      status: INV_STATUS.TERKIRIM,
      faktur: null, payment: null,
    });
  };

  return (
    <Modal title={`Tambah Invoice — ${spk.namaClient}`} onClose={onClose} width={600}>
      <SectionTitle>Data Invoice</SectionTitle>
      <Grid cols={2}>
        <Input label="Nomor Invoice *" value={form.nomorInvoice} onChange={set('nomorInvoice')} error={errors.nomorInvoice} placeholder="INV/2026/05/001" />
        <Input label="Termin ke-" value={form.terminKe} readOnly />
      </Grid>
      <Grid cols={2}>
        <Input label="TOP (format X/N)" value={form.top} onChange={set('top')} placeholder={`${terminKe}/${Math.max(terminKe, 1)}`} />
        <Input label="Nominal DPP (Rp) *" value={form.nominalDPP} onChange={set('nominalDPP')} error={errors.nominalDPP} placeholder="50000000" />
      </Grid>
      <Grid cols={2}>
        <Input label="Delivery Date *" type="date" value={form.deliveryDate} onChange={set('deliveryDate')} error={errors.deliveryDate} />
        <Input label="Nomor Resi" value={form.nomorResi} onChange={set('nomorResi')} />
      </Grid>

      <SectionTitle>Kalkulasi Pajak (Auto)</SectionTitle>
      <Grid cols={2}>
        <AutoField label="DPP Nilai Lain-lain" value={fmtRp(p.dppLain)} />
        <AutoField label="VAT 11%" value={fmtRp(p.vat)} />
      </Grid>
      <Grid cols={2}>
        <AutoField label="Total Invoice (DPP + VAT)" value={fmtRp(p.total)} color="#3B82F6" />
        <AutoField label="PPh 23 (2%)" value={fmtRp(p.pph23)} />
      </Grid>
      <AutoField label="Fee AE (1% × (DPP − PPh23))" value={fmtRp(p.feeAE)} />

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="primary" onClick={handleSave}>Simpan Invoice</Btn>
      </div>
    </Modal>
  );
}

// ── Edit Invoice ──────────────────────────────────────────
export function ModalEditInvoice({ spk, invoice, onClose, onSave }) {
  const locked = invoice.status === INV_STATUS.DONE;
  const fakturLocked = invoice.status === INV_STATUS.FAKTUR || invoice.status === INV_STATUS.DONE;
  const [form, setForm] = useState({ ...invoice });
  const [reason, setReason] = useState('');
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const p = calcPajak(form.nominalDPP);

  const handleSave = () => {
    if (!reason.trim() || reason.trim().length < 10) {
      alert('Alasan perubahan min. 10 karakter'); return;
    }
    onSave({ ...form, nominalDPP: Number(form.nominalDPP) || 0 }, reason);
  };

  return (
    <Modal title={`Edit Invoice — ${invoice.nomorInvoice || 'Draft'}`} onClose={onClose} width={600}>
      {locked && <div style={{ background: '#EF444418', border: '1px solid #EF4444', borderRadius: 8, padding: '8px 12px', marginBottom: 14, fontSize: 12, color: '#FCA5A5' }}>
        Invoice berstatus Done Payment — hanya Admin yang dapat membuka kunci.
      </div>}
      <SectionTitle>Data Invoice</SectionTitle>
      <Grid cols={2}>
        <Input label="Nomor Invoice *" value={form.nomorInvoice} onChange={set('nomorInvoice')} readOnly={fakturLocked} />
        <Input label="Termin ke-" value={form.terminKe} readOnly />
      </Grid>
      <Grid cols={2}>
        <Input label="TOP" value={form.top} onChange={set('top')} readOnly={fakturLocked} />
        <Input label="Nominal DPP (Rp)" value={form.nominalDPP} onChange={set('nominalDPP')} readOnly={fakturLocked} />
      </Grid>
      <Grid cols={2}>
        <Input label="Delivery Date" type="date" value={form.deliveryDate} onChange={set('deliveryDate')} readOnly={fakturLocked} />
        <Input label="Nomor Resi" value={form.nomorResi} onChange={set('nomorResi')} />
      </Grid>
      {!fakturLocked && (
        <>
          <SectionTitle>Kalkulasi Pajak</SectionTitle>
          <Grid cols={2}>
            <AutoField label="Total Invoice" value={fmtRp(p.total)} color="#3B82F6" />
            <AutoField label="PPh 23" value={fmtRp(p.pph23)} />
          </Grid>
        </>
      )}
      <SectionTitle>Alasan Perubahan *</SectionTitle>
      <textarea value={reason} onChange={e => setReason(e.target.value)}
        placeholder="Jelaskan alasan perubahan (min. 10 karakter)" rows={2}
        style={{ width: '100%', background: '#273549', border: '1px solid #334155', borderRadius: 8, padding: '8px 11px', color: '#F1F5F9', fontSize: 13, resize: 'vertical' }}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="primary" onClick={handleSave} disabled={locked}>Simpan Perubahan</Btn>
      </div>
    </Modal>
  );
}

// ── Faktur ────────────────────────────────────────────────
export function ModalFaktur({ spk, invoice, onClose, onSave }) {
  const [form, setForm] = useState({
    nomorFaktur: invoice.faktur?.nomorFaktur || '',
    nominalFaktur: invoice.faktur?.nominalFaktur || calcPajak(invoice.nominalDPP).total,
    tglFaktur: invoice.faktur?.tglFaktur || '',
  });
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const age = diffDays(form.tglFaktur);

  return (
    <Modal title="Catat Faktur Pajak" onClose={onClose} width={520}>
      <Grid cols={2}>
        <Input label="Nomor Faktur *" value={form.nomorFaktur} onChange={set('nomorFaktur')} placeholder="010.001-26.00000XXX" />
        <Input label="Nominal Faktur (Rp)" value={form.nominalFaktur} onChange={set('nominalFaktur')} />
      </Grid>
      <Input label="Tanggal Faktur *" type="date" value={form.tglFaktur} onChange={set('tglFaktur')} />
      {form.tglFaktur && (
        <Grid cols={2}>
          <AutoField label="Bulan Faktur" value={new Date(form.tglFaktur + 'T00:00:00').toLocaleString('id-ID', { month: 'long' })} />
          <AutoField label="Umur Faktur" value={ageLabel(age)} />
        </Grid>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="purple" onClick={() => { if (!form.nomorFaktur || !form.tglFaktur) return; onSave(form); }} disabled={!form.nomorFaktur || !form.tglFaktur}>
          Simpan Faktur
        </Btn>
      </div>
    </Modal>
  );
}

// ── Payment ───────────────────────────────────────────────
export function ModalPayment({ spk, invoice, onClose, onSave }) {
  const p = calcPajak(invoice.nominalDPP);
  const [form, setForm] = useState({
    nominalDiterima: invoice.payment?.nominalDiterima || p.total,
    tglPayment: invoice.payment?.tglPayment || '',
    statusFeeAE: invoice.payment?.statusFeeAE || 'In Progress',
  });
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const age = invoice.faktur?.tglFaktur && form.tglPayment
    ? diffDays(invoice.faktur.tglFaktur, form.tglPayment) : null;

  return (
    <Modal title="Konfirmasi Pembayaran" onClose={onClose} width={520}>
      <Grid cols={2}>
        <AutoField label="Total Invoice" value={fmtRp(p.total)} color="#3B82F6" />
        <AutoField label="Fee AE (1% × net)" value={fmtRp(p.feeAE)} />
      </Grid>
      <Input label="Nominal Diterima (Rp)" value={form.nominalDiterima} onChange={set('nominalDiterima')} />
      <Input label="Tanggal Payment *" type="date" value={form.tglPayment} onChange={set('tglPayment')} />
      {age !== null && <AutoField label="Umur Pembayaran (dari tgl faktur)" value={ageLabel(age)} />}
      <Select label="Status Fee AE" value={form.statusFeeAE} onChange={set('statusFeeAE')} options={['In Progress', 'Done Payment']} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="success" onClick={() => { if (!form.tglPayment) return; onSave(form); }} disabled={!form.tglPayment}>
          Konfirmasi Pembayaran
        </Btn>
      </div>
    </Modal>
  );
}
