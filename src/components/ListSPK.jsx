import React, { useState, useMemo } from 'react';
import { SPK_STATUS, SPK_COLOR, INV_STATUS, INV_COLOR } from '../constants';
import { fmtRp, fmtDate, diffDays, ageLabel, calcPajak, parseUploadedFile, exportSPK, exportInvoice, downloadTemplateSPK, downloadTemplateInvoice } from '../utils';
import { Badge, Btn, Empty, Modal, Input, Select, AutoField, SectionTitle, Grid, Textarea, ConfirmDialog, Toast } from './UI';
import ModalSPK from './ModalSPK';
import { ModalAddInvoice, ModalEditInvoice, ModalFaktur, ModalPayment } from './ModalInvoice';

export default function ListSPK({ spkList, onUpdate, currentUser, showToast }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [modal, setModal] = useState(null); // { type, spk, invoice }
  const [confirm, setConfirm] = useState(null);
  const [uploadPreview, setUploadPreview] = useState(null);

  const canEdit = (spk) => {
    if (currentUser.role === 'Admin') return true;
    if (currentUser.role === 'Sales') return spk.namaSales === currentUser.nama &&
      (spk.statusSPK === SPK_STATUS.DRAFT || spk.statusSPK === SPK_STATUS.MENUNGGU);
    if (currentUser.role === 'Finance') return spk.statusSPK !== SPK_STATUS.DIBATALKAN;
    return false;
  };
  const canAddInvoice = (spk) => {
    if (spk.statusSPK !== SPK_STATUS.AKTIF) return false;
    return currentUser.role === 'Admin' || currentUser.role === 'Finance';
  };
  const canInvoiceAction = () => currentUser.role === 'Admin' || currentUser.role === 'Finance';

  const filtered = useMemo(() => {
    let list = currentUser.role === 'Sales'
      ? spkList.filter(s => s.namaSales === currentUser.nama)
      : [...spkList];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s => s.namaClient?.toLowerCase().includes(q) || s.nomorSPK?.toLowerCase().includes(q) || s.namaSales?.toLowerCase().includes(q));
    }
    if (filterStatus) list = list.filter(s => s.statusSPK === filterStatus);
    return list;
  }, [spkList, currentUser, search, filterStatus]);

  // Handlers
  const saveSPK = (data, reason) => {
    onUpdate(prev => {
      const idx = prev.findIndex(s => s.id === data.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = data; return n; }
      return [...prev, data];
    }, { type: 'SPK', id: data.id, action: data.id === modal?.spk?.id ? 'Edit' : 'Create', reason });
    setModal(null);
    showToast('SPK berhasil disimpan');
  };

  const saveInvoice = (spk, invData, reason) => {
    onUpdate(prev => prev.map(s => s.id !== spk.id ? s : {
      ...s, invoices: invData.id && s.invoices.find(i => i.id === invData.id)
        ? s.invoices.map(i => i.id === invData.id ? invData : i)
        : [...(s.invoices || []), invData],
    }), { type: 'Invoice', id: invData.id, action: reason ? 'Edit' : 'Create', reason });
    setModal(null);
    showToast('Invoice berhasil disimpan');
  };

  const saveFaktur = (spk, inv, fakturData) => {
    onUpdate(prev => prev.map(s => s.id !== spk.id ? s : {
      ...s, invoices: s.invoices.map(i => i.id !== inv.id ? i : { ...i, faktur: fakturData, status: INV_STATUS.FAKTUR }),
    }));
    setModal(null);
    showToast('Faktur pajak berhasil dicatat');
  };

  const savePayment = (spk, inv, payData) => {
    onUpdate(prev => prev.map(s => s.id !== spk.id ? s : {
      ...s, invoices: s.invoices.map(i => i.id !== inv.id ? i : { ...i, payment: payData, status: INV_STATUS.DONE }),
    }));
    setModal(null);
    showToast('Pembayaran berhasil dikonfirmasi');
  };

  const deleteSPK = (spk) => {
    setConfirm({
      title: 'Hapus SPK Draft',
      message: `Yakin hapus SPK "${spk.namaClient}"? Aksi ini tidak dapat dibatalkan.`,
      dangerous: true,
      onConfirm: () => {
        onUpdate(prev => prev.filter(s => s.id !== spk.id));
        setConfirm(null);
        showToast('SPK berhasil dihapus');
      },
    });
  };

  // Upload handler
  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseUploadedFile(file);
      setUploadPreview({ rows, file: file.name });
    } catch (err) { showToast(String(err), 'error'); }
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!uploadPreview) return;
    let imported = 0;
    const newSpk = uploadPreview.rows.map(row => {
      const nama = row['Nama Client (*)'] || row['Nama Client'] || '';
      if (!nama) return null;
      imported++;
      return {
        id: Math.random().toString(36).slice(2),
        namaClient: nama,
        jenisClient: row['Jenis Client (*)'] || row['Jenis Client'] || '',
        namaPIC: row['Nama PIC (*)'] || row['Nama PIC'] || '',
        groupClient: row['Group Client'] || '',
        alamatClient: row['Alamat Client'] || '',
        namaSales: row['Nama Sales (*)'] || row['Nama Sales'] || (currentUser.role === 'Sales' ? currentUser.nama : ''),
        nomorSPK: row['Nomor SPK'] || '',
        judulSPK: row['Judul SPK'] || '',
        nominalSPK: Number(String(row['Nominal SPK'] || '0').replace(/\D/g, '')) || 0,
        jenisTagihan: row['Jenis Tagihan'] || '',
        rekeningPembayaran: row['Rekening Pembayaran'] || '',
        periodeSPK: row['Periode SPK'] || '',
        tglTerbitSPK: row['Tgl Terbit SPK'] || '',
        tglDiterimaSPK: row['Tgl Diterima SPK'] || '',
        deskripsiPenagihan: row['Deskripsi Perencanaan'] || '',
        statusSPK: row['Status SPK'] || SPK_STATUS.DRAFT,
        talents: [{ id: Math.random().toString(36).slice(2), nama: row['Nama Talent 1 (*)'] || row['Nama Talent 1'] || '', onboard: row['Tgl Onboard Talent 1 (*)'] || row['Tgl Onboard Talent 1'] || '', offboard: '' }],
        invoices: [],
      };
    }).filter(Boolean);
    onUpdate(prev => [...prev, ...newSpk]);
    setUploadPreview(null);
    showToast(`${imported} SPK berhasil diimport`);
  };

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 180 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari client, nomor SPK, sales..."
            style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: 8, padding: '7px 12px', color: '#F1F5F9', fontSize: 13, outline: 'none' }} />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          style={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, padding: '7px 12px', color: '#94A3B8', fontSize: 13, outline: 'none' }}>
          <option value="">Semua Status</option>
          {Object.values(SPK_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Export & Upload group */}
        <Btn variant="ghost" size="sm" onClick={() => exportSPK(filtered)}>⬇ Export SPK</Btn>
        <Btn variant="ghost" size="sm" onClick={() => exportInvoice(filtered)}>⬇ Export Invoice</Btn>
        <Btn variant="ghost" size="sm" onClick={downloadTemplateSPK}>📄 Template SPK</Btn>
        {canInvoiceAction() && <Btn variant="ghost" size="sm" onClick={downloadTemplateInvoice}>📄 Template Invoice</Btn>}
        <label style={{ cursor: 'pointer' }}>
          <Btn variant="outline" size="sm" onClick={() => {}}>⬆ Upload SPK</Btn>
          <input type="file" accept=".xlsx,.xls" onChange={handleUpload} style={{ display: 'none' }} />
        </label>

        {(currentUser.role === 'Admin' || currentUser.role === 'Sales') && (
          <Btn variant="primary" size="sm" onClick={() => setModal({ type: 'addSPK' })}>+ Tambah SPK</Btn>
        )}
      </div>

      {/* SPK List */}
      {filtered.length === 0 && <Empty icon="📋" text="Tidak ada SPK ditemukan" />}
      {filtered.map(spk => {
        const isExpanded = expandedId === spk.id;
        const isPending = spk.statusSPK === SPK_STATUS.DRAFT || spk.statusSPK === SPK_STATUS.MENUNGGU;
        const color = SPK_COLOR[spk.statusSPK] || '#64748B';
        const daysSinceDraft = isPending && spk.talents?.[0]?.onboard ? diffDays(spk.talents[0].onboard) : null;

        return (
          <div key={spk.id} className="fade-in" style={{
            background: '#1E293B', borderRadius: 12, marginBottom: 10,
            border: `1px solid ${isPending ? color + '44' : '#334155'}`,
            overflow: 'hidden',
          }}>
            {/* SPK header row */}
            <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
              onClick={() => setExpandedId(isExpanded ? null : spk.id)}>
              <span style={{ color: isExpanded ? '#F1F5F9' : '#64748B', fontSize: 14 }}>{isExpanded ? '▾' : '▸'}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{spk.namaClient}</span>
                  <Badge label={spk.statusSPK} color={color} />
                  {daysSinceDraft !== null && daysSinceDraft > 30 && (
                    <Badge label={`⚠ ${daysSinceDraft}h belum SPK`} color="#EAB308" />
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#64748B', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {spk.nomorSPK && <span>{spk.nomorSPK}</span>}
                  <span>{spk.namaSales}</span>
                  <span>{spk.talents?.map(t => t.nama).join(', ')}</span>
                  {spk.nominalSPK > 0 && <span style={{ color: '#3B82F6', fontWeight: 600 }}>{fmtRp(spk.nominalSPK)}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                {canEdit(spk) && <Btn size="sm" variant="ghost" onClick={() => setModal({ type: 'editSPK', spk })}>Edit</Btn>}
                {canAddInvoice(spk) && <Btn size="sm" variant="outline" onClick={() => setModal({ type: 'addInvoice', spk })}>+ Invoice</Btn>}
                {currentUser.role === 'Admin' && (spk.statusSPK === SPK_STATUS.DRAFT) && (
                  <Btn size="sm" variant="danger" onClick={() => deleteSPK(spk)}>Hapus</Btn>
                )}
              </div>
            </div>

            {/* Expanded: invoice list */}
            {isExpanded && (
              <div style={{ padding: '0 16px 16px', borderTop: '1px solid #334155' }}>
                {isPending && (
                  <div style={{ background: '#1A0F00', border: '1px solid #92400E', borderRadius: 8, padding: '8px 12px', margin: '12px 0', fontSize: 12, color: '#FCD34D' }}>
                    ⚠ Invoice tidak dapat dibuat — SPK belum berstatus Aktif.
                    {spk.deskripsiPenagihan && <div style={{ marginTop: 4, color: '#94A3B8' }}>{spk.deskripsiPenagihan}</div>}
                  </div>
                )}

                {/* SPK details */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 8, margin: '12px 0', fontSize: 12 }}>
                  {[
                    ['Judul', spk.judulSPK], ['Jenis Client', spk.jenisClient],
                    ['PIC', spk.namaPIC], ['Jenis Tagihan', spk.jenisTagihan],
                    ['Periode', spk.periodeSPK], ['Tgl Diterima', fmtDate(spk.tglDiterimaSPK)],
                    ['Rekening', spk.rekeningPembayaran],
                  ].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} style={{ background: '#0F172A', borderRadius: 6, padding: '6px 9px' }}>
                      <div style={{ color: '#475569', fontSize: 10, marginBottom: 2 }}>{k}</div>
                      <div style={{ color: '#94A3B8' }}>{v}</div>
                    </div>
                  ))}
                </div>

                {/* Invoices */}
                {(spk.invoices || []).length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Daftar Invoice</div>
                    {spk.invoices.map(inv => {
                      const p = calcPajak(inv.nominalDPP);
                      const age = diffDays(inv.deliveryDate);
                      const ic = INV_COLOR[inv.status] || '#64748B';
                      return (
                        <div key={inv.id} style={{ background: '#0F172A', borderRadius: 8, padding: '10px 12px', marginBottom: 8, border: `1px solid ${ic}33` }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                                <span style={{ fontWeight: 600, fontSize: 13 }}>{inv.nomorInvoice || `Termin ${inv.terminKe}`}</span>
                                <Badge label={inv.status} color={ic} />
                                {inv.top && <span style={{ fontSize: 11, color: '#64748B' }}>TOP {inv.top}</span>}
                              </div>
                              <div style={{ fontSize: 12, color: '#64748B', display: 'flex', gap: 10 }}>
                                <span>DPP {fmtRp(p.dpp)}</span>
                                <span>Total {fmtRp(p.total)}</span>
                                {age != null && <span style={{ color: age > 60 ? '#EF4444' : age > 30 ? '#F97316' : '#22C55E' }}>Piutang {ageLabel(age)}</span>}
                              </div>
                            </div>
                            {canInvoiceAction() && (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <Btn size="sm" variant="ghost" onClick={() => setModal({ type: 'editInvoice', spk, invoice: inv })}>Edit</Btn>
                                {inv.status === INV_STATUS.TERKIRIM && <Btn size="sm" variant="purple" onClick={() => setModal({ type: 'faktur', spk, invoice: inv })}>Faktur</Btn>}
                                {inv.status === INV_STATUS.FAKTUR && <Btn size="sm" variant="success" onClick={() => setModal({ type: 'payment', spk, invoice: inv })}>Payment</Btn>}
                              </div>
                            )}
                          </div>
                          {/* Faktur & payment summary */}
                          {inv.faktur && (
                            <div style={{ marginTop: 6, fontSize: 11, color: '#A855F7' }}>
                              Faktur: {inv.faktur.nomorFaktur} | {fmtDate(inv.faktur.tglFaktur)}
                            </div>
                          )}
                          {inv.payment && (
                            <div style={{ marginTop: 4, fontSize: 11, color: '#22C55E' }}>
                              Bayar: {fmtRp(inv.payment.nominalDiterima)} | {fmtDate(inv.payment.tglPayment)} | Fee AE: {inv.payment.statusFeeAE}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                {!isPending && (spk.invoices || []).length === 0 && (
                  <Empty icon="🧾" text="Belum ada invoice untuk SPK ini" />
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Upload preview modal */}
      {uploadPreview && (
        <Modal title={`Preview Import — ${uploadPreview.file}`} onClose={() => setUploadPreview(null)} width={700}>
          <div style={{ fontSize: 13, color: '#94A3B8', marginBottom: 12 }}>
            Ditemukan <strong style={{ color: '#F1F5F9' }}>{uploadPreview.rows.length} baris</strong> data. Tinjau sebelum konfirmasi import.
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 16 }}>
            {uploadPreview.rows.slice(0, 20).map((row, i) => {
              const nama = row['Nama Client (*)'] || row['Nama Client'] || '(kosong)';
              const sales = row['Nama Sales (*)'] || row['Nama Sales'] || '—';
              const status = row['Status SPK'] || 'Draft';
              const valid = !!nama && nama !== '(kosong)';
              return (
                <div key={i} style={{ background: valid ? '#0F172A' : '#3B0F0F', borderRadius: 7, padding: '7px 10px', marginBottom: 6, border: `1px solid ${valid ? '#1E293B' : '#7F1D1D'}`, fontSize: 12, display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ color: valid ? '#22C55E' : '#EF4444', fontWeight: 700 }}>{valid ? '✓' : '✗'}</span>
                  <span style={{ color: '#F1F5F9', fontWeight: 600 }}>{nama}</span>
                  <span style={{ color: '#64748B' }}>Sales: {sales}</span>
                  <span style={{ color: '#64748B' }}>Status: {status}</span>
                </div>
              );
            })}
            {uploadPreview.rows.length > 20 && <div style={{ color: '#475569', fontSize: 12, textAlign: 'center' }}>... dan {uploadPreview.rows.length - 20} baris lainnya</div>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Btn variant="ghost" onClick={() => setUploadPreview(null)}>Batal</Btn>
            <Btn variant="primary" onClick={confirmImport}>Konfirmasi Import ({uploadPreview.rows.length} baris)</Btn>
          </div>
        </Modal>
      )}

      {/* Modals */}
      {modal?.type === 'addSPK' && <ModalSPK onClose={() => setModal(null)} onSave={saveSPK} currentUser={currentUser} />}
      {modal?.type === 'editSPK' && <ModalSPK spk={modal.spk} onClose={() => setModal(null)} onSave={saveSPK} currentUser={currentUser} auditReason={true} />}
      {modal?.type === 'addInvoice' && <ModalAddInvoice spk={modal.spk} onClose={() => setModal(null)} onSave={(inv) => saveInvoice(modal.spk, inv)} />}
      {modal?.type === 'editInvoice' && <ModalEditInvoice spk={modal.spk} invoice={modal.invoice} onClose={() => setModal(null)} onSave={(inv, reason) => saveInvoice(modal.spk, inv, reason)} />}
      {modal?.type === 'faktur' && <ModalFaktur spk={modal.spk} invoice={modal.invoice} onClose={() => setModal(null)} onSave={(f) => saveFaktur(modal.spk, modal.invoice, f)} />}
      {modal?.type === 'payment' && <ModalPayment spk={modal.spk} invoice={modal.invoice} onClose={() => setModal(null)} onSave={(pay) => savePayment(modal.spk, modal.invoice, pay)} />}

      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
    </div>
  );
}
