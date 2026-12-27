import React, { useState } from 'react';
import { LOG_KATEGORI, ROLES, SPK_STATUS } from '../constants';
import { addActivityLog, addChecksum, formatRp, newId, sanitizeString } from '../utils';
import { TINDAKAN, daftarKejar } from '../termin';
import { klienTanpaBatas, loadBatasFaktur, normalKlien, saveBatasFaktur } from '../batasFaktur';
import { Alert, Badge, Btn, Input, Modal, Select } from './UI';
import ModalDetail from './ModalDetail';
import { TerminModal } from './TerminTab';

const WARNA = {
  kirim: 'bg-blue-100 text-blue-800', bast: 'bg-gray-100 text-gray-700', faktur: 'bg-purple-100 text-purple-800',
  pengganti: 'bg-red-100 text-red-700', bayar: 'bg-green-100 text-green-800',
};
const teksWaktu = (r) => (r.telat > 0 ? `Lewat ${r.telat} hari` : r.telat === 0 ? 'Hari ini' : `${-r.telat} hari lagi`);

function BatasModal({ user, belumDiatur, onClose }) {
  const [list, setList] = useState([...loadBatasFaktur(), ...belumDiatur.map(namaClient => ({ id: newId('bf'), namaClient, tanggal: '' }))]);
  const [error, setError] = useState('');
  const ubah = (i, k, v) => { setError(''); setList(list.map((b, idx) => idx === i ? { ...b, [k]: v } : b)); };
  const simpan = () => {
    const bersih = list.map(b => ({ ...b, namaClient: sanitizeString(b.namaClient), tanggal: String(b.tanggal).trim() === '' ? NaN : Number(b.tanggal) }));
    if (bersih.some(b => !normalKlien(b.namaClient))) { setError('Isi nama klien di setiap baris'); return; }
    if (bersih.some(b => !Number.isInteger(b.tanggal) || b.tanggal < 0 || b.tanggal > 28)) { setError('Tanggal batas harus angka 1 sampai 28, atau 0 untuk tanpa batas'); return; }
    if (new Set(bersih.map(b => normalKlien(b.namaClient))).size !== bersih.length) { setError('Ada nama klien yang sama'); return; }
    const teks = (l) => l.map(b => `${b.namaClient}: tgl ${b.tanggal}`).join(', ');
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId, actionType: 'UPDATE', kategori: LOG_KATEGORI.FAKTUR, aksi: 'Mengubah batas faktur per klien', oldValue: teks(loadBatasFaktur()), newValue: teks(bersih), referensiLabel: 'Batas faktur' });
    saveBatasFaktur(bersih);
    onClose();
  };
  return (
    <Modal title="Batas Faktur per Klien" onClose={onClose} size="md">
      <div className="space-y-3">
        <p className="text-sm text-gray-600">Faktur berlaku sampai tanggal ini di bulan berikutnya. Isi 0 bila klien memang tanpa batas. Klien yang tidak ada di daftar dianggap tanpa batas.</p>
        {list.map((b, i) => (
          <div key={b.id} className="flex items-end gap-2">
            <Input label={`Klien ${i + 1}`} value={b.namaClient} onChange={e => ubah(i, 'namaClient', e.target.value)} className="flex-1 min-w-0" />
            <Input label={`Tanggal ${i + 1}`} value={b.tanggal} onChange={e => ubah(i, 'tanggal', e.target.value.replace(/\D/g, ''))} className="w-24" />
            <Btn size="sm" variant="danger" onClick={() => { setError(''); setList(list.filter((_, idx) => idx !== i)); }}>Hapus</Btn>
          </div>
        ))}
        <Btn size="sm" variant="ghost" onClick={() => setList([...list, { id: newId('bf'), namaClient: '', tanggal: '' }])}>+ Tambah Klien</Btn>
        {error && <Alert type="danger">{error}</Alert>}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={simpan}>Simpan Batas</Btn>
      </div>
    </Modal>
  );
}

export default function DaftarKejar({ spkData, user, onSave }) {
  const [tindakan, setTindakan] = useState('');
  const [pic, setPic] = useState('');
  const [mendesak, setMendesak] = useState(false);
  const [buka, setBuka] = useState(null); // { spkId, tab }
  const [catatan, setCatatan] = useState(null); // { spkId, terminId }
  const [batas, setBatas] = useState(false);

  const semua = daftarKejar(spkData);
  const tanpaBatas = klienTanpaBatas(spkData);
  const daftarPIC = [...new Set(semua.map(r => r.termin?.picInternal).filter(Boolean))].sort();
  const rows = semua.filter(r => (!tindakan || r.tindakan === tindakan) && (!mendesak || r.mendesak) &&
    (!pic || (pic === '-' ? !r.termin?.picInternal : r.termin?.picInternal === pic)));
  const jumlah = (list) => formatRp(list.reduce((a, r) => a + r.nilai, 0));

  const simpan = (spk) => onSave(spkData.map(s => s.id === spk.id ? addChecksum(spk) : s));
  const spkBuka = buka && spkData.find(s => s.id === buka.spkId);
  const spkCatatan = catatan && spkData.find(s => s.id === catatan.spkId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Daftar Kejar</h2>
          <p className="text-sm text-gray-500">Tagihan yang perlu ditindaklanjuti sekarang sampai 7 hari ke depan</p>
        </div>
        {user.role === ROLES.ADMIN && <Btn size="sm" variant="secondary" onClick={() => setBatas(true)}>Atur Batas Faktur</Btn>}
      </div>

      {tanpaBatas.length > 0 && <Alert type="warning">Batas faktur belum diatur untuk {tanpaBatas.join(', ')}, jadi faktur yang lewat batas tidak akan diperingatkan. {user.role === ROLES.ADMIN ? 'Buka Atur Batas Faktur untuk mengisinya.' : 'Minta Admin mengisinya.'}</Alert>}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {Object.entries(TINDAKAN).map(([k, label]) => {
          const isi = semua.filter(r => r.tindakan === k);
          return (
            <button key={k} onClick={() => setTindakan(tindakan === k ? '' : k)} aria-pressed={tindakan === k}
              className={`text-left bg-white rounded-xl border p-3 ${tindakan === k ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300'}`}>
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-lg font-bold text-gray-800">{isi.length}</p>
              <p className="text-xs text-gray-500">{jumlah(isi)}</p>
            </button>
          );
        })}
      </div>

      <div className="flex items-end gap-3 flex-wrap">
        <Select label="PIC" value={pic} onChange={e => setPic(e.target.value)} options={[{ value: '', label: 'Semua PIC' }, { value: '-', label: 'Belum ada PIC' }, ...daftarPIC]} />
        <label className="flex items-center gap-2 text-sm text-gray-700 pb-1.5"><input type="checkbox" checked={mendesak} onChange={e => setMendesak(e.target.checked)} /> Hanya yang mendesak</label>
        <p className="text-sm text-gray-600 pb-1.5 ml-auto">{rows.length} tagihan, {jumlah(rows)}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {rows.length === 0 ? <div className="text-center py-12 text-gray-500 text-sm">Tidak ada tagihan yang perlu dikejar</div> : (
          <table className="tabel-kartu w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>{['Tindakan', 'Klien', 'Tagihan', 'Akan diterima', 'Tenggat', 'PIC dan kendala', 'Aksi'].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(r => (
                <tr key={r.id}>
                  <td data-label="Tindakan" className="px-3 py-3"><Badge label={TINDAKAN[r.tindakan]} className={WARNA[r.tindakan]} /></td>
                  <td data-label="Klien" className="px-3 py-3"><div className="font-medium text-gray-800">{r.spk.namaClient}</div><div className="text-xs text-gray-500">{r.spk.nomorSPK}</div></td>
                  <td data-label="Tagihan" className="px-3 py-3 text-xs"><div>Termin {r.ke}</div><div className="text-gray-500">{r.nomor || 'Belum ada nomor'}</div></td>
                  <td data-label="Akan diterima" className="px-3 py-3 whitespace-nowrap font-medium">{formatRp(r.nilai)}</td>
                  <td data-label="Tenggat" className="px-3 py-3 text-xs whitespace-nowrap"><div>{r.tenggat}</div><div className={r.telat > 0 ? 'text-red-700 font-semibold' : 'text-gray-500'}>{teksWaktu(r)}</div>{r.batas && r.batas.sisa <= 7 && <div className="text-orange-700">Batas faktur {r.batas.tanggalExpired}</div>}</td>
                  <td data-label="PIC dan kendala" className="px-3 py-3 text-xs">
                    <div>{r.termin?.picInternal || 'Belum ada PIC'}</div>
                    {r.termin?.alasanTertahan ? <div className="text-orange-700">{r.termin.alasanTertahan === 'Lainnya' ? r.termin.catatan : r.termin.alasanTertahan}</div> : r.telat > 0 && <div className="text-red-700">Alasan belum diisi</div>}
                  </td>
                  <td data-label="Aksi" className="px-3 py-3"><div className="flex gap-1.5">
                    <Btn size="sm" onClick={() => setBuka({ spkId: r.spk.id, tab: r.invoice ? 'invoice' : 'termin' })}>Buka</Btn>
                    {r.termin && r.spk.status === SPK_STATUS.AKTIF && <Btn size="sm" variant="secondary" onClick={() => setCatatan({ spkId: r.spk.id, terminId: r.termin.id })}>Catatan</Btn>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {spkBuka && <ModalDetail spk={spkBuka} spkData={spkData} user={user} tabAwal={buka.tab} onSave={simpan} onClose={() => setBuka(null)} />}
      {spkCatatan && <TerminModal termin={spkCatatan.termins.find(t => t.id === catatan.terminId)} spk={spkCatatan} spkData={spkData} user={user} onSave={simpan} onClose={() => setCatatan(null)} />}
      {batas && <BatasModal user={user} belumDiatur={tanpaBatas} onClose={() => setBatas(false)} />}
    </div>
  );
}
