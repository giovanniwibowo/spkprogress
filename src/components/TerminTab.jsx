import React, { useState } from 'react';
import { LOG_KATEGORI, ROLES, SPK_STATUS } from '../constants';
import { addActivityLog, formatRp, loadUsers, normalisasi, parseNominal, sanitizeString, tanggalLokal } from '../utils';
import { ALASAN_TERTAHAN, STATUS_TERMIN, bacaPersen, adaIsian, bagiRata, buatTermin, buatUlangTermin, persenTermin, rapikanPembagian, statusTermin, terminKosong } from '../termin';
import { Alert, Badge, Btn, Input, Modal, Select } from './UI';

const teksPersen = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 2, useGrouping: false });

const catat = (user, spk, aksi, lama, baru) => addActivityLog({
  userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
  actionType: 'UPDATE', kategori: LOG_KATEGORI.TERMIN, aksi, oldValue: lama, newValue: baru,
  referensiId: spk.id, referensiLabel: `${spk.namaClient} — ${spk.nomorSPK}`,
});

// ── Isi satu termin: BAST, PIC, alasan tertahan ───────────────────────────────
export function TerminModal({ termin, spk, spkData, user, onSave, onClose }) {
  const [form, setForm] = useState({ ...termin });
  const [errors, setErrors] = useState({});
  const set = (k, v) => { setErrors({}); setForm(f => ({ ...f, [k]: v })); };
  const ditagih = Boolean(termin.invoiceId);
  const daftarPIC = [...new Set([
    ...loadUsers().filter(u => u.active && u.role !== ROLES.SALES).map(u => u.name),
    ...spkData.flatMap(s => (s.termins || []).map(t => t.picInternal)),
  ].filter(Boolean))];

  const simpan = () => {
    const nomor = sanitizeString(form.nomorInvoice);
    const e = {};
    if (!ditagih && nomor && spkData.some(s => (s.invoices || []).some(i => normalisasi(i.nomorInvoice) === normalisasi(nomor)) ||
      (s.termins || []).some(t => t.id !== termin.id && normalisasi(t.nomorInvoice) === normalisasi(nomor)))) e.nomorInvoice = 'Nomor invoice sudah dipakai';
    if (form.tanggalBAST && spk.periodeStart && form.tanggalBAST < spk.periodeStart && !ditagih) e.tanggalBAST = 'Tidak boleh sebelum periode SPK mulai';
    if (form.alasanTertahan === 'Lainnya' && !form.catatan.trim()) e.catatan = 'Jelaskan alasannya';
    setErrors(e);
    if (Object.keys(e).length) return;
    const baru = { ...form, nomorInvoice: nomor, picInternal: sanitizeString(form.picInternal), catatan: sanitizeString(form.catatan) };
    const kunci = ['tanggalBAST', 'nomorInvoice', 'picInternal', 'alasanTertahan', 'catatan'];
    const beda = kunci.filter(k => (termin[k] || '') !== (baru[k] || ''));
    if (beda.length) {
      const ambil = (o) => Object.fromEntries(beda.map(k => [k, o[k] || '']));
      catat(user, spk, `Mengubah termin ${termin.ke}`, ambil(termin), ambil(baru));
      onSave({ ...spk, termins: spk.termins.map(t => t.id === termin.id ? baru : t) });
    }
    onClose();
  };

  return (
    <Modal title={`Termin ${termin.ke} — ${spk.namaClient}`} onClose={onClose} size="md">
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Tanggal BAST" type="date" value={form.tanggalBAST} onChange={e => set('tanggalBAST', e.target.value)} disabled={ditagih} error={errors.tanggalBAST} />
          <Input label="Nomor Invoice (rencana)" value={form.nomorInvoice} onChange={e => set('nomorInvoice', e.target.value)} disabled={ditagih} error={errors.nomorInvoice} />
          <Input label="PIC Internal" value={form.picInternal} onChange={e => set('picInternal', e.target.value)} daftar={daftarPIC} />
          <Select label="Alasan Tertahan" value={form.alasanTertahan} onChange={e => set('alasanTertahan', e.target.value)} options={[{ value: '', label: 'Tidak tertahan' }, ...ALASAN_TERTAHAN]} />
        </div>
        <Input label="Catatan" value={form.catatan} onChange={e => set('catatan', e.target.value)} error={errors.catatan} />
        {ditagih && <p className="text-xs text-gray-500">Tanggal BAST dan nomor invoice terkunci karena invoice sudah dibuat.</p>}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={simpan}>Simpan Termin</Btn>
      </div>
    </Modal>
  );
}

// ── Atur persentase semua termin ──────────────────────────────────────────────
function PembagianModal({ spk, user, onSave, onClose }) {
  const nominal = Math.round(parseNominal(spk.nominalSPK));
  const [rows, setRows] = useState(spk.termins.map(t => ({ ...t, teks: teksPersen(persenTermin(t.dpp, nominal)) })));
  const [error, setError] = useState('');
  const ubah = (next) => { setError(''); setRows(next); };
  const setPersen = (i, v) => {
    const teks = v.replace(/[^\d.,]/g, '');
    const p = bacaPersen(teks);
    ubah(rows.map((r, idx) => idx === i ? { ...r, teks, dpp: Number.isNaN(p) ? 0 : Math.round(nominal * p / 100) } : r));
  };
  const rata = () => {
    const bebas = rows.filter(r => !r.invoiceId);
    const sisa = nominal - rows.filter(r => r.invoiceId).reduce((a, r) => a + r.dpp, 0);
    if (bebas.length === 0 || sisa <= 0) return;
    const nilai = bagiRata(sisa, bebas.length);
    let k = 0;
    ubah(rows.map(r => { if (r.invoiceId) return r; const dpp = nilai[k++]; return { ...r, dpp, teks: teksPersen(persenTermin(dpp, nominal)) }; }));
  };
  const bisaHapus = (i) => rows.length > 1 && !rows.slice(i).some(r => r.invoiceId);
  const total = rows.reduce((a, r) => a + r.dpp, 0);

  const simpan = () => {
    const h = rapikanPembagian(rows, nominal);
    if (h.error) { setError(h.error); return; }
    const termins = h.rows.map(({ teks, ...t }, i) => ({ ...t, ke: i + 1 }));
    const ringkas = (list) => list.map(t => `${t.ke}: ${teksPersen(persenTermin(t.dpp, nominal))}%`).join(', ');
    if (JSON.stringify(termins.map(t => [t.id, t.dpp])) !== JSON.stringify(spk.termins.map(t => [t.id, t.dpp]))) {
      catat(user, spk, 'Mengubah pembagian termin', ringkas(spk.termins), ringkas(termins));
      onSave({ ...spk, termins, terminManual: true, perluCekTermin: false });
    } else if (spk.perluCekTermin) onSave({ ...spk, perluCekTermin: false });
    onClose();
  };

  return (
    <Modal title="Atur Pembagian Termin" onClose={onClose} size="md">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm"><span className="text-gray-600">Nominal SPK: <strong>{formatRp(nominal)}</strong></span><Btn size="sm" variant="ghost" onClick={rata}>Bagi rata</Btn></div>
        <div className="space-y-2 sm:max-h-[45vh] sm:overflow-y-auto pr-1">
          {rows.map((r, i) => (
            <div key={r.id} className="flex items-end gap-2">
              <Input label={`Termin ${i + 1} (%)`} value={r.teks} onChange={e => setPersen(i, e.target.value)} disabled={Boolean(r.invoiceId)} className="w-32" />
              <span className="flex-1 text-sm text-gray-700 pb-2">{formatRp(r.dpp)}{r.invoiceId && <span className="text-xs text-gray-500"> (sudah ditagih)</span>}</span>
              {bisaHapus(i) && <Btn size="sm" variant="danger" onClick={() => { if (!adaIsian(r) || window.confirm(`Termin ${i + 1} sudah punya isian (BAST, PIC, atau catatan). Tetap hapus?`)) ubah(rows.filter((_, idx) => idx !== i)); }}>Hapus</Btn>}
            </div>
          ))}
        </div>
        <Btn size="sm" variant="ghost" onClick={() => ubah([...rows, { ...terminKosong({ akhir: spk.periodeEnd || '' }), teks: '' }])}>+ Tambah Termin</Btn>
        <div className="flex justify-between border-t pt-2 text-sm font-semibold" data-testid="total-termin"><span>Total</span><span className={total === nominal ? 'text-green-700' : 'text-gray-800'}>{teksPersen(persenTermin(total, nominal))}% — {formatRp(total)}</span></div>
        {error && <Alert type="danger">{error}</Alert>}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={simpan}>Simpan Pembagian</Btn>
      </div>
    </Modal>
  );
}

export default function TerminTab({ spk, spkData, user, onSave, onKirim }) {
  const [edit, setEdit] = useState(null);
  const [atur, setAtur] = useState(false);
  const bisaKelola = [ROLES.ADMIN, ROLES.FINANCE].includes(user.role) && spk.status === SPK_STATUS.AKTIF;
  const termins = spk.termins || [];
  const nominal = Math.round(parseNominal(spk.nominalSPK));
  const total = termins.reduce((a, t) => a + parseNominal(t.dpp), 0);

  const buatUlang = () => {
    if (!window.confirm('Jadwal dibuat ulang dan dibagi rata. Isian di bulan yang tidak ada lagi akan hilang. Lanjutkan?')) return;
    const baru = buatUlangTermin(spk);
    catat(user, spk, 'Membuat ulang jadwal termin', `${termins.length} termin`, `${baru.length} termin`);
    onSave({ ...spk, termins: baru, terminManual: false, perluCekTermin: false });
  };

  if (termins.length === 0) return (
    <div className="text-center py-8 space-y-3 text-sm text-gray-500">
      <p>{spk.status === SPK_STATUS.AKTIF ? 'SPK ini belum punya jadwal termin.' : 'Jadwal termin dibuat otomatis saat SPK Aktif.'}</p>
      {bisaKelola && <Btn size="sm" onClick={() => { const baru = buatTermin(spk); if (baru.length === 0) { window.alert('Lengkapi nominal dan periode SPK dulu.'); return; } catat(user, spk, 'Membuat jadwal termin', '', `${baru.length} termin`); onSave({ ...spk, termins: baru }); }}>Buat Jadwal Termin</Btn>}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-gray-600">{termins.length} termin, {termins.filter(t => !t.invoiceId).length} belum ditagih</p>
        {bisaKelola && (total !== nominal || termins.some(t => !t.invoiceId)) && <Btn size="sm" variant="secondary" onClick={() => setAtur(true)}>Atur Pembagian</Btn>}
      </div>
      {total !== nominal && <Alert type="warning">Jumlah termin {formatRp(total)} berbeda dari nominal SPK {formatRp(nominal)}. Buka Atur Pembagian untuk menyesuaikan, atau tambah termin untuk selisihnya.</Alert>}
      {spk.perluCekTermin && (
        <Alert type="warning">
          Periode SPK berubah, tetapi jadwal ini belum ikut berubah karena sudah diatur atau diisi. Simpan Atur Pembagian bila jadwal ini sudah benar{termins.some(t => t.invoiceId) ? '.' : ', atau buat ulang per periode baru.'}
          {bisaKelola && !termins.some(t => t.invoiceId) && <div className="mt-2"><Btn size="sm" variant="secondary" onClick={buatUlang}>Buat Ulang Jadwal</Btn></div>}
        </Alert>
      )}
      <div className="overflow-x-auto border border-gray-200 rounded-xl">
        <table className="tabel-kartu w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>{['Termin', 'Nilai sebelum PPN', 'Tanggal BAST', 'Status', 'PIC', 'Aksi'].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-100">
            {termins.map(t => {
              const kode = statusTermin(t, spk);
              return (
                <tr key={t.id} data-termin={t.ke}>
                  <td data-label="Termin" className="px-3 py-2"><div className="font-medium">{t.ke}</div>{t.mulai && <div className="text-xs text-gray-500 whitespace-nowrap">{t.mulai} s.d. {t.akhir}</div>}</td>
                  <td data-label="Nilai sebelum PPN" className="px-3 py-2 whitespace-nowrap"><div>{formatRp(t.dpp)}</div><div className="text-xs text-gray-500">{teksPersen(persenTermin(t.dpp, nominal))}%</div></td>
                  <td data-label="Tanggal BAST" className="px-3 py-2 text-xs whitespace-nowrap">{t.tanggalBAST || '-'}</td>
                  <td data-label="Status" className="px-3 py-2"><Badge label={STATUS_TERMIN[kode][0]} className={STATUS_TERMIN[kode][1]} />{t.alasanTertahan && kode !== 'lunas' && <div className="text-xs text-orange-700 mt-1">Tertahan: {t.alasanTertahan === 'Lainnya' ? t.catatan : t.alasanTertahan}</div>}</td>
                  <td data-label="PIC" className="px-3 py-2 text-xs">{t.picInternal || '-'}</td>
                  <td data-label="Aksi" className="px-3 py-2">
                    {bisaKelola && kode !== 'lunas' && (
                      <div className="flex gap-1.5">
                        <Btn size="sm" variant="secondary" onClick={() => setEdit(t)}>Ubah</Btn>
                        {!t.invoiceId && t.tanggalBAST && <Btn size="sm" onClick={() => onKirim(t)}>Kirim Invoice</Btn>}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {bisaKelola && termins.some(t => !t.invoiceId && !t.tanggalBAST) && <p className="text-xs text-gray-500">Isi tanggal BAST lewat Ubah supaya invoice bisa dikirim. Hari ini {tanggalLokal()}.</p>}
      {edit && <TerminModal termin={edit} spk={spk} spkData={spkData} user={user} onSave={onSave} onClose={() => setEdit(null)} />}
      {atur && <PembagianModal spk={spk} user={user} onSave={onSave} onClose={() => setAtur(false)} />}
    </div>
  );
}
