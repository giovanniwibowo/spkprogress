import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FEE_STATUS, labelNilai, statusFee } from '../feeAE';
import { namaBulan, ringkasFee } from '../slipFee';
import { formatRp, tanggalLokal } from '../utils';
import { Btn, Modal } from './UI';

const teksStatus = (inv) => {
  const s = statusFee(inv);
  if (s === FEE_STATUS.DIBAYAR) return `Dibayarkan ${inv.feeDibayarPada || ''}`.trim();
  return s === FEE_STATUS.BELUM_DIBAYAR ? 'Belum dibayarkan' : 'Menunggu konfirmasi Admin';
};
const pasti = (inv) => [FEE_STATUS.BELUM_DIBAYAR, FEE_STATUS.DIBAYAR].includes(statusFee(inv));

function IsiSlip({ rows, bulan, namaSales }) {
  const r = ringkasFee(rows);
  return (
    <div className="text-gray-800 space-y-4">
      <div className="border-b pb-3">
        <h4 className="text-lg font-bold">Slip Fee AE</h4>
        <p className="text-sm">{namaSales}</p>
        <p className="text-sm">{namaBulan(bulan)}</p>
      </div>
      <table className="w-full text-xs tabel-kartu">
        <thead><tr className="border-b">{['Invoice', 'Klien', 'Dibayar klien', 'DPP', 'Tarif', 'Fee', 'Status'].map(h => <th key={h} className="py-2 pr-2 text-left font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-200">
          {rows.map(({ spk, inv }) => (
            <tr key={inv.id}>
              <td data-label="Invoice" className="py-2 pr-2 font-medium">{inv.nomorInvoice}</td>
              <td data-label="Klien" className="py-2 pr-2">{spk.namaClient}</td>
              <td data-label="Dibayar klien" className="py-2 pr-2 whitespace-nowrap">{inv.payment?.tanggal}</td>
              <td data-label="DPP" className="py-2 pr-2 whitespace-nowrap">{formatRp(inv.dpp)}</td>
              <td data-label="Tarif" className="py-2 pr-2 whitespace-nowrap">{inv.feeDetail ? labelNilai(inv.feeDetail.jenis, inv.feeDetail.nilai) : '-'}</td>
              <td data-label="Fee" className="py-2 pr-2 whitespace-nowrap font-medium">{pasti(inv) ? formatRp(inv.feeAE) : '-'}</td>
              <td data-label="Status" className="py-2">{teksStatus(inv)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="text-sm ml-auto max-w-xs space-y-1" data-testid="ringkasan-slip">
        <div className="flex justify-between"><dt>Sudah dibayarkan</dt><dd>{formatRp(r.sudah)}</dd></div>
        <div className="flex justify-between"><dt>Belum dibayarkan</dt><dd>{formatRp(r.belum)}</dd></div>
        <div className="flex justify-between border-t pt-1 font-bold"><dt>Total fee</dt><dd>{formatRp(r.total)}</dd></div>
      </dl>
      <p className="text-xs text-gray-600">Bulan slip mengikuti tanggal klien membayar.{r.menunggu > 0 && ` ${r.menunggu} invoice menunggu konfirmasi Admin dan belum dijumlahkan.`} Dibuat {tanggalLokal()}.</p>
    </div>
  );
}

export default function SlipFee({ rows, bulan, namaSales, onClose }) {
  // Saat slip terbuka, yang tercetak hanya slipnya. Judul halaman menjadi nama file PDF.
  useEffect(() => {
    const judul = document.title;
    document.title = `Slip Fee ${namaSales} ${bulan}`;
    document.body.classList.add('cetak-slip');
    return () => { document.title = judul; document.body.classList.remove('cetak-slip'); };
  }, [bulan, namaSales]);

  const isi = <IsiSlip rows={rows} bulan={bulan} namaSales={namaSales} />;
  return (
    <>
      <Modal title="Slip Fee" onClose={onClose} size="lg">
        {isi}
        <p className="text-xs text-gray-500 mt-4">Untuk mengunduh, tekan Cetak lalu pilih Simpan sebagai PDF.</p>
        <div className="flex justify-end gap-2 pt-4 border-t mt-4">
          <Btn variant="secondary" onClick={onClose}>Tutup</Btn>
          <Btn onClick={() => window.print()}>Cetak / Simpan PDF</Btn>
        </div>
      </Modal>
      {createPortal(<div className="area-cetak" aria-hidden="true">{isi}</div>, document.body)}
    </>
  );
}
