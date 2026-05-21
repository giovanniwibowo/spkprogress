import React, { useState } from 'react';
import { Modal, Btn, Field, Input, Select, FakturExpiryBadge } from './UI';
import { calcTax, genId, formatRupiah, getFakturExpiryLabel, getFakturExpiry, getFakturSisaHari } from '../utils';

// ─── Invoice Form ─────────────────────────────────────────────────────────────
export function InvoiceFormModal({ spk, invoice, onClose, onSave }) {
  const isEdit = !!invoice;
  const hasF = isEdit && invoice.faktur;
  const [form, setForm] = useState(isEdit ? {
    nomorInvoice: invoice.nomorInvoice, termin: String(invoice.termin),
    top: String(invoice.top), dpp: String(invoice.dpp),
    deliveryDate: invoice.deliveryDate, nomorResi: invoice.nomorResi || '',
  } : {
    nomorInvoice: '', termin: String((spk.invoices||[]).length + 1),
    top: '30', dpp: '', deliveryDate: new Date().toISOString().slice(0,10), nomorResi: '',
  });
  const [errors, setErrors] = useState({});
  function set(k,v){ setForm(f=>({...f,[k]:v})); }
  const dpp = parseFloat(form.dpp) || 0;
  const tax = calcTax(dpp);

  function handleSave() {
    const errs = {};
    if (!form.nomorInvoice) errs.nomorInvoice = 'Wajib diisi';
    if (!dpp || dpp <= 0)   errs.dpp = 'Wajib diisi';
    if (!form.deliveryDate) errs.deliveryDate = 'Wajib diisi';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    const d = new Date(form.deliveryDate + 'T00:00:00');
    onSave({
      id: isEdit ? invoice.id : genId(),
      nomorInvoice: form.nomorInvoice, termin: parseInt(form.termin),
      top: form.top, dpp, ...tax,
      deliveryDate: form.deliveryDate,
      deliveryMonth: d.toLocaleDateString('id-ID',{month:'long'}),
      deliveryYear: d.getFullYear(),
      nomorResi: form.nomorResi,
      status: isEdit ? invoice.status : 'Terkirim',
      faktur: isEdit ? invoice.faktur : null,
      fakturHistoris: isEdit ? (invoice.fakturHistoris || []) : [],
      payment: isEdit ? invoice.payment : null,
      auditTrail: isEdit ? invoice.auditTrail : [],
    });
  }

  return (
    <Modal title={isEdit ? 'Edit Invoice' : 'Tambah Invoice'} onClose={onClose} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nomor Invoice" required error={errors.nomorInvoice}>
            <Input value={form.nomorInvoice} onChange={e=>set('nomorInvoice',e.target.value)} disabled={hasF} />
          </Field>
          <Field label="Termin ke-" required>
            <Input type="number" value={form.termin} onChange={e=>set('termin',e.target.value)} />
          </Field>
          <Field label="TOP (hari)" required>
            <Input type="number" value={form.top} onChange={e=>set('top',e.target.value)} />
          </Field>
          <Field label="Nominal DPP" required error={errors.dpp}>
            <Input type="number" value={form.dpp} onChange={e=>set('dpp',e.target.value)} disabled={hasF} placeholder="0" />
          </Field>
          <Field label="Delivery Date" required error={errors.deliveryDate}>
            <Input type="date" value={form.deliveryDate} onChange={e=>set('deliveryDate',e.target.value)} />
          </Field>
          <Field label="Nomor Resi">
            <Input value={form.nomorResi} onChange={e=>set('nomorResi',e.target.value)} />
          </Field>
        </div>
        {dpp > 0 && (
          <div className="bg-blue-50 rounded-xl p-3 grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-gray-500">DPP: </span><strong>{formatRupiah(dpp)}</strong></div>
            <div><span className="text-gray-500">VAT 11%: </span><strong>{formatRupiah(tax.vat)}</strong></div>
            <div><span className="text-gray-500">Total: </span><strong>{formatRupiah(tax.totalInvoice)}</strong></div>
            <div><span className="text-gray-500">Fee AE: </span><strong>{formatRupiah(tax.feeAE)}</strong></div>
          </div>
        )}
        {hasF && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">🔒 Nomor Invoice dan DPP tidak dapat diubah karena sudah ada faktur pajak.</p>}
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <Btn variant="secondary" onClick={onClose}>Batal</Btn>
          <Btn variant="primary" onClick={handleSave}>{isEdit ? 'Simpan' : 'Buat Invoice'}</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ─── Faktur Modal ─────────────────────────────────────────────────────────────
export function FakturModal({ invoice, onClose, onSave, isPengganti = false }) {
  const [form, setForm] = useState({
    nomorFaktur: isPengganti ? '' : (invoice.faktur?.nomorFaktur || ''),
    tanggalFaktur: isPengganti ? new Date().toISOString().slice(0,10) : (invoice.faktur?.tanggalFaktur || new Date().toISOString().slice(0,10)),
    alasanPenggantian: '',
  });
  const [errors, setErrors] = useState({});
  function set(k,v){ setForm(f=>({...f,[k]:v})); }

  const expiryInfo = form.tanggalFaktur ? getFakturExpiryLabel(form.tanggalFaktur) : null;
  const expiryDate = form.tanggalFaktur ? getFakturExpiry(form.tanggalFaktur) : null;
  const sisaHari   = form.tanggalFaktur ? getFakturSisaHari(form.tanggalFaktur) : null;
  const showWarning = sisaHari !== null && sisaHari <= 3 && sisaHari >= 0;

  function handleSave() {
    const errs = {};
    if (!form.nomorFaktur)   errs.nomorFaktur = 'Wajib diisi';
    if (!form.tanggalFaktur) errs.tanggalFaktur = 'Wajib diisi';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    const d = new Date(form.tanggalFaktur + 'T00:00:00');
    onSave({
      nomorFaktur: form.nomorFaktur,
      nominalFaktur: invoice.totalInvoice,
      tanggalFaktur: form.tanggalFaktur,
      bulanFaktur: d.toLocaleDateString('id-ID',{month:'long'}),
      tahunFaktur: d.getFullYear(),
      alasanPenggantian: form.alasanPenggantian,
    });
  }

  return (
    <Modal title={isPengganti ? 'Buat Faktur Pengganti' : 'Catat Faktur Pajak'} onClose={onClose} size="md">
      <div className="space-y-4">
        {isPengganti && invoice.faktur && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm">
            <p className="font-semibold text-red-700 mb-1">⛔ Faktur Expired</p>
            <p className="text-gray-600">Faktur lama: <strong>{invoice.faktur.nomorFaktur}</strong> (tgl: {invoice.faktur.tanggalFaktur})</p>
            <p className="text-xs text-gray-500 mt-1">Faktur lama akan disimpan di riwayat faktur.</p>
          </div>
        )}
        <div className="bg-gray-50 rounded-xl p-3 text-sm">
          <p><span className="text-gray-500">Invoice: </span><strong>{invoice.nomorInvoice}</strong></p>
          <p><span className="text-gray-500">Total: </span><strong>{formatRupiah(invoice.totalInvoice)}</strong></p>
        </div>
        <Field label={isPengganti ? 'Nomor Faktur Baru' : 'Nomor Faktur'} required error={errors.nomorFaktur}>
          <Input value={form.nomorFaktur} onChange={e=>set('nomorFaktur',e.target.value)} />
        </Field>
        <Field label={isPengganti ? 'Tanggal Faktur Baru' : 'Tanggal Faktur'} required error={errors.tanggalFaktur}>
          <Input type="date" value={form.tanggalFaktur} onChange={e=>set('tanggalFaktur',e.target.value)} />
        </Field>
        {isPengganti && (
          <Field label="Alasan Penggantian (opsional)">
            <Input value={form.alasanPenggantian} onChange={e=>set('alasanPenggantian',e.target.value)} placeholder="Kosongkan jika tidak perlu" />
          </Field>
        )}
        {expiryInfo && (
          <div className="space-y-2">
            <FakturExpiryBadge expiryInfo={expiryInfo} />
            {expiryDate && <p className="text-xs text-gray-500">Berlaku hingga: <strong>{expiryDate.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'})}</strong></p>}
            {showWarning && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 text-xs text-orange-700">
                ⚠️ <strong>Perhatian:</strong> Faktur ini akan expired dalam {sisaHari} hari. Segera kirimkan ke client!
              </div>
            )}
            {expiryInfo.urgency === 'EXPIRED' && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700">
                ⛔ <strong>Faktur sudah expired!</strong> Faktur tidak dapat digunakan untuk kredit pajak client.
              </div>
            )}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <Btn variant="secondary" onClick={onClose}>Batal</Btn>
          <Btn variant="primary" onClick={handleSave}>{isPengganti ? 'Simpan Faktur Pengganti' : 'Simpan Faktur'}</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ─── Payment Modal ────────────────────────────────────────────────────────────
export function PaymentModal({ invoice, onClose, onSave }) {
  const tax = calcTax(invoice.dpp);
  const [form, setForm] = useState({
    nominalDiterima: String(invoice.totalInvoice||''),
    tanggalPayment: new Date().toISOString().slice(0,10),
    statusFeeAE: 'In Progress',
  });
  const [errors, setErrors] = useState({});
  function set(k,v){ setForm(f=>({...f,[k]:v})); }

  function handleSave() {
    const errs = {};
    if (!form.nominalDiterima) errs.nominal = 'Wajib diisi';
    if (!form.tanggalPayment)  errs.tanggal = 'Wajib diisi';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    const d = new Date(form.tanggalPayment + 'T00:00:00');
    onSave({
      nominalDiterima: parseFloat(form.nominalDiterima)||0,
      tanggalPayment: form.tanggalPayment,
      bulanPayment: d.toLocaleDateString('id-ID',{month:'long'}),
      tahunPayment: d.getFullYear(),
      feeAE: tax.feeAE, statusFeeAE: form.statusFeeAE,
    });
  }

  return (
    <Modal title="Catat Penerimaan Pembayaran" onClose={onClose} size="md">
      <div className="space-y-4">
        <div className="bg-green-50 rounded-xl p-3 text-sm">
          <p><span className="text-gray-500">Invoice: </span><strong>{invoice.nomorInvoice}</strong></p>
          <p><span className="text-gray-500">Total: </span><strong>{formatRupiah(invoice.totalInvoice)}</strong></p>
          <p><span className="text-gray-500">Fee AE: </span><strong>{formatRupiah(tax.feeAE)}</strong></p>
        </div>
        <Field label="Nominal Diterima" required error={errors.nominal}>
          <Input type="number" value={form.nominalDiterima} onChange={e=>set('nominalDiterima',e.target.value)} />
        </Field>
        <Field label="Tanggal Payment" required error={errors.tanggal}>
          <Input type="date" value={form.tanggalPayment} onChange={e=>set('tanggalPayment',e.target.value)} />
        </Field>
        <Field label="Status Fee AE">
          <Select value={form.statusFeeAE} onChange={e=>set('statusFeeAE',e.target.value)} options={['In Progress','Done Payment']} />
        </Field>
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <Btn variant="secondary" onClick={onClose}>Batal</Btn>
          <Btn variant="success" onClick={handleSave}>Simpan Pembayaran</Btn>
        </div>
      </div>
    </Modal>
  );
}
