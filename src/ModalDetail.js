import React, { useState } from 'react';
import { Modal, ModalHeader, Btn, Badge, SectionTitle, InfoRow } from './ui';
import { fmt, fmtDate, daysDiff, ageLabel, ageColor, calcPajak, calcFeeAE, STATUS } from './data';
import { ModalInvoice, ModalFaktur, ModalPayment } from './ModalInvoice';

function TerminCard({ spk, termin, onUpdate }) {
  const [sub, setSub] = useState(null); // 'invoice' | 'faktur' | 'payment'
  const p = calcPajak(termin.nominalDPP);
  const feeAE = calcFeeAE(termin.nominalDPP, p.pph23);

  const canInvoice = termin.status === STATUS.DRAFT;
  const canFaktur = termin.status === STATUS.TERKIRIM;
  const canPayment = termin.status === STATUS.FAKTUR;

  const umurPiutang = termin.invoice?.deliveryDate ? daysDiff(termin.invoice.deliveryDate) : null;
  const umurFaktur = termin.faktur?.tglFaktur ? daysDiff(termin.faktur.tglFaktur) : null;
  const umurPembayaran = (termin.payment?.tglPayment && termin.faktur?.tglFaktur)
    ? Math.floor((new Date(termin.payment.tglPayment) - new Date(termin.faktur.tglFaktur)) / 86400000) : null;

  return (
    <>
      <div style={{
        border: '1px solid var(--border)', borderRadius: 10, marginBottom: 10, overflow: 'hidden',
        background: termin.status === STATUS.DONE ? 'rgba(34,197,94,.04)' : 'var(--surface2)',
      }}>
        {/* Header */}
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ background: 'rgba(59,130,246,.15)', color: 'var(--accent)', padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{termin.top}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{termin.deskripsi}</span>
          </div>
          <Badge status={termin.status} />
        </div>

        <div style={{ padding: '12px 14px' }}>
          {/* Financials row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
            {[
              ['DPP', fmt(termin.nominalDPP)],
              ['Total Invoice', fmt(p.total)],
              ['PPh23', fmt(p.pph23)],
            ].map(([l, v]) => (
              <div key={l} style={{ background: 'rgba(0,0,0,.2)', borderRadius: 7, padding: '8px 10px' }}>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Jadwal & Timeline */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
            {[
              { icon: '📅', label: 'Jadwal', val: fmtDate(termin.tglJadwal) },
              { icon: '📄', label: 'Invoice', val: termin.invoice ? fmtDate(termin.invoice.deliveryDate) : null },
              { icon: '🧾', label: 'Faktur', val: termin.faktur ? fmtDate(termin.faktur.tglFaktur) : null },
              { icon: '✅', label: 'Bayar', val: termin.payment ? fmtDate(termin.payment.tglPayment) : null },
            ].map((step, i) => (
              <React.Fragment key={i}>
                {i > 0 && <div style={{ fontSize: 10, color: 'var(--text3)' }}>→</div>}
                <div style={{
                  padding: '4px 8px', borderRadius: 6, fontSize: 11,
                  background: step.val ? 'rgba(34,197,94,.1)' : 'rgba(100,116,139,.1)',
                  color: step.val ? 'var(--green)' : 'var(--text3)',
                  border: `1px solid ${step.val ? 'rgba(34,197,94,.2)' : 'var(--border)'}`,
                }}>
                  {step.icon} {step.val || step.label}
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* Detail info per status */}
          {termin.invoice && (
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12 }}>
              <span>No. Invoice: <strong style={{ color: 'var(--text2)' }}>{termin.invoice.nomorInvoice}</strong></span>
              {umurPiutang !== null && termin.status !== STATUS.DONE && (
                <span>Umur Piutang: <strong style={{ color: ageColor(umurPiutang) }}>{ageLabel(umurPiutang)}</strong></span>
              )}
            </div>
          )}
          {termin.faktur && (
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12 }}>
              <span>No. Faktur: <strong style={{ color: 'var(--text2)' }}>{termin.faktur.nomorFaktur}</strong></span>
              {umurFaktur !== null && termin.status !== STATUS.DONE && (
                <span>Umur Faktur: <strong style={{ color: ageColor(umurFaktur) }}>{ageLabel(umurFaktur)}</strong></span>
              )}
            </div>
          )}
          {termin.payment && (
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12 }}>
              <span>Diterima: <strong style={{ color: 'var(--green)' }}>{fmt(termin.payment.nominalDiterima)}</strong></span>
              {umurPembayaran !== null && (
                <span>Umur Bayar: <strong style={{ color: ageColor(umurPembayaran) }}>{ageLabel(umurPembayaran)}</strong></span>
              )}
            </div>
          )}
          {termin.payment && (
            <div style={{ fontSize: 11, color: 'var(--text3)', display: 'flex', gap: 12 }}>
              <span>Fee AE: <strong style={{ color: 'var(--text)' }}>{fmt(termin.payment.feeAE || feeAE)}</strong></span>
              <span>Status Fee AE: <strong style={{ color: termin.payment.statusFeeAE === 'Done Payment' ? 'var(--green)' : 'var(--orange)' }}>{termin.payment.statusFeeAE}</strong></span>
            </div>
          )}

          {/* Action buttons */}
          <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
            {canInvoice && (
              <Btn size="sm" onClick={() => setSub('invoice')}>📄 Kirim Invoice</Btn>
            )}
            {canFaktur && (
              <Btn size="sm" variant="purple" onClick={() => setSub('faktur')}>🧾 Kirim Faktur Pajak</Btn>
            )}
            {canPayment && (
              <Btn size="sm" variant="green" onClick={() => setSub('payment')}>💰 Konfirmasi Payment</Btn>
            )}
            {termin.status === STATUS.DONE && (
              <span style={{ fontSize: 11, color: 'var(--green)', padding: '4px 8px' }}>✓ Selesai</span>
            )}
          </div>
        </div>
      </div>

      {/* Sub-modals */}
      {sub === 'invoice' && (
        <ModalInvoice spk={spk} termin={termin} onClose={() => setSub(null)}
          onSave={data => { onUpdate(termin.id, data); setSub(null); }} />
      )}
      {sub === 'faktur' && (
        <ModalFaktur spk={spk} termin={termin} onClose={() => setSub(null)}
          onSave={data => { onUpdate(termin.id, data); setSub(null); }} />
      )}
      {sub === 'payment' && (
        <ModalPayment spk={spk} termin={termin} onClose={() => setSub(null)}
          onSave={data => { onUpdate(termin.id, data); setSub(null); }} />
      )}
    </>
  );
}

export default function ModalDetail({ spk, onClose, onUpdate }) {
  const done = spk.termin.filter(t => t.status === STATUS.DONE).length;
  const totalPaid = spk.termin.reduce((s, t) => s + (t.payment?.nominalDiterima || 0), 0);
  const outstanding = spk.termin
    .filter(t => t.status !== STATUS.DONE)
    .reduce((s, t) => s + calcPajak(t.nominalDPP).total, 0);

  return (
    <Modal onClose={onClose} width={680}>
      <ModalHeader title={spk.judulSPK} subtitle={`${spk.nomorSPK} · ${spk.namaClient}`} onClose={onClose} />
      <div style={{ padding: '16px 20px 20px' }}>

        {/* Summary strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
          {[
            ['Nilai SPK', fmt(spk.nominalSPK), 'var(--text)'],
            ['Sudah Bayar', fmt(totalPaid), 'var(--green)'],
            ['Outstanding', fmt(outstanding), outstanding > 0 ? 'var(--orange)' : 'var(--text3)'],
            ['Progress', `${done}/${spk.totalTermin} termin`, 'var(--accent)'],
          ].map(([l, v, c]) => (
            <div key={l} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 4 }}>{l}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: c }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Client & Talent info */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px', border: '1px solid var(--border)' }}>
            <SectionTitle>Info Client</SectionTitle>
            <InfoRow label="PIC" value={spk.namaPIC} />
            <InfoRow label="Jenis" value={spk.jenisClient} />
            <InfoRow label="Group" value={spk.groupClient || '—'} />
            <InfoRow label="Jenis Tagihan" value={spk.jenisTagihan} />
            <InfoRow label="Sales / AE" value={spk.namaSales} />
          </div>
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px', border: '1px solid var(--border)' }}>
            <SectionTitle>Talent</SectionTitle>
            {spk.talents?.map((t, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <InfoRow label={t.nama} value={`Onboard: ${fmtDate(t.onboard)}`} />
                {t.offboard && <InfoRow label="" value={`Offboard: ${fmtDate(t.offboard)}`} />}
              </div>
            ))}
          </div>
        </div>

        <SectionTitle>Termin Pembayaran</SectionTitle>
        {spk.termin.map(t => (
          <TerminCard key={t.id} spk={spk} termin={t} onUpdate={(tId, data) => onUpdate(spk.id, tId, data)} />
        ))}
      </div>
    </Modal>
  );
}
