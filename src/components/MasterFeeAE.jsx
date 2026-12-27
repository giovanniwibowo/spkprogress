import React, { useState } from 'react';
import { LOG_KATEGORI, INVOICE_STATUS, ROLES } from '../constants';
import { addActivityLog, formatRp, loadUsers, newId, normalisasi, parseNominal, tanggalLokal } from '../utils';
import RupiahInput from './RupiahInput';
import {
  FEE_BASIS, FEE_BASIS_LABEL, FEE_JENIS, FEE_STATUS, bersihkanRule, hitungFee, kunciFee, labelNilai,
  loadFeeRules, ruleTerpakai, saveFeeRules, statusFee, validateFeeRule,
} from '../feeAE';
import { Alert, Badge, Btn, Input, Modal, Select } from './UI';

const STATUS_COLOR = {
  [FEE_STATUS.BELUM_DIATUR]: 'bg-red-100 text-red-700',
  [FEE_STATUS.BELUM_DIBAYAR]: 'bg-yellow-100 text-yellow-800',
  [FEE_STATUS.DIBAYAR]: 'bg-green-100 text-green-800',
  [FEE_STATUS.DATA_LAMA]: 'bg-orange-100 text-orange-800',
};

const unik = (list) => {
  const m = new Map();
  list.filter(Boolean).forEach(n => { if (!m.has(normalisasi(n))) m.set(normalisasi(n), n); });
  return [...m.values()].sort((a, b) => a.localeCompare(b));
};

const ringkasTier = (rule) => rule.tiers.map((t, i) => {
  const next = rule.tiers[i + 1];
  const rentang = rule.tiers.length === 1 ? 'Semua nilai' : next ? `${formatRp(t.min)} sampai di bawah ${formatRp(next.min)}` : `Mulai ${formatRp(t.min)}`;
  return `${rentang}: ${labelNilai(rule.jenis, t.nilai)}`;
});

export default function MasterFeeAE({ spkData, user, onSave }) {
  const [tab, setTab] = useState('tarif');
  const [rules, setRules] = useState(loadFeeRules);
  const [modal, setModal] = useState(null);

  const daftarSales = unik([...loadUsers().filter(u => u.role === ROLES.SALES).map(u => u.name), ...spkData.map(s => s.namaSales), ...rules.map(r => r.namaSales)]);
  const daftarClient = unik(spkData.map(s => s.namaClient));

  const catat = (actionType, aksi, oldValue, newValue, id, label) => addActivityLog({
    userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
    actionType, kategori: LOG_KATEGORI.FEE_AE, aksi, oldValue, newValue, referensiId: id, referensiLabel: label,
  });

  const simpanRules = (next) => { saveFeeRules(next); setRules(next); };

  const simpanRule = (form) => {
    const rule = bersihkanRule(form);
    const lama = rules.find(r => r.id === rule.id);
    const baru = lama ? rule : { ...rule, id: newId('fee'), createdAt: new Date().toISOString() };
    simpanRules(lama ? rules.map(r => r.id === baru.id ? baru : r) : [...rules, baru]);
    catat(lama ? 'UPDATE' : 'CREATE', `${lama ? 'Mengubah' : 'Menambahkan'} tarif fee ${baru.namaSales}`, lama || '', baru, baru.id, baru.namaSales);
    setModal(null);
  };

  const ubahAktif = (rule) => {
    const baru = { ...rule, aktif: !rule.aktif };
    const err = validateFeeRule(baru, rules);
    if (baru.aktif && err.umum) { window.alert(err.umum); return; }
    simpanRules(rules.map(r => r.id === rule.id ? baru : r));
    catat('UPDATE', `${baru.aktif ? 'Mengaktifkan' : 'Menonaktifkan'} tarif fee ${rule.namaSales}`, rule.aktif ? 'Aktif' : 'Nonaktif', baru.aktif ? 'Aktif' : 'Nonaktif', rule.id, rule.namaSales);
  };

  const hapus = (rule) => {
    if (ruleTerpakai(rule.id, spkData)) return;
    if (!window.confirm(`Hapus tarif fee ${rule.namaSales}? Tindakan ini tidak dapat dibatalkan.`)) return;
    simpanRules(rules.filter(r => r.id !== rule.id));
    catat('DELETE', `Menghapus tarif fee ${rule.namaSales}`, rule, '', rule.id, rule.namaSales);
  };

  const urut = rules.slice().sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.namaSales.localeCompare(b.namaSales) || b.berlakuMulai.localeCompare(a.berlakuMulai));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Fee AE</h2>
          <p className="text-sm text-gray-500">Atur tarif per sales dan pantau fee yang harus dibayar</p>
        </div>
        {tab === 'tarif' && <Btn size="sm" onClick={() => setModal({ rule: null })}>+ Tambah Tarif</Btn>}
      </div>

      <div className="flex gap-1 border-b">
        {[['tarif', 'Master Tarif'], ['rekap', 'Rekap Fee']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{label}</button>
        ))}
      </div>

      {tab === 'tarif' && (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            {urut.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-sm">Belum ada tarif. Tambahkan tarif untuk tiap sales supaya fee bisa dihitung.</div>
            ) : (
              <table className="tabel-kartu w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>{['Sales', 'Berlaku untuk', 'Tarif', 'Dasar tier', 'Mulai berlaku', 'Status', 'Aksi'].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {urut.map(r => {
                    const terpakai = ruleTerpakai(r.id, spkData);
                    return (
                      <tr key={r.id} className={r.aktif ? '' : 'text-gray-400'}>
                        <td data-label="Sales" className="px-4 py-3 font-medium">{r.namaSales}</td>
                        <td data-label="Berlaku untuk" className="px-4 py-3 text-xs">{r.namaClient ? `Khusus ${r.namaClient}` : 'Semua klien'}</td>
                        <td data-label="Tarif" className="px-4 py-3 text-xs">{ringkasTier(r).map(t => <div key={t}>{t}</div>)}</td>
                        <td data-label="Dasar tier" className="px-4 py-3 text-xs">{r.tiers.length > 1 ? FEE_BASIS_LABEL[r.basis] : '-'}</td>
                        <td data-label="Mulai berlaku" className="px-4 py-3 text-xs whitespace-nowrap">{r.berlakuMulai}</td>
                        <td data-label="Status" className="px-4 py-3"><Badge label={r.aktif ? 'Aktif' : 'Nonaktif'} className={r.aktif ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'} /></td>
                        <td data-label="Aksi" className="px-4 py-3">
                          <div className="flex gap-1.5">
                            <Btn size="sm" variant="secondary" onClick={() => setModal({ rule: r })}>Edit</Btn>
                            <Btn size="sm" variant="ghost" onClick={() => ubahAktif(r)}>{r.aktif ? 'Nonaktifkan' : 'Aktifkan'}</Btn>
                            {!terpakai && <Btn size="sm" variant="danger" onClick={() => hapus(r)}>Hapus</Btn>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <p className="text-xs text-gray-500">Persentase dihitung dari DPP dikurangi PPh 23. Tarif yang sudah pernah dipakai tidak bisa dihapus, hanya dinonaktifkan. Mengubah tarif tidak mengubah fee yang sudah terkunci.</p>
          <Simulasi rules={rules} spkData={spkData} daftarSales={daftarSales} daftarClient={daftarClient} />
        </>
      )}

      {tab === 'rekap' && <Rekap rules={rules} spkData={spkData} onSave={onSave} catat={catat} />}

      {modal && <TarifModal rule={modal.rule} rules={rules} daftarSales={daftarSales} daftarClient={daftarClient} onSave={simpanRule} onClose={() => setModal(null)} />}
    </div>
  );
}

function InputPilihan({ id, daftar, label, value, onChange, error, placeholder, required }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-gray-600">{label}{required && <span className="text-red-500">*</span>}</label>
      <input id={id} list={`${id}-list`} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className={`border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 ${error ? 'border-red-400' : 'border-gray-300'}`} />
      <datalist id={`${id}-list`}>{daftar.map(n => <option key={n} value={n} />)}</datalist>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}

function TarifModal({ rule, rules, daftarSales, daftarClient, onSave, onClose }) {
  const [form, setForm] = useState(rule || { namaSales: '', namaClient: '', jenis: FEE_JENIS.PERSEN, basis: FEE_BASIS.TAGIHAN, berlakuMulai: tanggalLokal(), aktif: true, tiers: [{ min: 0, nilai: '' }] });
  const [errors, setErrors] = useState({});
  const set = (k, v) => { setErrors({}); setForm(f => ({ ...f, [k]: v })); };
  const setTier = (i, k, v) => set('tiers', form.tiers.map((t, idx) => idx === i ? { ...t, [k]: v } : t));

  const submit = () => {
    const e = validateFeeRule(form, rules);
    setErrors(e);
    if (Object.keys(e).length === 0) onSave(form);
  };

  return (
    <Modal title={rule ? 'Edit Tarif Fee' : 'Tambah Tarif Fee'} onClose={onClose} size="md">
      <div className="space-y-4">
        {errors.umum && <Alert type="danger">{errors.umum}</Alert>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InputPilihan id="fee-sales" label="Nama Sales" daftar={daftarSales} value={form.namaSales} onChange={v => set('namaSales', v)} error={errors.namaSales} required />
          <InputPilihan id="fee-client" label="Khusus klien (opsional)" daftar={daftarClient} value={form.namaClient} onChange={v => set('namaClient', v)} placeholder="Kosongkan untuk semua klien" />
          <Select label="Jenis fee" value={form.jenis} onChange={e => { set('jenis', e.target.value); setForm(f => ({ ...f, tiers: f.tiers.map(t => ({ ...t, nilai: '' })) })); }} options={[{ value: FEE_JENIS.PERSEN, label: 'Persentase' }, { value: FEE_JENIS.FLAT, label: 'Nominal tetap per tagihan' }]} />
          <Input label="Mulai berlaku (tanggal bayar)" type="date" value={form.berlakuMulai} onChange={e => set('berlakuMulai', e.target.value)} required error={errors.berlakuMulai} />
        </div>

        <div className="border-t pt-3 space-y-2">
          {form.tiers.length > 1 && <Select label="Tier naik berdasarkan" value={form.basis} onChange={e => set('basis', e.target.value)} options={Object.values(FEE_BASIS).map(b => ({ value: b, label: FEE_BASIS_LABEL[b] }))} />}
          {form.tiers.map((t, i) => (
            <div key={i} className="flex gap-2 items-end">
              <RupiahInput label={`Tier ${i + 1}: mulai dari (Rp)`} value={t.min} disabled={i === 0} onChange={v => setTier(i, 'min', v)} className="flex-1 min-w-0" />
              {form.jenis === FEE_JENIS.FLAT
                ? <RupiahInput label="Fee (Rp)" value={t.nilai} onChange={v => setTier(i, 'nilai', v)} className="flex-1 min-w-0" />
                : <Input label="Fee (%)" value={String(t.nilai).replace('.', ',')} onChange={e => setTier(i, 'nilai', e.target.value.replace(/[^\d.,]/g, ''))} className="flex-1 min-w-0" />}
              {i > 0 && <Btn size="sm" variant="danger" onClick={() => set('tiers', form.tiers.filter((_, idx) => idx !== i))}>Hapus</Btn>}
            </div>
          ))}
          {errors.tiers && <p className="text-xs text-red-500">{errors.tiers}</p>}
          <Btn size="sm" variant="ghost" onClick={() => set('tiers', [...form.tiers, { min: '', nilai: '' }])}>+ Tambah Tier</Btn>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={submit}>Simpan Tarif</Btn>
      </div>
    </Modal>
  );
}

function Simulasi({ rules, spkData, daftarSales, daftarClient }) {
  const [f, setF] = useState({ namaSales: '', namaClient: '', dpp: '', tanggal: tanggalLokal() });
  const siap = f.namaSales && parseNominal(f.dpp) > 0 && f.tanggal;
  const h = siap ? hitungFee({ rules, spkData, ...f }) : null;
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      <h3 className="font-semibold text-gray-700 text-sm">Coba hitung</h3>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <InputPilihan id="sim-sales" label="Sales" daftar={daftarSales} value={f.namaSales} onChange={v => setF({ ...f, namaSales: v })} />
        <InputPilihan id="sim-client" label="Klien" daftar={daftarClient} value={f.namaClient} onChange={v => setF({ ...f, namaClient: v })} />
        <RupiahInput label="DPP (Rp)" value={f.dpp} onChange={v => setF({ ...f, dpp: v })} />
        <Input label="Tanggal bayar" type="date" value={f.tanggal} onChange={e => setF({ ...f, tanggal: e.target.value })} />
      </div>
      {h && (h.ada
        ? <p className="text-sm text-gray-700" data-testid="hasil-simulasi">Fee: <strong>{formatRp(h.fee)}</strong> (tier {h.detail.tier}, {labelNilai(h.detail.jenis, h.detail.nilai)})</p>
        : <p className="text-sm text-red-600">Belum ada tarif aktif untuk sales ini pada tanggal tersebut.</p>)}
    </div>
  );
}

function Rekap({ rules, spkData, onSave, catat }) {
  const [filter, setFilter] = useState('');
  const rows = [];
  spkData.forEach(spk => (spk.invoices || []).filter(i => i.status === INVOICE_STATUS.DONE || i.feeAEStatus === FEE_STATUS.DIBAYAR).forEach(inv => rows.push({ spk, inv })));
  rows.sort((a, b) => (b.inv.payment?.tanggal || '').localeCompare(a.inv.payment?.tanggal || ''));
  const tampil = filter ? rows.filter(r => statusFee(r.inv) === filter) : rows;
  const jumlah = (status) => rows.filter(r => statusFee(r.inv) === status).reduce((a, r) => a + (Number(r.inv.feeAE) || 0), 0);

  const ganti = (spk, inv, aksi) => {
    onSave(spkData.map(s => s.id === spk.id ? { ...s, invoices: s.invoices.map(i => i.id === inv.id ? inv : i) } : s));
    const lama = spk.invoices.find(i => i.id === inv.id);
    catat('UPDATE', aksi, `${statusFee(lama)} ${formatRp(lama.feeAE)}`, `${statusFee(inv)} ${formatRp(inv.feeAE)}`, inv.id, `${spk.namaSales} — ${inv.nomorInvoice}`);
  };

  const hitungUlang = ({ spk, inv }) => {
    const baru = kunciFee(inv, spk, rules, spkData);
    if (!baru.feeDetail) { window.alert(`Belum ada tarif untuk ${spk.namaSales} yang berlaku pada ${inv.payment?.tanggal}.`); return; }
    if (!window.confirm(`Ubah fee ${inv.nomorInvoice} dari ${formatRp(inv.feeAE)} menjadi ${formatRp(baru.feeAE)}?`)) return;
    ganti(spk, baru, `Menghitung fee invoice ${inv.nomorInvoice}`);
  };

  const tandaiDibayar = ({ spk, inv }) => {
    if (!window.confirm(`Tandai fee ${formatRp(inv.feeAE)} untuk ${spk.namaSales} sudah dibayar? Setelah ini fee tidak dihitung ulang.`)) return;
    ganti(spk, { ...inv, feeAEStatus: FEE_STATUS.DIBAYAR, feeDibayarPada: tanggalLokal() }, `Menandai fee invoice ${inv.nomorInvoice} sudah dibayar`);
  };

  // Fee terkunci yang sudah berbeda dari hitungan terbaru, misalnya karena tarif diubah atau ada pembayaran mundur tanggal.
  const hitunganTerbaru = ({ spk, inv }) => {
    if (inv.feeAEStatus !== FEE_STATUS.BELUM_DIBAYAR) return null;
    const baru = kunciFee(inv, spk, rules, spkData);
    return baru.feeDetail && baru.feeAE !== inv.feeAE ? baru.feeAE : null;
  };

  const adaDataLama = rows.some(r => statusFee(r.inv) === FEE_STATUS.DATA_LAMA);

  return (
    <div className="space-y-4">
      {adaDataLama && <Alert type="warning">Tagihan berstatus "Cek data lama" berasal dari versi sebelumnya dan memakai fee 1%. Pastikan apakah fee-nya sudah dibayar ke sales, lalu tandai atau hitung ulang.</Alert>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[['Belum dibayar', formatRp(jumlah(FEE_STATUS.BELUM_DIBAYAR))], ['Sudah dibayar', formatRp(jumlah(FEE_STATUS.DIBAYAR))], ['Tarif belum diatur', `${rows.filter(r => r.inv.feeAEStatus === FEE_STATUS.BELUM_DIATUR).length} tagihan`]].map(([l, v]) => (
          <div key={l} className="bg-white rounded-xl border border-gray-200 p-4"><p className="text-xs text-gray-500">{l}</p><p className="text-lg font-bold text-gray-800">{v}</p></div>
        ))}
      </div>
      <Select value={filter} onChange={e => setFilter(e.target.value)} className="w-56" options={[{ value: '', label: 'Semua status' }, FEE_STATUS.BELUM_DIBAYAR, { value: FEE_STATUS.DIBAYAR, label: 'Sudah dibayar' }, FEE_STATUS.BELUM_DIATUR, FEE_STATUS.DATA_LAMA]} />
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {tampil.length === 0 ? <div className="text-center py-12 text-gray-500 text-sm">Belum ada tagihan yang sudah dibayar klien</div> : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>{['Invoice', 'Sales', 'Klien', 'Dibayar klien', 'DPP', 'Tarif', 'Fee', 'Status', 'Aksi'].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {tampil.map(r => (
                <tr key={r.inv.id}>
                  <td data-label="Invoice" className="px-3 py-3 font-medium">{r.inv.nomorInvoice}</td>
                  <td data-label="Sales" className="px-3 py-3 text-xs">{r.spk.namaSales}</td>
                  <td data-label="Klien" className="px-3 py-3 text-xs">{r.spk.namaClient}</td>
                  <td data-label="Dibayar klien" className="px-3 py-3 text-xs whitespace-nowrap">{r.inv.payment?.tanggal || '-'}</td>
                  <td data-label="DPP" className="px-3 py-3 text-xs whitespace-nowrap">{formatRp(r.inv.dpp)}</td>
                  <td data-label="Tarif" className="px-3 py-3 text-xs whitespace-nowrap">{r.inv.feeDetail ? `${labelNilai(r.inv.feeDetail.jenis, r.inv.feeDetail.nilai)} (tier ${r.inv.feeDetail.tier})` : '-'}</td>
                  <td data-label="Fee" className="px-3 py-3 font-medium whitespace-nowrap">{formatRp(r.inv.feeAE)}{hitunganTerbaru(r) !== null && <div className="text-xs font-normal text-orange-700">Hitungan terbaru: {formatRp(hitunganTerbaru(r))}</div>}</td>
                  <td data-label="Status" className="px-3 py-3"><Badge label={statusFee(r.inv) === FEE_STATUS.DIBAYAR ? 'Sudah dibayar' : statusFee(r.inv)} className={STATUS_COLOR[statusFee(r.inv)] || 'bg-gray-100 text-gray-600'} /></td>
                  <td data-label="Aksi" className="px-3 py-3">
                    <div className="flex gap-1.5">
                      {r.inv.feeAEStatus !== FEE_STATUS.DIBAYAR && <Btn size="sm" variant="secondary" onClick={() => hitungUlang(r)}>Hitung ulang</Btn>}
                      {[FEE_STATUS.BELUM_DIBAYAR, FEE_STATUS.DATA_LAMA].includes(statusFee(r.inv)) && <Btn size="sm" variant="success" onClick={() => tandaiDibayar(r)}>Tandai dibayar</Btn>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
