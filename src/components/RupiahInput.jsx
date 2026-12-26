import React, { useLayoutEffect, useRef } from 'react';
import { parseNominal } from '../utils';

// Teks tampil: titik ribuan, koma desimal (maks. 2 angka). Desimal dibulatkan saat kolom ditinggalkan.
const tampil = (v) => {
  const s = typeof v === 'number' ? String(Math.round(v)) : String(v ?? '');
  const [bulat, ...sisa] = s.split(',');
  const angka = bulat.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!angka) return '';
  return angka.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (sisa.length ? ',' + sisa.join('').replace(/\D/g, '').slice(0, 2) : '');
};
const tanpaTitik = (s) => s.replace(/\./g, '');

// Input rupiah. onChange memberi teks tanpa titik ribuan, misalnya "300000000".
export default function RupiahInput({ label, value, onChange, required = false, disabled = false, error = '', className = '' }) {
  const ref = useRef(null);
  const sisaKanan = useRef(null); // jumlah karakter selain titik di kanan kursor
  const teks = tampil(value);

  useLayoutEffect(() => {
    if (sisaKanan.current === null || !ref.current) return;
    let pos = teks.length;
    for (let sisa = sisaKanan.current; sisa > 0 && pos > 0; pos--) if (teks[pos - 1] !== '.') sisa--;
    ref.current.setSelectionRange(pos, pos);
    sisaKanan.current = null;
  });

  const kirim = (baru, posisi) => {
    sisaKanan.current = tanpaTitik(baru.slice(posisi)).length;
    onChange(tanpaTitik(tampil(tanpaTitik(baru))));
  };

  // Backspace/Delete tepat di titik ribuan: lewati titiknya supaya angka di sebelahnya yang terhapus.
  const tombol = (e) => {
    const el = e.target;
    if (el.selectionStart !== el.selectionEnd) return;
    const p = el.selectionStart;
    if (e.key === 'Backspace' && teks[p - 1] === '.') el.setSelectionRange(p - 1, p - 1);
    if (e.key === 'Delete' && teks[p] === '.') el.setSelectionRange(p + 1, p + 1);
  };

  const tempel = (e) => {
    e.preventDefault();
    const el = e.target;
    const isi = e.clipboardData.getData('text').trim();
    const semua = teks === '' || (el.selectionStart === 0 && el.selectionEnd === teks.length);
    // Angka polos disisipkan di posisi kursor. Nominal berformat ("Rp 1.500.000") mengganti seluruh isi.
    if (!semua && /^\d+$/.test(isi)) {
      kirim(teks.slice(0, el.selectionStart) + isi + teks.slice(el.selectionEnd), el.selectionStart + isi.length);
      return;
    }
    const n = Math.round(parseNominal(isi));
    if (n > 0) onChange(String(n));
  };

  const selesai = () => { if (teks.includes(',')) onChange(String(Math.round(parseNominal(teks)))); };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && <label className="text-xs font-medium text-gray-600">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
      <input ref={ref} type="text" inputMode="decimal" value={teks} onChange={e => kirim(e.target.value, e.target.selectionStart)} onKeyDown={tombol} onPaste={tempel} onBlur={selesai} disabled={disabled}
        className={`w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-50 disabled:text-gray-400 ${error ? 'border-red-400' : 'border-gray-300'}`} />
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}
