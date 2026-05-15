import React, { useState } from 'react';
import { Modal, ModalHeader, Btn, Badge, SectionTitle, InfoRow } from './ui';
import { fmt, fmtDate, daysDiff, ageLabel, ageColor, calcPajak, calcFeeAE, STATUS } from './data';
import { ModalInvoice, ModalFaktur, ModalPayment } from './ModalInvoice';

/* ── KALKULASI POPUP ──────────────────────────────────── */
function KalkulasiPanel({ spk, termin, onClose }) {
  const p = calcPajak(termin.nominalDPP);
  const feeAE = calcFeeAE(termin.nominalDPP, p.pph23);
  const isBUMN = spk.jenisClient === 'BUMN';
  const expectedPayment = isBUMN ? p.dpp - p.pph23 : p.total - p.pph23;

  const rows = [
    { label: 'Nominal DPP', value: fmt(p.dpp), note: 'Dasar Pengenaan Pajak' },
    { label: 'DPP Nilai Lain-lain', value: fmt(p.dppLainLain), note: 'DPP × 11% / 12%', color: 'var(--text2)' },
    { label: 'VAT / PPN (11%)', value: fmt(p.vat), note: 'DPP × 11%', color: 'var(--orange)' },
    { label: 'Total Invoice', value: fmt(p.total), note: 'DPP + VAT', bold: true },
    { label: 'PPh23 (2%)', value: fmt(p.pph23), note: 'DPP × 2% — dipotong client', color: 'var(--red)' },
    null, // divider
    {
      label: isBUMN ? 'Estimasi Diterima (BUMN)' : 'Estimasi Diterima (Swasta)',
      value: fmt(expectedPayment),
      note: isBUMN ? 'DPP − PPh23' : 'DPP + VAT − PPh23',
      color: 'var(--green)', bold: true,
    },
    { label: 'Fee AE', value: fmt(feeAE), note: '1% × (DPP − PPh23)', color: 'var(--purple)' },
  ];

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 16,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14,
        width: '100%', maxWidth: 440, boxShadow: '0 8px 40px rgba(0,0,0,.5)',
      }}>
        {/* Header */}
        <div style={{ padding: '14px 18px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>🧮 Rincian Kalkulasi</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{termin.deskripsi} · TOP {termin.top}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 10,
              background: isBUMN ? 'rgba(59,130,246,.15)' : 'rgba(168,85,247,.15)',
              color: isBUMN ? 'var(--accent)' : 'var(--purple)',
            }}>{isBUMN ? '🏛 BUMN' : '🏢 Swasta'}</span>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 20, cursor: 'pointer' }}>×</button>
          </div>
        </div>

        {/* Rows */}
        <div style={{ padding: '12px 18px' }}>
          {rows.map((row, i) => row === null ? (
            <div key={i} style={{ height: 1, background: 'var(--border)', margin: '10px 0' }} />
          ) : (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
              padding: '7px 0', borderBottom: i < rows.length - 1 && rows[i + 1] !== null ? '1px solid rgba(255,255,255,.04)' : 'none',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: row.bold ? 700 : 400, color: row.color || 'var(--text)' }}>{row.label}</div>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 1 }}>{row.note}</div>
              </div>
              <div style={{ fontSize: 14, fontWeight: row.bold ? 700 : 600, color: row.color || 'var(--text)', textAlign: 'right', fontFamily: 'monospace' }}>
                {row.value}
              </div>
            </div>
          ))}
        </div>

        {/* Formula box */}
        <div style={{ margin: '0 18px 16px', background: 'var(--surface2)', borderRadius: 8, padding: '10px 14px', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>Formula Payment {isBUMN ? 'BUMN' : 'Swasta'}:</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: isBUMN ? 'var(--accent)' : 'var(--purple)', fontFamily: 'monospace' }}>
            {isBUMN
              ? `${fmt(p.dpp)} − ${fmt(p.pph23)} = ${fmt(expectedPayment)}`
              : `${fmt(p.dpp)} + ${fmt(p.vat)} − ${fmt(p.pph23)} = ${fmt(expectedPayment)}`}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── TERMIN CARD ──────────────────────────────────────── */
function TerminCard({ spk, termin, onUpdate }) {
  const [sub, setSub] = useState(null); // 'invoice' | 'faktur' | 'payment' | 'kalkulasi'
  const p = calcPajak(termin.nominalDPP);
  const feeAE = calcFeeAE(termin.nominalDPP, p.pph23);

  const canInvoice = termin.status === STATUS.DRAFT;
  const canFaktur = termin.status === STATUS.TERKIRIM;
  const canPayment = termin.status === STATUS.FAKTUR;

  const umurPiutang = termin.invoice?.deliveryDate ? daysDiff(termin.invoice.deliveryDate) : null;
  const umurFaktur = termin.faktur?.tglFaktur ? daysDiff(termin.faktur.tglFaktur) : null;
  const umurPembayaran = (termin.payment?.tglPayment && termin.faktur?.tglFaktur)
    ? Math.floor((new Date(termin.payment.tglPayment) - new Date(termin.faktur.tglFaktur)) / 86400000) : null;

  const isBUMN = spk.jenisClient === 'BUMN';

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Tombol Kalkulasi */}
            <button
              onClick={() => setSub('kalkulasi')}
              title="Lihat rincian kalkulasi termin ini"
              style={{
                background: 'rgba(59,130,246,.12)', border: '1px solid rgba(59,130,246,.25)',
                borderRadius: 6, padding: '3px 9px', fontSize: 11, fontWeight: 700,
                color: 'var(--accent)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              🧮 Kalkulasi
            </button>
            <Badge status={termin.status} />
          </div>
        </div>

        <div style={{ padding: '12px 14px' }}>
          {/* Financials row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
            {[
              ['DPP', fmt(termin.nominalDPP), 'var(--text)'],
              ['VAT (11%)', fmt(p.vat), 'var(--orange)'],
              ['Total Invoice', fmt(p.total), 'var(--text)'],
              ['PPh23 (2%)', fmt(p.pph23), 'var(--red)'],
            ].map(([l, v, c]) => (
              <div key={l} style={{ background: 'rgba(0,0,0,.2)', borderRadius: 7, padding: '8px 10px' }}>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: c }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Expected payment badge */}
          <div style={{ marginBottom: 10 }}>
            <span style={{
              fontSize: 11, padding: '3px 10px', borderRadius: 6, fontWeight: 600,
              background: isBUMN ? 'rgba(59,130,246,.1)' : 'rgba(168,85,247,.1)',
              color: isBUMN ? 'var(--accent)' : 'var(--purple)',
              border: `1px solid ${isBUMN ? 'rgba(59,130,246,.2)' : 'rgba(168,85,247,.2)'}`,
            }}>
              {isBUMN ? '🏛 BUMN' : '🏢 Swasta'} — Estimasi Diterima:{' '}
              <strong>{fmt(isBUMN ? p.dpp - p.pph23 : p.total - p.pph23)}</strong>
            </span>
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
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span>No. Invoice: <strong style={{ color: 'var(--text2)' }}>{termin.invoice.nomorInvoice}</strong></span>
              {umurPiutang !== null && termin.status !== STATUS.DONE && (
                <span>Umur Piutang: <strong style={{ color: ageColor(umurPiutang) }}>{ageLabel(umurPiutang)}</strong></span>
              )}
            </div>
          )}
          {termin.faktur && (
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span>No. Faktur: <strong style={{ color: 'var(--text2)' }}>{termin.faktur.nomorFaktur}</strong></span>
              {umurFaktur !== null && termin.status !== STATUS.DONE && (
                <span>Umur Faktur: <strong style={{ color: ageColor(umurFaktur) }}>{ageLabel(umurFaktur)}</strong></span>
              )}
            </div>
          )}
          {termin.payment && (
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span>Diterima: <strong style={{ color: 'var(--green)' }}>{fmt(termin.payment.nominalDiterima)}</strong></span>
              {umurPembayaran !== null && (
                <span>Umur Bayar: <strong style={{ color: ageColor(umurPembayaran) }}>{ageLabel(umurPembayaran)}</strong></span>
              )}
            </div>
          )}
          {termin.payment && (
            <div style={{ fontSize: 11, color: 'var(--text3)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span>Fee AE: <strong style={{ color: 'var(--text)' }}>{fmt(termin.payment.feeAE || feeAE)}</strong></span>
              <span>Status Fee AE: <strong style={{ color: termin.payment.statusFeeAE === 'Done Payment' ? 'var(--green)' : 'var(--orange)' }}>{termin.payment.statusFeeAE}</strong></span>
            </div>
          )}

          {/* Action buttons */}
          <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
      {sub === 'kalkulasi' && (
        <KalkulasiPanel spk={spk} termin={termin} onClose={() => setSub(null)} />
      )}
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

/* ── MODAL DETAIL SPK ─────────────────────────────────── */
export default function ModalDetail({ spk, onClose, onUpdate }) {
  const done = spk.termin.filter(t => t.status === STATUS.DONE).length;
  const totalPaid = spk.termin.reduce((s, t) => s + (t.payment?.nominalDiterima || 0), 0);
  const outstanding = spk.termin
    .filter(t => t.status !== STATUS.DONE)
    .reduce((s, t) => s + calcPajak(t.nominalDPP).total, 0);

  return (
    <Modal onClose={onClose} width={700}>
      <ModalHeader title={spk.judulSPK} subtitle={`${spk.nomorSPK} · ${spk.namaClient} · ${spk.jenisClient}`} onClose={onClose} />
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
              <div key={i} style={{ marginBottom: 6 }}>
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
