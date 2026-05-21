import React, { useState } from 'react';
import { Modal, Btn, Tooltip, FakturExpiryBadge, AtRiskBadge, BillingStatusBadge } from './UI';
import { InvoiceFormModal, FakturModal, PaymentModal } from './ModalInvoice';
import BillingPlanModal from './BillingPlanModal';
import { formatRupiah, diffDays, getAgingColor, getAgingBucket, getBillingAtRisk, getFakturExpiryLabel, addActivityLog } from '../utils';
import { SPK_STATUS_COLOR, INVOICE_STATUS_COLOR } from '../constants';

const TABS = ['Invoice', 'Billing Plan', 'Info SPK', 'Audit Trail'];

export default function ModalDetail({ spk, onClose, onUpdate, currentUser }) {
  const [tab, setTab]               = useState('Invoice');
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [editInvoice, setEditInvoice]       = useState(null);
  const [fakturModal, setFakturModal]       = useState(null);
  const [penggantiModal, setPenggantiModal] = useState(null);
  const [paymentModal, setPaymentModal]     = useState(null);
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [expandedHistoris, setExpandedHistoris] = useState({});

  const canFinance = currentUser?.role === 'Finance' || currentUser?.role === 'Admin';
  const isAktif    = spk.status === 'Aktif';
  const sessionId  = currentUser?.sessionId || '';

  function logAction(params) {
    addActivityLog({ ...params, userId: currentUser.id, userName: currentUser.nama, userRole: currentUser.role, sessionId });
  }

  // ── Invoice handlers ────────────────────────────────────────────────────────
  function saveInvoice(inv) {
    const existing = spk.invoices || [];
    const isEdit   = existing.some(i => i.id === inv.id);
    const updated  = isEdit ? existing.map(i => i.id === inv.id ? inv : i) : [...existing, inv];
    const bp = (spk.billingPlan || []).map(entry => {
      if (entry.termin === inv.termin && entry.status !== 'Invoice Dibuat')
        return { ...entry, status: 'Invoice Dibuat', invoiceId: inv.id };
      return entry;
    });
    logAction({
      actionType: isEdit ? 'UPDATE' : 'CREATE', kategori: 'Invoice',
      aksi: isEdit ? `Mengedit invoice ${inv.nomorInvoice}` : `Menambahkan invoice ${inv.nomorInvoice}`,
      oldValue: isEdit ? `Invoice ${inv.nomorInvoice}` : '',
      newValue: `${inv.nomorInvoice} — DPP ${formatRupiah(inv.dpp)}`,
      referensiId: inv.id, referensiLabel: `${spk.namaClient} — ${spk.nomorSPK}`,
    });
    onUpdate({ ...spk, invoices: updated, billingPlan: bp });
    setShowAddInvoice(false); setEditInvoice(null);
  }

  function saveFaktur(fakturData) {
    const updated = (spk.invoices || []).map(inv =>
      inv.id === fakturModal.id ? { ...inv, faktur: fakturData, status: 'Faktur Terkirim' } : inv
    );
    logAction({
      actionType: 'CREATE', kategori: 'Faktur Pajak',
      aksi: `Mencatat faktur ${fakturData.nomorFaktur} untuk invoice ${fakturModal.nomorInvoice}`,
      oldValue: '', newValue: `${fakturData.nomorFaktur} — tgl ${fakturData.tanggalFaktur}`,
      referensiId: fakturModal.id, referensiLabel: `${spk.namaClient} — ${fakturModal.nomorInvoice}`,
    });
    onUpdate({ ...spk, invoices: updated });
    setFakturModal(null);
  }

  function saveFakturPengganti(fakturData) {
    const targetInv = penggantiModal;
    const updated = (spk.invoices || []).map(inv => {
      if (inv.id !== targetInv.id) return inv;
      const histEntry = {
        ...inv.faktur,
        tanggalExpired: (() => { const d = new Date(inv.faktur.tanggalFaktur + 'T00:00:00'); const nm = d.getMonth()+1; return new Date(nm>11?d.getFullYear()+1:d.getFullYear(), nm>11?0:nm, 10).toISOString().slice(0,10); })(),
        alasanPenggantian: fakturData.alasanPenggantian || '',
        tanggalDigantikan: new Date().toISOString(),
        digantikanOleh: fakturData.nomorFaktur,
      };
      return {
        ...inv,
        faktur: { nomorFaktur: fakturData.nomorFaktur, nominalFaktur: inv.totalInvoice, tanggalFaktur: fakturData.tanggalFaktur, bulanFaktur: fakturData.bulanFaktur, tahunFaktur: fakturData.tahunFaktur },
        fakturHistoris: [...(inv.fakturHistoris || []), histEntry],
        status: 'Faktur Terkirim',
      };
    });
    logAction({
      actionType: 'UPDATE', kategori: 'Faktur Pajak',
      aksi: `Membuat faktur pengganti ${fakturData.nomorFaktur} menggantikan ${targetInv.faktur.nomorFaktur}`,
      oldValue: `${targetInv.faktur.nomorFaktur} (expired)`,
      newValue: `${fakturData.nomorFaktur} — tgl ${fakturData.tanggalFaktur}`,
      referensiId: targetInv.id, referensiLabel: `${spk.namaClient} — ${targetInv.nomorInvoice}`,
    });
    onUpdate({ ...spk, invoices: updated });
    setPenggantiModal(null);
  }

  function savePayment(payData) {
    const updated = (spk.invoices || []).map(inv =>
      inv.id === paymentModal.id ? { ...inv, payment: payData, status: 'Done Payment' } : inv
    );
    logAction({
      actionType: 'CREATE', kategori: 'Pembayaran',
      aksi: `Mencatat pembayaran ${formatRupiah(payData.nominalDiterima)} untuk invoice ${paymentModal.nomorInvoice}`,
      oldValue: 'Belum bayar', newValue: `${formatRupiah(payData.nominalDiterima)} — tgl ${payData.tanggalPayment}`,
      referensiId: paymentModal.id, referensiLabel: `${spk.namaClient} — ${paymentModal.nomorInvoice}`,
    });
    onUpdate({ ...spk, invoices: updated });
    setPaymentModal(null);
  }

  function saveBillingPlan(entries) {
    onUpdate({ ...spk, billingPlan: entries });
    setShowBillingModal(false);
  }

  return (
    <>
      <Modal title={
        <span className="flex items-center gap-2">
          {spk.namaClient}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${SPK_STATUS_COLOR[spk.status]}`}>{spk.status}</span>
        </span>
      } onClose={onClose} size="xl">
        <div className="space-y-4">
          {/* Header info */}
          <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-3 gap-3 text-sm">
            <div><span className="text-gray-500">Nomor SPK: </span><strong>{spk.nomorSPK||'-'}</strong></div>
            <div><span className="text-gray-500">Sales: </span><strong>{spk.namaSales}</strong></div>
            <div><span className="text-gray-500">Nominal: </span><strong>{formatRupiah(spk.nominalSPK)}</strong></div>
            <div><span className="text-gray-500">Talents: </span><strong>{(spk.talents||[]).map(t=>t.nama).join(', ')}</strong></div>
            <div><span className="text-gray-500">Periode: </span><strong>{spk.periodeStart} – {spk.periodeEnd}</strong></div>
            <div><span className="text-gray-500">Tagihan: </span><strong>{spk.jenisPembayaran||'-'}</strong></div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-gray-200">
            {TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab===t?'border-blue-500 text-blue-700':'border-transparent text-gray-500 hover:text-gray-700'}`}>
                {t}
                {t==='Billing Plan' && (spk.billingPlan||[]).length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-800 text-xs px-1.5 py-0.5 rounded-full">{spk.billingPlan.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* ── Tab Invoice ─────────────────────────────────────────────────── */}
          {tab === 'Invoice' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-gray-700">Daftar Invoice</h4>
                {canFinance && (
                  <Tooltip text={!isAktif ? 'SPK harus Aktif' : ''}>
                    <Btn variant="primary" size="sm" onClick={() => setShowAddInvoice(true)} disabled={!isAktif}>+ Tambah Invoice</Btn>
                  </Tooltip>
                )}
              </div>

              {(spk.invoices||[]).length === 0
                ? <p className="text-sm text-gray-400 text-center py-6">Belum ada invoice</p>
                : (spk.invoices||[]).map(inv => {
                    const aging      = inv.deliveryDate ? diffDays(inv.deliveryDate) : null;
                    const expiryInfo = inv.faktur?.tanggalFaktur ? getFakturExpiryLabel(inv.faktur.tanggalFaktur) : null;
                    const isExpired  = expiryInfo?.urgency === 'EXPIRED';
                    const bpEntry    = (spk.billingPlan||[]).find(b => b.invoiceId === inv.id);
                    const risk       = bpEntry ? getBillingAtRisk(bpEntry) : null;
                    const historis   = inv.fakturHistoris || [];
                    const showHist   = expandedHistoris[inv.id];

                    return (
                      <div key={inv.id} className="border border-gray-200 rounded-xl p-4">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <span className="font-semibold text-gray-800">{inv.nomorInvoice}</span>
                            <span className="ml-2 text-xs text-gray-500">Termin {inv.termin}</span>
                            {risk && <span className="ml-2"><AtRiskBadge phase={risk.phase} daysLate={risk.daysLate} /></span>}
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${INVOICE_STATUS_COLOR[inv.status]}`}>{inv.status}</span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs text-gray-600 mb-3">
                          <div>DPP: <strong>{formatRupiah(inv.dpp)}</strong></div>
                          <div>Total: <strong>{formatRupiah(inv.totalInvoice)}</strong></div>
                          <div className={aging!==null?getAgingColor(aging):''}>
                            Umur: <strong>{aging!==null?`${aging} hari (${getAgingBucket(aging)})`:'-'}</strong>
                          </div>
                          <div>Delivery: <strong>{inv.deliveryDate||'-'}</strong></div>
                          <div>TOP: <strong>{inv.top} hari</strong></div>
                          {inv.nomorResi && <div>Resi: <strong>{inv.nomorResi}</strong></div>}
                        </div>

                        {/* Faktur aktif */}
                        {inv.faktur && (
                          <div className={`rounded-lg p-3 text-xs mb-2 space-y-1 ${isExpired?'bg-red-50 border border-red-200':'bg-purple-50'}`}>
                            <p className={`font-semibold ${isExpired?'text-red-700':'text-purple-800'}`}>
                              Faktur Pajak {isExpired && '⛔ EXPIRED'}
                            </p>
                            <p>No: <strong>{inv.faktur.nomorFaktur}</strong> · Tgl: <strong>{inv.faktur.tanggalFaktur}</strong></p>
                            <FakturExpiryBadge expiryInfo={expiryInfo} />
                          </div>
                        )}

                        {/* Historis faktur */}
                        {historis.length > 0 && (
                          <div className="mb-2">
                            <button onClick={() => setExpandedHistoris(h=>({...h,[inv.id]:!h[inv.id]}))}
                              className="text-xs text-blue-600 hover:underline">
                              {showHist ? '▲ Sembunyikan' : `▼ Riwayat Faktur (${historis.length} faktur lama)`}
                            </button>
                            {showHist && (
                              <div className="mt-2 space-y-1">
                                {historis.map((h, i) => (
                                  <div key={i} className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-xs text-gray-600">
                                    <p>No: <strong>{h.nomorFaktur}</strong> · Tgl: {h.tanggalFaktur} · Expired: {h.tanggalExpired}</p>
                                    <p>Digantikan: {new Date(h.tanggalDigantikan).toLocaleString('id-ID')} → oleh {h.digantikanOleh}</p>
                                    {h.alasanPenggantian && <p>Alasan: {h.alasanPenggantian}</p>}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Payment */}
                        {inv.payment && (
                          <div className="bg-green-50 rounded-lg p-3 text-xs mb-3">
                            <p className="font-semibold text-green-800 mb-1">Pembayaran Diterima</p>
                            <p>Nominal: <strong>{formatRupiah(inv.payment.nominalDiterima)}</strong> · Tgl: <strong>{inv.payment.tanggalPayment}</strong></p>
                            <p>Fee AE: <strong>{formatRupiah(inv.payment.feeAE)}</strong> · Status: <strong>{inv.payment.statusFeeAE}</strong></p>
                          </div>
                        )}

                        {/* Actions */}
                        {canFinance && (
                          <div className="flex gap-2 flex-wrap">
                            {inv.status === 'Terkirim' && (
                              <>
                                <Btn variant="outline" size="sm" onClick={() => setEditInvoice(inv)}>Edit Invoice</Btn>
                                <Btn variant="outline" size="sm" onClick={() => setFakturModal(inv)}>+ Faktur Pajak</Btn>
                              </>
                            )}
                            {inv.status === 'Faktur Terkirim' && (
                              <>
                                {isExpired && (
                                  <Btn variant="danger" size="sm" onClick={() => setPenggantiModal(inv)}>🔄 Buat Faktur Pengganti</Btn>
                                )}
                                {!inv.payment && (
                                  <Btn variant="success" size="sm" onClick={() => setPaymentModal(inv)}>+ Catat Pembayaran</Btn>
                                )}
                                <Btn variant="outline" size="sm" onClick={() => setFakturModal(inv)}>Edit Faktur</Btn>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
              }
            </div>
          )}

          {/* ── Tab Billing Plan ─────────────────────────────────────────────── */}
          {tab === 'Billing Plan' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-gray-700">Perencanaan Penagihan</h4>
                {canFinance && (
                  <Tooltip text={!isAktif ? 'SPK harus Aktif' : ''}>
                    <Btn variant="primary" size="sm" onClick={() => setShowBillingModal(true)} disabled={!isAktif}>Kelola Billing Plan</Btn>
                  </Tooltip>
                )}
              </div>
              {!isAktif && <p className="text-xs text-yellow-700 bg-yellow-50 rounded-lg px-3 py-2">ℹ️ Billing Plan hanya dapat dibuat untuk SPK Aktif.</p>}
              {(spk.billingPlan||[]).length === 0
                ? <p className="text-sm text-gray-400 text-center py-6">Belum ada rencana penagihan</p>
                : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-gray-50 text-gray-600 text-xs">
                        <th className="px-3 py-2 text-left">Termin</th>
                        <th className="px-3 py-2 text-left">Estimasi Kirim</th>
                        <th className="px-3 py-2 text-left">Est. Nominal</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-left">At-Risk</th>
                        <th className="px-3 py-2 text-left">Keterangan</th>
                      </tr></thead>
                      <tbody>
                        {(spk.billingPlan||[]).map(entry => {
                          const risk = getBillingAtRisk(entry);
                          return (
                            <tr key={entry.id} className="border-t border-gray-100 hover:bg-gray-50">
                              <td className="px-3 py-2 font-medium">Termin {entry.termin}</td>
                              <td className="px-3 py-2">{entry.estimasiTanggal||'-'}</td>
                              <td className="px-3 py-2">{entry.estimasiNominal?formatRupiah(entry.estimasiNominal):'-'}</td>
                              <td className="px-3 py-2"><BillingStatusBadge status={entry.status} /></td>
                              <td className="px-3 py-2">{risk?<AtRiskBadge phase={risk.phase} daysLate={risk.daysLate}/>:<span className="text-xs text-gray-400">On Schedule</span>}</td>
                              <td className="px-3 py-2 text-gray-500 text-xs">{entry.keterangan||'-'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          )}

          {/* ── Tab Info SPK ─────────────────────────────────────────────────── */}
          {tab === 'Info SPK' && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Nomor SPK',spk.nomorSPK],['Judul SPK',spk.judulSPK],
                ['Nama Client',spk.namaClient],['Jenis Client',spk.jenisClient],
                ['Nama PIC',spk.namaPIC],['Group Client',spk.groupClient],
                ['Nama Sales',spk.namaSales],['Rekening',spk.rekening],
                ['Jenis Tagihan',spk.jenisPembayaran],['Tgl Terbit SPK',spk.tanggalTerbit],
                ['Tgl Diterima',spk.tanggalDiterima],[`Periode`,`${spk.periodeStart} – ${spk.periodeEnd}`],
                ['Nominal SPK',formatRupiah(spk.nominalSPK)],
              ].map(([k,v])=>(
                <div key={k} className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-500">{k}</p>
                  <p className="font-medium text-gray-800">{v||'-'}</p>
                </div>
              ))}
              <div className="col-span-2 bg-gray-50 rounded-lg px-3 py-2">
                <p className="text-xs text-gray-500">Talent</p>
                <p className="font-medium text-gray-800">{(spk.talents||[]).map(t=>`${t.nama} (onboard: ${t.onboard}${t.offboard?', offboard: '+t.offboard:''})`).join(' • ')}</p>
              </div>
            </div>
          )}

          {/* ── Tab Audit Trail ──────────────────────────────────────────────── */}
          {tab === 'Audit Trail' && (
            <div>
              {(spk.auditTrail||[]).length === 0
                ? <p className="text-sm text-gray-400 text-center py-6">Belum ada riwayat perubahan</p>
                : [...(spk.auditTrail||[])].reverse().map((entry,i) => (
                    <div key={i} className="bg-gray-50 rounded-lg px-3 py-2 text-xs mb-1">
                      <span className="font-medium text-gray-700">{entry.user}</span>
                      <span className="text-gray-400 ml-2">{entry.timestamp}</span>
                      <p className="mt-0.5 text-gray-600">{entry.action}: {entry.detail}</p>
                    </div>
                  ))
              }
            </div>
          )}
        </div>
      </Modal>

      {showAddInvoice && <InvoiceFormModal spk={spk} onClose={()=>setShowAddInvoice(false)} onSave={saveInvoice} />}
      {editInvoice   && <InvoiceFormModal spk={spk} invoice={editInvoice} onClose={()=>setEditInvoice(null)} onSave={saveInvoice} />}
      {fakturModal   && <FakturModal invoice={fakturModal} onClose={()=>setFakturModal(null)} onSave={saveFaktur} />}
      {penggantiModal && <FakturModal invoice={penggantiModal} isPengganti onClose={()=>setPenggantiModal(null)} onSave={saveFakturPengganti} />}
      {paymentModal  && <PaymentModal invoice={paymentModal} onClose={()=>setPaymentModal(null)} onSave={savePayment} />}
      {showBillingModal && <BillingPlanModal spk={spk} onClose={()=>setShowBillingModal(false)} onSave={saveBillingPlan} />}
    </>
  );
}
