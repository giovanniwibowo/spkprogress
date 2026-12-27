import React from 'react';
import { formatRp, diffDays, getAgingBucket, kasInvoice, normalisasi } from '../utils';
import { daftarKejar, statusTermin } from '../termin';
import { SPK_STATUS, INVOICE_STATUS, ROLES } from '../constants';

const Card = ({ label, value, sub, color = 'blue' }) => {
  const colors = { blue: 'border-blue-400 bg-blue-50 text-blue-700', green: 'border-green-400 bg-green-50 text-green-700', amber: 'border-amber-400 bg-amber-50 text-amber-700', red: 'border-red-400 bg-red-50 text-red-700', gray: 'border-gray-300 bg-gray-50 text-gray-600' };
  return (
    <div className={`rounded-xl border-l-4 p-4 ${colors[color]}`}>
      <p className="text-xs font-medium opacity-70 mb-1">{label}</p>
      <p className={`${String(value).length > 16 ? 'text-xs sm:text-lg' : 'text-base sm:text-2xl'} font-bold [overflow-wrap:anywhere]`}>{value}</p>
      {sub && <p className="text-xs opacity-60 mt-0.5">{sub}</p>}
    </div>
  );
};

const PIPELINE = [
  { key: 'preSPK', label: 'Pre-SPK / Draft', color: 'bg-gray-200 text-gray-700' },
  { key: 'menunggu', label: 'Menunggu SPK', color: 'bg-yellow-200 text-yellow-800' },
  { key: 'aktif', label: 'SPK Aktif', color: 'bg-blue-200 text-blue-800' },
  { key: 'siapTagih', label: 'Siap Ditagih', color: 'bg-cyan-200 text-cyan-800' },
  { key: 'invoiceTerkirim', label: 'Invoice Terkirim', color: 'bg-indigo-200 text-indigo-800' },
  { key: 'fakturTerkirim', label: 'Faktur Terkirim', color: 'bg-purple-200 text-purple-800' },
  { key: 'donePayment', label: 'Done Payment', color: 'bg-green-200 text-green-800' },
];

export default function Dashboard({ spkData, user, onNavigate }) {
  const myData = user.role === 'Sales' ? spkData.filter(s => normalisasi(s.namaSales) === normalisasi(user.name)) : spkData;

  // Summary
  const totalAktifNominal = myData.filter(s => s.status === SPK_STATUS.AKTIF).reduce((a, s) => a + (parseFloat(s.nominalSPK) || 0), 0);
  const pendingCount = myData.filter(s => [SPK_STATUS.DRAFT, SPK_STATUS.MENUNGGU].includes(s.status)).length;

  let totalInvoiceTerkirim = 0, totalPiutang = 0, kasMasuk = 0;
  myData.forEach(s => (s.invoices || []).forEach(inv => {
    if (inv.status !== INVOICE_STATUS.DONE) {
      totalInvoiceTerkirim++;
      totalPiutang += parseFloat(inv.total) || 0;
      kasMasuk += kasInvoice(inv, s);
    }
  }));

  // Pipeline counts
  const pipeline = { preSPK: 0, menunggu: 0, aktif: 0, siapTagih: 0, invoiceTerkirim: 0, fakturTerkirim: 0, donePayment: 0 };
  myData.forEach(s => {
    if (s.status === SPK_STATUS.DRAFT) pipeline.preSPK++;
    else if (s.status === SPK_STATUS.MENUNGGU) pipeline.menunggu++;
    else if (s.status === SPK_STATUS.AKTIF) pipeline.aktif++;
    if (s.status === SPK_STATUS.AKTIF) pipeline.siapTagih += (s.termins || []).filter(t => ['siap', 'terlambat'].includes(statusTermin(t, s))).length;
    (s.invoices || []).forEach(inv => {
      if (inv.status === INVOICE_STATUS.TERKIRIM) pipeline.invoiceTerkirim++;
      else if (inv.status === INVOICE_STATUS.FAKTUR_TERKIRIM) pipeline.fakturTerkirim++;
      else if (inv.status === INVOICE_STATUS.DONE) pipeline.donePayment++;
    });
  });

  // Aging buckets
  const aging = { '0-30': 0, '31-60': 0, '61-90': 0, '>90': 0 };
  myData.forEach(s => (s.invoices || []).filter(i => i.status !== INVOICE_STATUS.DONE).forEach(inv => {
    const d = diffDays(inv.deliveryDate);
    if (d !== null) aging[getAgingBucket(d)] = (aging[getAgingBucket(d)] || 0) + 1;
  }));

  const mendesak = user.role === ROLES.SALES ? [] : daftarKejar(spkData).filter(r => r.mendesak);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Dashboard</h2>
        <p className="text-sm text-gray-500">Ringkasan eksekutif SPKProgress</p>
      </div>

      {mendesak.length > 0 && (
        <button onClick={() => onNavigate('kejar')} className="w-full text-left bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800 hover:bg-red-100">
          <strong>{mendesak.length} tagihan mendesak</strong> senilai {formatRp(mendesak.reduce((a, r) => a + r.nilai, 0))}. Buka Daftar Kejar
        </button>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card label="Total SPK Aktif" value={formatRp(totalAktifNominal)} color="blue" />
        <Card label="Invoice Outstanding" value={totalInvoiceTerkirim} sub="belum terbayar" color="amber" />
        <Card label="Total Piutang" value={formatRp(totalPiutang)} sub={`akan diterima ${formatRp(kasMasuk)}`} color="red" />
        <Card label="SPK Pending" value={pendingCount} sub="Draft / Menunggu" color={pendingCount > 0 ? 'amber' : 'gray'} />
      </div>

      {/* Pipeline */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-700 mb-4 text-sm">Pipeline SPK — Pre-SPK sampai Done Payment</h3>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:flex-wrap">
          {PIPELINE.map((stage, i) => (
            <React.Fragment key={stage.key}>
              <button
                onClick={() => onNavigate('spk')}
                className={`flex flex-col items-center px-4 py-3 rounded-xl min-w-[110px] transition-transform hover:scale-105 ${stage.color}`}
              >
                <span className="text-2xl font-bold">{pipeline[stage.key]}</span>
                <span className="text-xs font-medium mt-0.5 text-center leading-tight">{stage.label}</span>
              </button>
              {i < PIPELINE.length - 1 && <span className="hidden sm:inline text-gray-400 text-lg">→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Aging distribution: Sales tidak punya akses aging */}
      {user.role !== ROLES.SALES && <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-700 mb-4 text-sm">Distribusi Aging Piutang</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '0–30 hari', key: '0-30', color: 'bg-green-100 text-green-800' },
            { label: '31–60 hari', key: '31-60', color: 'bg-yellow-100 text-yellow-800' },
            { label: '61–90 hari', key: '61-90', color: 'bg-orange-100 text-orange-800' },
            { label: '>90 hari', key: '>90', color: 'bg-red-100 text-red-800' },
          ].map(b => (
            <div key={b.key} className={`rounded-xl p-4 text-center ${b.color}`}>
              <p className="text-2xl font-bold">{aging[b.key] || 0}</p>
              <p className="text-xs font-medium mt-0.5">{b.label}</p>
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}
