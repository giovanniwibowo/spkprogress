import React, { useState } from 'react';
import { Modal, Btn, Badge, Alert, Input } from './UI';
import { INVOICE_STATUS, INVOICE_STATUS_COLOR, FAKTUR_STATUS_COLOR, ROLES, SKEMA } from '../constants';
import RupiahInput from './RupiahInput';
import TerminTab from './TerminTab';
import { formatRp, kasDiharapkan, kasInvoice, nilaiTagihan, pecahNilai, normalisasi, tanggalLokal, parseNominal, calcInvoice, diffDays, getAgingBucket, getAgingColor, getFakturStatus, addActivityLog, sanitizeString } from '../utils';
import { invoiceKosong, lengkapiInvoice, pasangInvoice } from '../invoice';
import { FEE_STATUS, hitungFee, kunciFee, labelNilai, loadFeeRules, statusFee } from '../feeAE';

// ── Invoice Modal ──────────────────────────────────────────────────────────────
function InvoiceModal({ invoice, termin, spk, spkData, user, onSave, onClose }) {
  const isEdit = !!invoice;
  const canEdit = !isEdit || invoice.status === INVOICE_STATUS.TERKIRIM ||
    (invoice.status === INVOICE_STATUS.FAKTUR_TERKIRIM && user.role === ROLES.ADMIN);

  const [form, setForm] = useState(isEdit ? { ...invoice } : invoiceKosong({
    nomorInvoice: termin?.nomorInvoice || '', termin: termin?.ke || (spk.invoices || []).length + 1, terminId: termin?.id || null,
    ...(termin ? pecahNilai(termin.dpp, spk) : { gaji: '' }),
  }));
  const gajiFee = spk.skemaTagihan === SKEMA.GAJI;
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});

  const calc = calcInvoice(form.dpp, form.gaji);
  const estimasiFee = (dpp) => hitungFee({ rules: loadFeeRules(), spkData, namaSales: spk.namaSales, namaClient: spk.namaClient, dpp, tanggal: tanggalLokal(), invoiceId: form.id });
  const fee = estimasiFee(form.dpp);
  const lebih = (spk.invoices || []).filter(i => i.id !== form.id).reduce((a, i) => a + nilaiTagihan(i), 0) + nilaiTagihan(form) - parseNominal(spk.nominalSPK);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setGaji = (v) => setForm(f => ({ ...f, gaji: v, dpp: Math.round(parseNominal(v) * spk.persenMfee / 100) }));

  const validate = () => {
    const e = {};
    if (!form.nomorInvoice.trim()) e.nomorInvoice = 'Wajib diisi';
    else if (spkData.some(s => (s.invoices || []).some(i => i.id !== form.id && normalisasi(i.nomorInvoice) === normalisasi(form.nomorInvoice)) ||
      (s.termins || []).some(t => t.id !== form.terminId && !t.invoiceId && normalisasi(t.nomorInvoice) === normalisasi(form.nomorInvoice)))) e.nomorInvoice = 'Nomor invoice sudah dipakai';
    if (isEdit && alasan.trim().length < 10) e.alasan = 'Isi alasan minimal 10 karakter';
    if (gajiFee && parseNominal(form.gaji) <= 0) e.gaji = 'Gaji harus lebih dari 0';
    else if (!form.dpp || parseNominal(form.dpp) <= 0) e.dpp = 'Nominal DPP harus lebih dari 0'; // [SEC-FIX] reject 0/negative
    if (!form.deliveryDate) e.deliveryDate = 'Wajib diisi';
    else if (form.deliveryDate > tanggalLokal()) e.deliveryDate = 'Tidak boleh di masa depan';
    if (!/^\d+$/.test(String(form.termin)) || Number(form.termin) < 1) e.termin = 'Isi angka mulai dari 1';
    if (!/^\d+$/.test(String(form.top))) e.top = 'Isi jumlah hari';
    else if (Number(form.top) > 365) e.top = 'Maksimal 365 hari';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const saved = lengkapiInvoice(form, spk, spkData, loadFeeRules());

    const ringkas = (i) => JSON.stringify({ nomorInvoice: i.nomorInvoice, termin: i.termin, top: i.top, dpp: i.dpp, ...(gajiFee ? { gaji: i.gaji } : {}), deliveryDate: i.deliveryDate, nomorResi: i.nomorResi || '' });
    const oldInv = invoice ? ringkas(invoice) : '';
    const newInv = ringkas(saved);
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
      actionType: isEdit ? 'UPDATE' : 'CREATE', kategori: 'Invoice',
      aksi: isEdit ? `Mengubah invoice ${saved.nomorInvoice}. Alasan: ${alasan}` : `Menambahkan invoice ${saved.nomorInvoice}`,
      oldValue: oldInv, newValue: newInv, referensiId: spk.id, referensiLabel: `${spk.namaClient} — ${spk.nomorSPK || 'Pre-SPK'}` });

    onSave(saved);
  };

  return (
    <Modal title={isEdit ? 'Edit Invoice' : 'Tambah Invoice'} onClose={onClose} size="md">
      <div className="space-y-3">
        {/* [SEC-FIX] Invoice can only be created for Aktif SPK */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Nomor Invoice" value={form.nomorInvoice} onChange={e => set('nomorInvoice', e.target.value)} required error={errors.nomorInvoice} disabled={!canEdit} />
          <Input label="Termin ke-" value={form.termin} onChange={e => set('termin', e.target.value)} type="number" error={errors.termin} disabled={!canEdit || Boolean(form.terminId)} />
          <Input label="TOP (hari)" value={form.top} onChange={e => set('top', e.target.value)} type="number" error={errors.top} disabled={!canEdit} />
          <Input label="Delivery Date" value={form.deliveryDate} onChange={e => set('deliveryDate', e.target.value)} type="date" required error={errors.deliveryDate} disabled={!canEdit} />
          <div className="sm:col-span-2">
            {gajiFee
              ? <RupiahInput label="Gaji (IDR)" value={form.gaji} onChange={setGaji} required error={errors.gaji || errors.dpp} disabled={!canEdit} />
              : <RupiahInput label="Nominal DPP (IDR)" value={form.dpp} onChange={v => set('dpp', v)} required error={errors.dpp} disabled={!canEdit || (!isEdit && Boolean(termin))} />}
          </div>
          <Input label="Nomor Resi" value={form.nomorResi || ''} onChange={e => set('nomorResi', e.target.value)} />
        </div>
        {gajiFee && <p className="text-xs text-gray-500">Sesuaikan gaji bila berbeda dari rencana. Management fee {String(spk.persenMfee).replace('.', ',')}% dihitung otomatis, dan nilai termin ikut berubah.</p>}
        {lebih > 0 && <Alert type="warning">Total nilai semua invoice sebelum PPN melebihi nominal SPK sebesar {formatRp(lebih)}. Cek lagi sebelum disimpan.</Alert>}
        {termin && termin.tanggalBAST > tanggalLokal() && <Alert type="warning">Tanggal BAST termin ini masih {termin.tanggalBAST}. Pastikan invoice memang dikirim lebih awal.</Alert>}
        {invoice?.faktur && <Alert type="warning">Faktur pajak sudah tercatat. Kalau DPP berubah, faktur pajaknya juga perlu dibetulkan.</Alert>}
        {isEdit && <Input label="Alasan Perubahan" value={alasan} onChange={e => setAlasan(e.target.value)} placeholder="Minimal 10 karakter" required error={errors.alasan} />}
        {/* Auto-calculated */}
        {parseNominal(form.dpp) > 0 && (
          <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
            {gajiFee && <div className="flex justify-between"><span className="text-gray-500">Gaji (tanpa pajak)</span><span className="font-medium">{formatRp(calc.gaji)}</span></div>}
            {gajiFee && <div className="flex justify-between"><span className="text-gray-500">Management fee ({String(spk.persenMfee).replace('.', ',')}%), dasar pajak</span><span className="font-medium">{formatRp(calc.dpp)}</span></div>}
            <div className="flex justify-between"><span className="text-gray-500">VAT (11%)</span><span className="font-medium">{formatRp(calc.vat)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">PPh 23 (2%)</span><span className="font-medium">{formatRp(calc.pph23)}</span></div>
            <div className="flex justify-between border-t pt-1"><span className="font-semibold">Total Invoice</span><span className="font-bold">{formatRp(calc.total)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Seharusnya diterima ({spk.jenisClient})</span><span className="font-medium">{formatRp(kasDiharapkan(form.dpp, spk.jenisClient, form.gaji))}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Fee AE {fee.ada ? `(estimasi, ${labelNilai(fee.detail.jenis, fee.detail.nilai)})` : ''}</span><span className="font-medium">{fee.ada ? formatRp(fee.fee) : `Tarif ${spk.namaSales} belum diatur`}</span></div>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={handleSave} disabled={!canEdit}>{isEdit ? 'Simpan' : 'Tambah Invoice'}</Btn>
      </div>
    </Modal>
  );
}

// ── Faktur Modal ───────────────────────────────────────────────────────────────
function FakturModal({ invoice, spk, user, isPengganti = false, onSave, onClose }) {
  const [nomor, setNomor] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});

  // [SEC-FIX] Validate tanggal pengganti >= tanggal faktur lama
  const validate = () => {
    const e = {};
    if (!nomor.trim()) e.nomor = 'Wajib diisi';
    if (!tanggal) e.tanggal = 'Wajib diisi';
    else if (tanggal > tanggalLokal()) e.tanggal = 'Tidak boleh di masa depan';
    if (isPengganti && invoice.faktur?.tanggalFaktur && tanggal < invoice.faktur.tanggalFaktur) {
      e.tanggal = 'Tanggal faktur pengganti tidak boleh lebih awal dari faktur sebelumnya';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const newFaktur = { nomorFaktur: sanitizeString(nomor), nominalFaktur: invoice.total, tanggalFaktur: tanggal, alasanPenggantian: sanitizeString(alasan) };
    let updated = { ...invoice };

    if (isPengganti) {
      const oldFaktur = { ...invoice.faktur };
      const fStatus = getFakturStatus(oldFaktur.tanggalFaktur, spk.namaClient);
      const historisEntry = { ...oldFaktur, tanggalExpired: fStatus?.tanggalExpired || '', alasanPenggantian: sanitizeString(alasan), tanggalDigantikan: new Date().toISOString(), digantikanOleh: sanitizeString(nomor) };
      updated = { ...invoice, faktur: newFaktur, fakturHistoris: [...(invoice.fakturHistoris || []), historisEntry], status: INVOICE_STATUS.FAKTUR_TERKIRIM };
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
        actionType: 'UPDATE', kategori: 'Faktur Pajak', aksi: `Membuat faktur pengganti ${sanitizeString(nomor)} menggantikan ${oldFaktur.nomorFaktur}`,
        oldValue: `${oldFaktur.nomorFaktur} (expired)`, newValue: sanitizeString(nomor),
        referensiId: invoice.id, referensiLabel: `${spk.namaClient} — ${invoice.nomorInvoice}` });
    } else {
      updated = { ...invoice, faktur: newFaktur, status: INVOICE_STATUS.FAKTUR_TERKIRIM };
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
        actionType: 'CREATE', kategori: 'Faktur Pajak', aksi: `Mencatat faktur ${sanitizeString(nomor)} pada invoice ${invoice.nomorInvoice}`,
        oldValue: '', newValue: sanitizeString(nomor),
        referensiId: invoice.id, referensiLabel: `${spk.namaClient} — ${invoice.nomorInvoice}` });
    }
    onSave(updated);
  };

  return (
    <Modal title={isPengganti ? 'Buat Faktur Pengganti' : 'Catat Faktur Pajak'} onClose={onClose} size="sm">
      <div className="space-y-3">
        {isPengganti && <Alert type="warning">Faktur aktif expired. Faktur lama akan disimpan di riwayat historis.</Alert>}
        <Input label="Nomor Faktur Baru" value={nomor} onChange={e => setNomor(e.target.value)} required error={errors.nomor} />
        <Input label="Tanggal Faktur Baru" value={tanggal} onChange={e => setTanggal(e.target.value)} type="date" required error={errors.tanggal} />
        {isPengganti && (
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Alasan Penggantian (opsional)</label>
            <textarea value={alasan} onChange={e => setAlasan(e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          </div>
        )}
        {tanggal && (() => { const fs = getFakturStatus(tanggal, spk.namaClient); return fs ? <div className={`text-xs px-2 py-1 rounded ${FAKTUR_STATUS_COLOR[fs.status]}`}>Masa berlaku: {fs.tanggalExpired} | Status: {fs.status} | Sisa: {fs.sisa} hari</div> : null; })()}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={handleSave}>{isPengganti ? 'Buat Faktur Pengganti' : 'Simpan Faktur'}</Btn>
      </div>
    </Modal>
  );
}

// ── Payment Modal ──────────────────────────────────────────────────────────────
function PaymentModal({ invoice, spk, spkData, user, onSave, onClose }) {
  const [nominal, setNominal] = useState(invoice.payment?.nominal ?? '');
  const seharusnya = kasInvoice(invoice, spk);
  const selisih = parseNominal(nominal) - seharusnya;
  const [tanggal, setTanggal] = useState(invoice.payment?.tanggal ?? '');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!nominal || parseNominal(nominal) <= 0) e.nominal = 'Nominal harus lebih dari 0'; // [SEC-FIX]
    if (!tanggal) e.tanggal = 'Wajib diisi';
    else if (tanggal > tanggalLokal()) e.tanggal = 'Tidak boleh di masa depan';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const dibayar = { ...invoice, status: INVOICE_STATUS.DONE, payment: { nominal: Math.round(parseNominal(nominal)), tanggal } };
    const updated = kunciFee(dibayar, spk, loadFeeRules(), spkData);
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
      actionType: 'UPDATE', kategori: 'Pembayaran', aksi: `Mencatat pembayaran ${formatRp(parseNominal(nominal))} untuk invoice ${invoice.nomorInvoice}`,
      oldValue: invoice.status, newValue: 'Done Payment',
      referensiId: invoice.id, referensiLabel: `${spk.namaClient} — ${invoice.nomorInvoice}` });
    onSave(updated);
  };

  return (
    <Modal title="Catat Penerimaan Pembayaran" onClose={onClose} size="sm">
      <div className="space-y-3">
        <div className="bg-blue-50 rounded-lg p-3 text-sm"><span className="text-gray-500">Total Invoice: </span><span className="font-bold text-blue-700">{formatRp(invoice.total)}</span><div><span className="text-gray-500">Seharusnya diterima ({spk.jenisClient}): </span><span className="font-bold text-blue-700">{formatRp(seharusnya)}</span></div></div>
        <RupiahInput label="Nominal Diterima (IDR)" value={nominal} onChange={setNominal} required error={errors.nominal} />
        {parseNominal(nominal) > 0 && Math.abs(selisih) > 1 && <Alert type="warning">Nominal {selisih > 0 ? 'lebih' : 'kurang'} {formatRp(Math.abs(selisih))} dari yang seharusnya diterima. Cek lagi sebelum disimpan.</Alert>}
        <Input label="Tanggal Payment" value={tanggal} onChange={e => setTanggal(e.target.value)} type="date" required error={errors.tanggal} />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn variant="success" onClick={handleSave}>Simpan Payment</Btn>
      </div>
    </Modal>
  );
}

// ── Main ModalDetail ───────────────────────────────────────────────────────────
export default function ModalDetail({ spk, spkData = [], user, tabAwal = 'info', onSave, onClose }) {
  const [activeTab, setActiveTab] = useState(tabAwal);
  const [kirimTermin, setKirimTermin] = useState(null);
  const [showInvModal, setShowInvModal] = useState(false);
  const [editInv, setEditInv] = useState(null);
  const [showFakturModal, setShowFakturModal] = useState(null); // { invoice, isPengganti }
  const [showPayModal, setShowPayModal] = useState(null);

  const canManageInvoice = [ROLES.ADMIN, ROLES.FINANCE].includes(user.role);
  const canCreateInvoice = canManageInvoice && spk.status === 'Aktif'; // [SEC-FIX] gate

  const updateInvoice = (updated) => {
    onSave(pasangInvoice(spk, updated));
    setShowInvModal(false); setEditInv(null); setShowFakturModal(null); setShowPayModal(null);
  };

  const addNewInvoice = (inv) => {
    onSave(pasangInvoice(spk, inv));
    setShowInvModal(false); setKirimTermin(null);
  };

  const TABS = [
    { id: 'info', label: 'Info SPK' },
    { id: 'termin', label: `Termin (${(spk.termins || []).length})` },
    { id: 'invoice', label: `Invoice (${(spk.invoices || []).length})` },
  ];

  return (
    <Modal title={`Detail SPK — ${spk.namaClient}`} onClose={onClose} size="xl">
      {/* Tabs */}
      <div className="flex gap-1 border-b mb-4 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-3 sm:px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === t.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="sm:max-h-[65vh] sm:overflow-y-auto">
        {/* Info Tab */}
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {[['Nama Client', spk.namaClient], ['Jenis Client', spk.jenisClient], ['Nama PIC', spk.namaPIC], ['Nama Sales', spk.namaSales], ['Nomor SPK', spk.nomorSPK || '-'], ['Judul SPK', spk.judulSPK || '-'], ['Nominal SPK', spk.nominalSPK ? formatRp(parseNominal(spk.nominalSPK)) : '-'], ['Jenis Tagihan', spk.jenisTagihan || '-'], ['Skema Tagihan', spk.skemaTagihan === SKEMA.GAJI ? `${SKEMA.GAJI} ${String(spk.persenMfee).replace('.', ',')}%` : SKEMA.PENUH], ['Tanggal Diterima', spk.tanggalDiterima || '-'], ['Status', spk.status]].map(([k, v]) => (
              <div key={k} className="flex gap-2 py-1 border-b border-gray-50">
                <span className="text-gray-500 w-28 sm:w-36 shrink-0">{k}</span>
                <span className="font-medium text-gray-700 min-w-0 [overflow-wrap:anywhere]">{v}</span>
              </div>
            ))}
            <div className="sm:col-span-2 mt-2">
              <p className="text-gray-400 text-xs mb-1">Talent</p>
              {(spk.talents || []).map(t => (
                <div key={t.id} className="text-sm text-gray-700">{t.nama} — onboard: {t.onboard || '-'}{t.offboard ? ` | offboard: ${t.offboard}` : ''}</div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'termin' && <TerminTab spk={spk} spkData={spkData} user={user} onSave={onSave} onKirim={(t) => { setKirimTermin(t); setShowInvModal(true); }} />}

        {/* Invoice Tab */}
        {activeTab === 'invoice' && (
          <div className="space-y-4">
            {/* [SEC-FIX] Show why invoice creation is disabled */}
            {canManageInvoice && spk.status !== 'Aktif' && (
              <Alert type="warning">Invoice hanya dapat dibuat jika status SPK adalah <strong>Aktif</strong>. Status saat ini: <strong>{spk.status}</strong>.</Alert>
            )}

            {canManageInvoice && spk.status === 'Aktif' && (spk.termins || []).length > 0 && spk.termins.some(t => !t.invoiceId) && (
              <Alert type="info">Invoice baru dibuat dari tab Termin, setelah tanggal BAST diisi.</Alert>
            )}
            {canManageInvoice && (spk.termins || []).length === 0 && (
              <div className="flex justify-end">
                <Btn size="sm" onClick={() => setShowInvModal(true)} disabled={!canCreateInvoice}>
                  + Tambah Invoice
                </Btn>
              </div>
            )}

            {(spk.invoices || []).length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">Belum ada invoice</div>
            )}

            {(spk.invoices || []).map(inv => {
              const aging = diffDays(inv.deliveryDate);
              const fakturInfo = inv.faktur ? getFakturStatus(inv.faktur.tanggalFaktur, spk.namaClient) : null;
              const isExpired = fakturInfo?.status === 'Expired';

              return (
                <div key={inv.id} className="border border-gray-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 [overflow-wrap:anywhere]">{inv.nomorInvoice} <span className="text-gray-400 text-xs">Termin {inv.termin}</span></p>
                      <Badge label={inv.status} className={`mt-1 ${INVOICE_STATUS_COLOR[inv.status]}`} />
                    </div>
                    <div className="sm:text-right sm:shrink-0 sm:max-w-[50%]">
                      <p className="font-bold text-gray-800">{formatRp(inv.total)}</p>
                      <p className="text-xs text-gray-400">{parseNominal(inv.gaji) > 0 ? `Gaji: ${formatRp(inv.gaji)} | Fee: ${formatRp(inv.dpp)}` : `DPP: ${formatRp(inv.dpp)}`}</p>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 grid grid-cols-2 gap-1">
                    <span>Delivery: {inv.deliveryDate || '-'}</span>
                    <span>TOP: {inv.top} hari</span>
                    <span className={getAgingColor(aging)}>Umur piutang: {aging !== null ? `${aging} hari (${getAgingBucket(aging)})` : '-'}</span>
                    <span>VAT: {formatRp(inv.vat)} | PPh23: {formatRp(inv.pph23)}</span>
                  </div>

                  {/* Faktur info */}
                  {inv.faktur && (
                    <div className={`rounded-lg p-2 text-xs ${isExpired ? 'bg-red-50 border border-red-200' : 'bg-purple-50'}`}>
                      <span className="font-semibold text-purple-700">Faktur: {inv.faktur.nomorFaktur}</span>
                      <span className="ml-2 text-gray-500">({inv.faktur.tanggalFaktur})</span>
                      {fakturInfo && <span className={`ml-2 px-1.5 py-0.5 rounded ${FAKTUR_STATUS_COLOR[fakturInfo.status]}`}>{fakturInfo.status} | Sisa: {fakturInfo.sisa} hari</span>}
                    </div>
                  )}

                  {/* fakturHistoris */}
                  {(inv.fakturHistoris || []).length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-gray-500 hover:text-gray-700">Riwayat Faktur Sebelumnya ({inv.fakturHistoris.length})</summary>
                      <div className="mt-2 space-y-1 pl-2 border-l-2 border-gray-200">
                        {inv.fakturHistoris.map((h, i) => (
                          <div key={i} className="text-gray-500">
                            {h.nomorFaktur} | {h.tanggalFaktur} | Expired: {h.tanggalExpired} | Digantikan: {h.tanggalDigantikan ? tanggalLokal(new Date(h.tanggalDigantikan)) : '-'} → {h.digantikanOleh}
                            {h.alasanPenggantian && <span className="ml-1 italic">"{h.alasanPenggantian}"</span>}
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Payment info */}
                  {inv.payment && inv.status !== INVOICE_STATUS.DONE && <div className="bg-yellow-50 text-yellow-800 rounded-lg p-2 text-xs">Pembayaran {formatRp(inv.payment.nominal)} ({inv.payment.tanggal}) sedang dikoreksi. Klik Catat Pembayaran untuk menyimpan ulang.</div>}
                  {inv.payment && inv.status === INVOICE_STATUS.DONE && (
                    <div className="bg-green-50 rounded-lg p-2 text-xs">
                      <span className="font-semibold text-green-700">Terbayar: {formatRp(inv.payment.nominal)}</span>
                      <span className="ml-2 text-gray-500">({inv.payment.tanggal})</span>
                      {(user.role !== ROLES.SALES || [FEE_STATUS.BELUM_DIBAYAR, FEE_STATUS.DIBAYAR].includes(statusFee(inv))) && <span className="ml-2 text-gray-400">Fee AE: {formatRp(inv.feeAE)} — {statusFee(inv)}</span>}
                    </div>
                  )}

                  {/* Action buttons */}
                  {canManageInvoice && (
                    <div className="flex gap-2 flex-wrap">
                      {inv.status === INVOICE_STATUS.TERKIRIM && (
                        <>
                          <Btn size="sm" variant="secondary" onClick={() => { setEditInv(inv); setShowInvModal(true); }}>Edit</Btn>
                          <Btn size="sm" variant="warning" onClick={() => setShowFakturModal({ invoice: inv, isPengganti: false })}>Catat Faktur</Btn>
                        </>
                      )}
                      {inv.status === INVOICE_STATUS.FAKTUR_TERKIRIM && user.role === ROLES.ADMIN && (
                        <Btn size="sm" variant="secondary" onClick={() => { setEditInv(inv); setShowInvModal(true); }}>Edit</Btn>
                      )}
                      {/* [SEC-FIX] Faktur pengganti only when truly expired */}
                      {inv.status === INVOICE_STATUS.FAKTUR_TERKIRIM && isExpired && (
                        <Btn size="sm" variant="danger" onClick={() => setShowFakturModal({ invoice: inv, isPengganti: true })}>Buat Faktur Pengganti</Btn>
                      )}
                      {inv.status === INVOICE_STATUS.FAKTUR_TERKIRIM && (
                        <Btn size="sm" variant="success" onClick={() => setShowPayModal(inv)}>Catat Pembayaran</Btn>
                      )}
                      {/* [SEC-FIX] Admin unlock Done Payment */}
                      {inv.status === INVOICE_STATUS.DONE && user.role === ROLES.ADMIN && (
                        <Btn size="sm" variant="ghost" onClick={() => { if (window.confirm('Buka kunci invoice Done Payment? Tindakan ini akan dicatat di Activity Log.')) { const updated = { ...inv, status: INVOICE_STATUS.FAKTUR_TERKIRIM }; addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'UPDATE', kategori: 'Invoice', aksi: `Admin membuka kunci invoice Done Payment ${inv.nomorInvoice}`, oldValue: 'Done Payment', newValue: 'Faktur Terkirim', referensiId: inv.id, referensiLabel: `${spk.namaClient} — ${inv.nomorInvoice}` }); updateInvoice(updated); } }}>Buka Kunci (Admin)</Btn>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showInvModal && (
        <InvoiceModal
          invoice={editInv}
          termin={kirimTermin}
          spk={spk}
          spkData={spkData}
          user={user}
          onSave={editInv ? updateInvoice : addNewInvoice}
          onClose={() => { setShowInvModal(false); setEditInv(null); setKirimTermin(null); }}
        />
      )}

      {showFakturModal && (
        <FakturModal
          invoice={showFakturModal.invoice}
          spk={spk}
          user={user}
          isPengganti={showFakturModal.isPengganti}
          onSave={updateInvoice}
          onClose={() => setShowFakturModal(null)}
        />
      )}

      {showPayModal && (
        <PaymentModal
          invoice={showPayModal}
          spk={spk}
          spkData={spkData}
          user={user}
          onSave={updateInvoice}
          onClose={() => setShowPayModal(null)}
        />
      )}
    </Modal>
  );
}
