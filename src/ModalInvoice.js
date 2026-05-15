import React, { useState } from 'react';
import { Modal, ModalHeader, Btn, Input, Select, Grid, AutoField, SectionTitle, InfoRow } from './ui';
import { calcPajak, calcFeeAE, fmt, fmtDate, daysDiff, ageLabel, ageColor, STATUS } from './data';

/* ── MODAL INVOICE ─────────────────────────────────────── */
export function ModalInvoice({ spk, termin, onClose, onSave }) {
  const [form, setForm] = useState({
    nomorInvoice: '',
    deliveryDate: '',
    nomorResi: '',
    nominalDPP: termin.nominalDPP || '',
  });

  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const p = calcPajak(form.nominalDPP);
  const umurPiutang = form.deliveryDate ? daysDiff(form.deliveryDate) : null;

  const handleSave = () => {
    if (!form.nomorInvoice || !form.deliveryDate) return;
    onSave({
      invoice: {
        nomorInvoice: form.nomorInvoice,
        deliveryDate: form.deliveryDate,
        deliveryMonth: new Date(form.deliveryDate).getMonth() + 1,
        deliveryYear: new Date(form.deliveryDate).getFullYear(),
        nomorResi: form.nomorResi,
      },
      nominalDPP: parseFloat(form.nominalDPP) || termin.nominalDPP,
      status: STATUS.TERKIRIM,
    });
    onClose();
  };

  return (
    <Modal onClose={onClose} width={600}>
      <ModalHeader title="Kirim Invoice" subtitle={`${spk.nomorSPK} · TOP ${termin.top} · ${termin.deskripsi}`} onClose={onClose} />
      <div style={{ padding: '16px 20px 20px' }}>

        <SectionTitle>Data Invoice</SectionTitle>
        <Input label="Nomor Invoice" value={form.nomorInvoice} onChange={set('nomorInvoice')} required
          placeholder="misal: INV/2026/05/001" />
        <Grid>
          <Input label="TOP (Progress Termin)" value={termin.top} readOnly
            note={`Termin ${termin.no} dari ${spk.totalTermin}`} />
          <Input label="Delivery Date" type="date" value={form.deliveryDate} onChange={set('deliveryDate')} required />
        </Grid>
        <Input label="Nomor Resi (Opsional)" value={form.nomorResi} onChange={set('nomorResi')}
          placeholder="Nomor resi jika dikirim fisik" />

        <SectionTitle>Kalkulasi Pajak</SectionTitle>
        <Input label="Nominal DPP (Rp)" type="number" value={form.nominalDPP} onChange={set('nominalDPP')}
          note="Nilai dasar, exclude PPN 11%" />
        <Grid>
          <AutoField label="DPP Nilai Lain-lain" value={fmt(p.dppLainLain)} />
          <AutoField label="VAT / PPN (11%)" value={fmt(p.vat)} />
        </Grid>
        <Grid>
          <AutoField label="Total Invoice (DPP + VAT)" value={fmt(p.total)} />
          <AutoField label="PPh23 (2% × DPP)" value={fmt(p.pph23)} />
        </Grid>

        <SectionTitle>Info Otomatis</SectionTitle>
        <Grid>
          <AutoField label="Delivery Month" value={form.deliveryDate ? new Date(form.deliveryDate).toLocaleString('id-ID', { month: 'long' }) : '—'} />
          <AutoField label="Delivery Year" value={form.deliveryDate ? new Date(form.deliveryDate).getFullYear() : '—'} />
        </Grid>
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Umur Piutang <span style={{ color: 'var(--accent)', fontSize: 10 }}>AUTO · REAL-TIME</span>
          </label>
          <div style={{
            background: 'rgba(59,130,246,.06)', border: '1px solid rgba(59,130,246,.25)',
            borderRadius: 8, padding: '9px 12px', fontSize: 13, fontWeight: 600,
            color: umurPiutang !== null ? ageColor(umurPiutang) : 'var(--text3)',
          }}>
            {umurPiutang !== null ? ageLabel(umurPiutang) : '— (isi Delivery Date dulu)'}
          </div>
        </div>
        <AutoField label="Invoice Status setelah disimpan" value="Terkirim" />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <Btn variant="ghost" onClick={onClose}>Batal</Btn>
          <Btn onClick={handleSave} disabled={!form.nomorInvoice || !form.deliveryDate}>Simpan & Kirim Invoice</Btn>
        </div>
      </div>
    </Modal>
  );
}

/* ── MODAL FAKTUR ─────────────────────────────────────── */
export function ModalFaktur({ spk, termin, onClose, onSave }) {
  const [form, setForm] = useState({ nomorFaktur: '', tglFaktur: '' });
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const umurFaktur = form.tglFaktur ? daysDiff(form.tglFaktur) : null;
  const p = calcPajak(termin.nominalDPP);

  const handleSave = () => {
    if (!form.nomorFaktur || !form.tglFaktur) return;
    onSave({
      faktur: {
        nomorFaktur: form.nomorFaktur,
        tglFaktur: form.tglFaktur,
        bulanFaktur: new Date(form.tglFaktur).getMonth() + 1,
        tahunFaktur: new Date(form.tglFaktur).getFullYear(),
        nominalFaktur: p.total,
      },
      status: STATUS.FAKTUR,
    });
    onClose();
  };

  return (
    <Modal onClose={onClose} width={560}>
      <ModalHeader title="Kirim Faktur Pajak" subtitle={`${spk.nomorSPK} · TOP ${termin.top}`} onClose={onClose} />
      <div style={{ padding: '16px 20px 20px' }}>
        <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, border: '1px solid var(--border)' }}>
          <InfoRow label="Invoice Referensi" value={termin.invoice?.nomorInvoice} />
          <InfoRow label="Nominal Total Invoice" value={fmt(p.total)} />
        </div>

        <SectionTitle>Data Faktur Pajak</SectionTitle>
        <Input label="Nomor Faktur" value={form.nomorFaktur} onChange={set('nomorFaktur')} required
          placeholder="misal: 010.001-26.00000001" />
        <AutoField label="Nominal Faktur" value={fmt(p.total)} />
        <Input label="Tanggal Faktur" type="date" value={form.tglFaktur} onChange={set('tglFaktur')} required />
        <Grid>
          <AutoField label="Bulan Faktur" value={form.tglFaktur ? new Date(form.tglFaktur).toLocaleString('id-ID', { month: 'long' }) : '—'} />
          <AutoField label="Tahun Faktur" value={form.tglFaktur ? new Date(form.tglFaktur).getFullYear() : '—'} />
        </Grid>
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Umur Faktur <span style={{ color: 'var(--accent)', fontSize: 10 }}>AUTO · REAL-TIME</span>
          </label>
          <div style={{
            background: 'rgba(59,130,246,.06)', border: '1px solid rgba(59,130,246,.25)',
            borderRadius: 8, padding: '9px 12px', fontSize: 13, fontWeight: 600,
            color: umurFaktur !== null ? ageColor(umurFaktur) : 'var(--text3)',
          }}>
            {umurFaktur !== null ? ageLabel(umurFaktur) : '— (isi Tanggal Faktur dulu)'}
          </div>
        </div>
        <AutoField label="Invoice Status setelah disimpan" value="Faktur Terkirim" />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <Btn variant="ghost" onClick={onClose}>Batal</Btn>
          <Btn variant="purple" onClick={handleSave} disabled={!form.nomorFaktur || !form.tglFaktur}>
            Simpan & Kirim Faktur
          </Btn>
        </div>
      </div>
    </Modal>
  );
}

/* ── MODAL PAYMENT ─────────────────────────────────────── */
export function ModalPayment({ spk, termin, onClose, onSave }) {
  const p = calcPajak(termin.nominalDPP);
  const feeAE = calcFeeAE(termin.nominalDPP, p.pph23);

  // LOGIKA BARU: nominal payment berbeda berdasarkan jenis client
  // BUMN  : DPP - PPh23       (tidak kena VAT — VAT disetor sendiri)
  // Swasta: DPP + VAT - PPh23 (bayar penuh termasuk VAT, dikurangi PPh23)
  const isBUMN = spk.jenisClient === 'BUMN';
  const expectedPayment = isBUMN
    ? p.dpp - p.pph23          // BUMN: DPP - PPh23
    : p.total - p.pph23;       // Swasta: (DPP + VAT) - PPh23

  const [form, setForm] = useState({
    nominalDiterima: String(expectedPayment),
    tglPayment: '',
    buktiBayar: '',
    statusFeeAE: 'In Progress',
  });

  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const umurPembayaran = (form.tglPayment && termin.faktur?.tglFaktur)
    ? Math.floor((new Date(form.tglPayment) - new Date(termin.faktur.tglFaktur)) / 86400000)
    : null;

  const handleSave = () => {
    if (!form.nominalDiterima || !form.tglPayment || !form.buktiBayar) return;
    onSave({
      payment: {
        nominalDiterima: parseFloat(form.nominalDiterima),
        tglPayment: form.tglPayment,
        bulanPayment: new Date(form.tglPayment).getMonth() + 1,
        tahunPayment: new Date(form.tglPayment).getFullYear(),
        buktiBayar: form.buktiBayar,
        feeAE,
        statusFeeAE: form.statusFeeAE,
      },
      status: STATUS.DONE,
    });
    onClose();
  };

  return (
    <Modal onClose={onClose} width={580}>
      <ModalHeader title="Konfirmasi Pembayaran" subtitle={`${spk.nomorSPK} · TOP ${termin.top}`} onClose={onClose} />
      <div style={{ padding: '16px 20px 20px' }}>

        {/* Kalkulasi Box berdasarkan Jenis Client */}
        <div style={{
          background: isBUMN ? 'rgba(59,130,246,.08)' : 'rgba(168,85,247,.08)',
          border: `1px solid ${isBUMN ? 'rgba(59,130,246,.3)' : 'rgba(168,85,247,.3)'}`,
          borderRadius: 10, padding: '12px 14px', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: isBUMN ? 'var(--accent)' : 'var(--purple)' }}>
              {isBUMN ? '🏛 Client BUMN' : '🏢 Client Swasta'} — Formula Payment
            </span>
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
              background: isBUMN ? 'rgba(59,130,246,.2)' : 'rgba(168,85,247,.2)',
              color: isBUMN ? 'var(--accent)' : 'var(--purple)',
            }}>
              {isBUMN ? 'DPP − PPh23' : 'DPP + VAT − PPh23'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            <InfoRow label="DPP" value={fmt(p.dpp)} />
            {!isBUMN && <InfoRow label="VAT (11%)" value={fmt(p.vat)} />}
            <InfoRow label="PPh23 (2%)" value={`− ${fmt(p.pph23)}`} />
            <div style={{ gridColumn: isBUMN ? '1/-1' : 'auto' }}>
              <InfoRow label={<strong style={{ color: 'var(--green)' }}>Estimasi Diterima</strong>}
                value={<strong style={{ color: 'var(--green)', fontSize: 14 }}>{fmt(expectedPayment)}</strong>} />
            </div>
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text3)', fontStyle: 'italic' }}>
            {isBUMN
              ? 'BUMN menyetorkan VAT langsung ke kas negara, sehingga pembayaran ke vendor = DPP − PPh23.'
              : 'Client Swasta membayar total invoice termasuk VAT, dikurangi potongan PPh23.'}
          </div>
        </div>

        <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, border: '1px solid var(--border)' }}>
          <InfoRow label="Nomor Faktur" value={termin.faktur?.nomorFaktur} />
          <InfoRow label="Nominal Total Invoice (DPP + VAT)" value={fmt(p.total)} />
          <InfoRow label="PPh23 dipotong client" value={fmt(p.pph23)} />
        </div>

        <SectionTitle>Detail Pembayaran</SectionTitle>
        <Input label="Nominal Payment Received (Rp)" type="number" value={form.nominalDiterima}
          onChange={set('nominalDiterima')} required
          note={`Ter-isi otomatis sesuai formula ${isBUMN ? 'BUMN' : 'Swasta'}. Ubah jika ada perbedaan aktual.`} />
        <Input label="Tanggal Payment" type="date" value={form.tglPayment} onChange={set('tglPayment')} required />
        <Grid>
          <AutoField label="Bulan Payment" value={form.tglPayment ? new Date(form.tglPayment).toLocaleString('id-ID', { month: 'long' }) : '—'} />
          <AutoField label="Tahun Payment" value={form.tglPayment ? new Date(form.tglPayment).getFullYear() : '—'} />
        </Grid>

        {umurPembayaran !== null && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Umur Pembayaran <span style={{ color: 'var(--accent)', fontSize: 10 }}>AUTO</span>
            </label>
            <div style={{ background: 'rgba(59,130,246,.06)', border: '1px solid rgba(59,130,246,.25)', borderRadius: 8, padding: '9px 12px', fontSize: 13, fontWeight: 600, color: ageColor(umurPembayaran) }}>
              {ageLabel(umurPembayaran)} sejak faktur terbit ({fmtDate(termin.faktur?.tglFaktur)})
            </div>
          </div>
        )}

        <Input label="Nama File Bukti Bayar" value={form.buktiBayar} onChange={set('buktiBayar')} required
          placeholder="misal: bukti_transfer_mei.pdf"
          note="Upload file bukti di menu attachment setelah menyimpan" />

        <SectionTitle>Fee Account Executive</SectionTitle>
        <AutoField label={`Fee AE — 1% × (DPP ${fmt(termin.nominalDPP)} − PPh23 ${fmt(p.pph23)})`} value={fmt(feeAE)} />
        <Select label="Status Fee AE" value={form.statusFeeAE} onChange={set('statusFeeAE')}
          options={['In Progress', 'Done Payment']} required />

        <AutoField label="Invoice Status setelah disimpan" value="Done Payment" />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <Btn variant="ghost" onClick={onClose}>Batal</Btn>
          <Btn variant="green" onClick={handleSave} disabled={!form.nominalDiterima || !form.tglPayment || !form.buktiBayar}>
            Konfirmasi Payment ✓
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
