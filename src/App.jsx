import React, { useState, useMemo, useEffect } from 'react';
import { Search, Plus, Sparkles, AlertTriangle, CheckCircle2, Clock, FileText, TrendingUp, Download, Bell, ChevronRight, Zap, X, Edit3, Send, Calendar, Receipt, Upload, Trash2, FileCheck, Banknote } from 'lucide-react';

const initialSPKData = [
  {
    id: 'SPK-2025-001', tanggal: '2025-08-15', pekerjaan: 'Maintenance ATM Region Jakarta Pusat', client: 'PT Bank Mandiri Tbk',
    nilai: 45000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-09-12', pic: 'Budi Santoso',
    termin: [
      { id: 't1', no: 1, deskripsi: 'Pembayaran 100% setelah BAST', persen: 100, nilai: 45000000, tanggal_jadwal: '2025-09-25', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-002', tanggal: '2025-08-20', pekerjaan: 'Instalasi Jaringan Cabang Bekasi', client: 'PT Telkom Indonesia',
    nilai: 78500000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-09-25', pic: 'Andi Wijaya',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 30%', persen: 30, nilai: 23550000, tanggal_jadwal: '2025-08-30', tanggal_invoice: '2025-08-28', tanggal_faktur_pajak: '2025-08-30', tanggal_bayar: '2025-09-10', bukti_bayar: 'TF_Mandiri_28082025.pdf' },
      { id: 't2', no: 2, deskripsi: 'Progress 40%', persen: 40, nilai: 31400000, tanggal_jadwal: '2025-09-15', tanggal_invoice: '2025-09-12', tanggal_faktur_pajak: '2025-09-14', tanggal_bayar: '2025-09-25', bukti_bayar: 'TF_Mandiri_12092025.pdf' },
      { id: 't3', no: 3, deskripsi: 'Pelunasan setelah BAST', persen: 30, nilai: 23550000, tanggal_jadwal: '2025-10-05', tanggal_invoice: '2025-09-28', tanggal_faktur_pajak: '2025-09-30', tanggal_bayar: '2025-10-15', bukti_bayar: 'TF_Mandiri_28092025.pdf' }
    ]
  },
  {
    id: 'SPK-2025-003', tanggal: '2025-09-01', pekerjaan: 'Supply CCTV 24 Unit', client: 'PT Pertamina (Persero)',
    nilai: 120000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-10-05', pic: 'Budi Santoso',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 50% setelah PO', persen: 50, nilai: 60000000, tanggal_jadwal: '2025-09-15', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't2', no: 2, deskripsi: 'Pelunasan setelah BAST', persen: 50, nilai: 60000000, tanggal_jadwal: '2025-10-20', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-004', tanggal: '2025-09-10', pekerjaan: 'Maintenance AC Server Room', client: 'PT PLN (Persero)',
    nilai: 32000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-09-30', pic: 'Sri Mulyati',
    termin: [
      { id: 't1', no: 1, deskripsi: 'Pembayaran setelah BAST', persen: 100, nilai: 32000000, tanggal_jadwal: '2025-10-15', tanggal_invoice: '2025-10-02', tanggal_faktur_pajak: '2025-10-05', tanggal_bayar: '2025-10-25', bukti_bayar: 'TF_BNI_02102025.pdf' }
    ]
  },
  {
    id: 'SPK-2025-005', tanggal: '2025-09-15', pekerjaan: 'Renovasi Lobby Cabang Sudirman', client: 'PT Bank Mandiri Tbk',
    nilai: 250000000, status_pekerjaan: 'On Progress', tanggal_selesai: null, pic: 'Andi Wijaya',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 20%', persen: 20, nilai: 50000000, tanggal_jadwal: '2025-09-25', tanggal_invoice: '2025-09-20', tanggal_faktur_pajak: '2025-09-22', tanggal_bayar: '2025-10-05', bukti_bayar: 'TF_Mandiri_20092025.pdf' },
      { id: 't2', no: 2, deskripsi: 'Progress 40% (struktur selesai)', persen: 40, nilai: 100000000, tanggal_jadwal: '2025-11-15', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't3', no: 3, deskripsi: 'Progress 30% (finishing)', persen: 30, nilai: 75000000, tanggal_jadwal: '2025-12-30', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't4', no: 4, deskripsi: 'Pelunasan 10% setelah BAST', persen: 10, nilai: 25000000, tanggal_jadwal: '2026-02-15', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-006', tanggal: '2025-09-22', pekerjaan: 'Pengadaan Toner Printer 50 unit', client: 'PT Telkom Indonesia',
    nilai: 18750000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-10-10', pic: 'Sri Mulyati',
    termin: [
      { id: 't1', no: 1, deskripsi: 'Pembayaran 100%', persen: 100, nilai: 18750000, tanggal_jadwal: '2025-10-25', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-007', tanggal: '2025-10-01', pekerjaan: 'Audit Keamanan Jaringan', client: 'PT Pertamina (Persero)',
    nilai: 95000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-10-28', pic: 'Budi Santoso',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 40%', persen: 40, nilai: 38000000, tanggal_jadwal: '2025-10-10', tanggal_invoice: '2025-10-08', tanggal_faktur_pajak: '2025-10-10', tanggal_bayar: '2025-10-22', bukti_bayar: 'TF_BCA_08102025.pdf' },
      { id: 't2', no: 2, deskripsi: 'Pelunasan 60% setelah report', persen: 60, nilai: 57000000, tanggal_jadwal: '2025-11-10', tanggal_invoice: '2025-11-01', tanggal_faktur_pajak: '2025-11-03', tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-008', tanggal: '2025-10-05', pekerjaan: 'Instalasi Genset 250 KVA', client: 'PT PLN (Persero)',
    nilai: 185000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-11-15', pic: 'Andi Wijaya',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 30%', persen: 30, nilai: 55500000, tanggal_jadwal: '2025-10-15', tanggal_invoice: '2025-10-12', tanggal_faktur_pajak: '2025-10-14', tanggal_bayar: '2025-10-28', bukti_bayar: 'TF_Mandiri_12102025.pdf' },
      { id: 't2', no: 2, deskripsi: 'Progress 50% setelah barang tiba', persen: 50, nilai: 92500000, tanggal_jadwal: '2025-11-05', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't3', no: 3, deskripsi: 'Pelunasan 20% setelah BAST', persen: 20, nilai: 37000000, tanggal_jadwal: '2025-11-25', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-009', tanggal: '2025-10-12', pekerjaan: 'Maintenance UPS Data Center', client: 'PT Bank Mandiri Tbk',
    nilai: 42000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-11-08', pic: 'Sri Mulyati',
    termin: [
      { id: 't1', no: 1, deskripsi: 'Pembayaran 100% setelah BAST', persen: 100, nilai: 42000000, tanggal_jadwal: '2025-11-20', tanggal_invoice: '2025-11-10', tanggal_faktur_pajak: '2025-11-12', tanggal_bayar: '2025-11-30', bukti_bayar: 'TF_Mandiri_10112025.pdf' }
    ]
  },
  {
    id: 'SPK-2025-010', tanggal: '2025-10-20', pekerjaan: 'Supply & Install Access Door', client: 'PT Telkom Indonesia',
    nilai: 56500000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-11-18', pic: 'Budi Santoso',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 50%', persen: 50, nilai: 28250000, tanggal_jadwal: '2025-10-30', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't2', no: 2, deskripsi: 'Pelunasan 50%', persen: 50, nilai: 28250000, tanggal_jadwal: '2025-11-30', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-011', tanggal: '2025-11-01', pekerjaan: 'Cleaning Service Q4', client: 'PT Pertamina (Persero)',
    nilai: 28000000, status_pekerjaan: 'On Progress', tanggal_selesai: null, pic: 'Sri Mulyati',
    termin: [
      { id: 't1', no: 1, deskripsi: 'Bulan November', persen: 33.33, nilai: 9333000, tanggal_jadwal: '2025-12-05', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't2', no: 2, deskripsi: 'Bulan Desember', persen: 33.33, nilai: 9333000, tanggal_jadwal: '2026-01-05', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't3', no: 3, deskripsi: 'Bulan Januari', persen: 33.34, nilai: 9334000, tanggal_jadwal: '2026-02-05', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
  {
    id: 'SPK-2025-012', tanggal: '2025-11-10', pekerjaan: 'Pengadaan Laptop 15 Unit', client: 'PT PLN (Persero)',
    nilai: 225000000, status_pekerjaan: 'Selesai', tanggal_selesai: '2025-12-05', pic: 'Andi Wijaya',
    termin: [
      { id: 't1', no: 1, deskripsi: 'DP 30% saat PO', persen: 30, nilai: 67500000, tanggal_jadwal: '2025-11-20', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null },
      { id: 't2', no: 2, deskripsi: 'Pelunasan 70% setelah BAST', persen: 70, nilai: 157500000, tanggal_jadwal: '2025-12-20', tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null }
    ]
  },
];

const fmt = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const fmtShort = (n) => {
  if (n >= 1_000_000_000) return 'Rp ' + (n / 1_000_000_000).toFixed(2) + 'M';
  if (n >= 1_000_000) return 'Rp ' + (n / 1_000_000).toFixed(1) + 'jt';
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
};

const TODAY = new Date('2026-01-15');
const daysSince = (dateStr) => {
  if (!dateStr) return 0;
  return Math.floor((TODAY - new Date(dateStr)) / (1000 * 60 * 60 * 24));
};
const daysUntil = (dateStr) => {
  if (!dateStr) return 0;
  return Math.floor((new Date(dateStr) - TODAY) / (1000 * 60 * 60 * 24));
};

const getTerminStatus = (t) => {
  if (t.tanggal_bayar && t.bukti_bayar) return { key: 'lunas', label: 'Lunas', color: '#2d6a4f', bg: '#d8f3dc' };
  if (t.tanggal_bayar) return { key: 'bayar_no_bukti', label: 'Bayar (No Bukti)', color: '#92400e', bg: '#fef3c7' };
  if (t.tanggal_faktur_pajak) return { key: 'menunggu_bayar', label: 'Menunggu Bayar', color: '#5c3d99', bg: '#e8def8' };
  if (t.tanggal_invoice) return { key: 'menunggu_pajak', label: 'Menunggu Faktur Pajak', color: '#1e40af', bg: '#dbeafe' };
  const overdue = daysUntil(t.tanggal_jadwal) < 0;
  if (overdue) return { key: 'overdue', label: 'Overdue Invoice', color: '#991b1b', bg: '#fecaca' };
  const dueSoon = daysUntil(t.tanggal_jadwal) <= 7;
  if (dueSoon) return { key: 'due_soon', label: 'Segera', color: '#a04a1f', bg: '#fde7d4' };
  return { key: 'jadwal', label: 'Terjadwal', color: '#64748b', bg: '#f1f5f9' };
};

export default function SPKApp() {
  const [data, setData] = useState(initialSPKData);
  const [activeView, setActiveView] = useState('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTerminModal, setShowTerminModal] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSPK, setExpandedSPK] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysisDone, setAiAnalysisDone] = useState(false);

  const allTermin = useMemo(() => {
    const arr = [];
    data.forEach(spk => {
      spk.termin.forEach(t => arr.push({ ...t, spkId: spk.id, pekerjaan: spk.pekerjaan, client: spk.client, pic: spk.pic, status_pekerjaan: spk.status_pekerjaan, totalTermin: spk.termin.length }));
    });
    return arr;
  }, [data]);

  const stats = useMemo(() => {
    const totalKontrak = data.reduce((s, d) => s + d.nilai, 0);
    const lunas = allTermin.filter(t => t.tanggal_bayar && t.bukti_bayar);
    const lunasValue = lunas.reduce((s, t) => s + t.nilai, 0);
    const belumInvoice = allTermin.filter(t => !t.tanggal_invoice);
    const belumInvoiceValue = belumInvoice.reduce((s, t) => s + t.nilai, 0);
    const sudahInvoiceBelumBayar = allTermin.filter(t => t.tanggal_invoice && !t.tanggal_bayar);
    const sudahInvoiceBelumBayarValue = sudahInvoiceBelumBayar.reduce((s, t) => s + t.nilai, 0);
    const overdue = allTermin.filter(t => !t.tanggal_invoice && daysUntil(t.tanggal_jadwal) < 0);
    const overdueValue = overdue.reduce((s, t) => s + t.nilai, 0);
    return { totalKontrak, lunas, lunasValue, belumInvoice, belumInvoiceValue, sudahInvoiceBelumBayar, sudahInvoiceBelumBayarValue, overdue, overdueValue };
  }, [data, allTermin]);

  const aiInsights = useMemo(() => {
    const overdueTermin = allTermin
      .filter(t => !t.tanggal_invoice && daysUntil(t.tanggal_jadwal) < 0 && t.status_pekerjaan === 'Selesai')
      .sort((a, b) => daysUntil(a.tanggal_jadwal) - daysUntil(b.tanggal_jadwal));
    const upcomingTermin = allTermin
      .filter(t => !t.tanggal_invoice && daysUntil(t.tanggal_jadwal) >= 0 && daysUntil(t.tanggal_jadwal) <= 14)
      .sort((a, b) => daysUntil(a.tanggal_jadwal) - daysUntil(b.tanggal_jadwal));
    const agingInvoice = allTermin
      .filter(t => t.tanggal_invoice && !t.tanggal_bayar && daysSince(t.tanggal_invoice) > 30)
      .sort((a, b) => daysSince(b.tanggal_invoice) - daysSince(a.tanggal_invoice));
    const noBuktiBayar = allTermin.filter(t => t.tanggal_bayar && !t.bukti_bayar);
    return {
      overdueTermin, overdueValue: overdueTermin.reduce((s, t) => s + t.nilai, 0),
      upcomingTermin, upcomingValue: upcomingTermin.reduce((s, t) => s + t.nilai, 0),
      agingInvoice, agingValue: agingInvoice.reduce((s, t) => s + t.nilai, 0),
      noBuktiBayar
    };
  }, [allTermin]);

  const filteredData = useMemo(() => {
    return data.filter(d => {
      if (searchQuery && !d.pekerjaan.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !d.id.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !d.client.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterStatus === 'unbilled') return d.termin.some(t => !t.tanggal_invoice);
      if (filterStatus === 'unpaid') return d.termin.some(t => t.tanggal_invoice && !t.tanggal_bayar);
      if (filterStatus === 'paid') return d.termin.every(t => t.tanggal_bayar && t.bukti_bayar);
      if (filterStatus === 'progress') return d.status_pekerjaan === 'On Progress';
      return true;
    });
  }, [data, searchQuery, filterStatus]);

  const runAIAnalysis = () => {
    setAiAnalyzing(true);
    setAiAnalysisDone(false);
    setTimeout(() => { setAiAnalyzing(false); setAiAnalysisDone(true); }, 2000);
  };

  const updateTermin = (spkId, terminId, updates) => {
    setData(prev => prev.map(spk => {
      if (spk.id !== spkId) return spk;
      return { ...spk, termin: spk.termin.map(t => t.id === terminId ? { ...t, ...updates } : t) };
    }));
  };

  const addNewSPK = (newSPK) => {
    setData(prev => [newSPK, ...prev]);
    setShowAddModal(false);
  };

  return (
    <div className="min-h-screen" style={{ background: '#FAF7F2', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:wght@600;700;800&display=swap');
        .font-display { font-family: 'Fraunces', serif; }
        @keyframes pulse-soft { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes slide-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .animate-pulse-soft { animation: pulse-soft 2s ease-in-out infinite; }
        .animate-slide-up { animation: slide-up 0.4s ease-out; }
        .shimmer { background: linear-gradient(90deg, #f0e9dd 25%, #faf7f2 50%, #f0e9dd 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
      `}</style>

      <header className="bg-white border-b border-stone-200/60 sticky top-0 z-40 backdrop-blur-sm bg-white/95">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1a3a52 0%, #2d5878 100%)' }}>
              <span className="text-white font-bold text-lg font-display">S</span>
            </div>
            <div>
              <div className="font-display text-xl font-bold" style={{ color: '#1a3a52' }}>SPKFlow</div>
              <div className="text-[11px] text-stone-500 -mt-1">Vendor Operations OS</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg hover:bg-stone-100 transition">
              <Bell size={18} className="text-stone-600" />
              {(aiInsights.overdueTermin.length + aiInsights.agingInvoice.length) > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: '#d97757' }}></span>
              )}
            </button>
            <div className="flex items-center gap-2 pl-3 border-l border-stone-200">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center text-xs font-bold text-amber-900">G</div>
              <div className="text-sm">
                <div className="font-semibold text-stone-800">Giovanni</div>
                <div className="text-[11px] text-stone-500">PT Mitra Solusi (Demo)</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-stone-200/60">
        <div className="max-w-7xl mx-auto px-6 flex gap-1 overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
            { id: 'spk', label: 'Daftar SPK', icon: FileText },
            { id: 'schedule', label: 'Jadwal Pembayaran', icon: Calendar, badge: aiInsights.upcomingTermin.length },
            { id: 'ai', label: 'AI Insights', icon: Sparkles, badge: aiInsights.overdueTermin.length },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} onClick={() => setActiveView(tab.id)}
                className={`relative px-5 py-3 text-sm font-medium flex items-center gap-2 transition whitespace-nowrap ${activeView === tab.id ? 'text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}>
                <Icon size={15} />
                {tab.label}
                {tab.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full text-white" style={{ background: tab.id === 'ai' ? '#d97757' : '#1a3a52' }}>
                    {tab.badge}
                  </span>
                )}
                {activeView === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ background: '#1a3a52' }}></div>}
              </button>
            );
          })}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeView === 'dashboard' && (
          <div className="space-y-6 animate-slide-up">
            <div className="rounded-2xl p-6 border relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #fef3eb 0%, #fde7d4 100%)', borderColor: '#f4c5a3' }}>
              <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #d97757, transparent)' }}></div>
              <div className="relative flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle size={16} style={{ color: '#a04a1f' }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#a04a1f' }}>Revenue at Risk</span>
                  </div>
                  <div className="font-display text-4xl font-bold mb-1" style={{ color: '#7a3614' }}>{fmtShort(stats.belumInvoiceValue)}</div>
                  <div className="text-sm text-stone-700 mb-4">
                    <span className="font-semibold">{stats.belumInvoice.length} termin pembayaran</span> belum di-invoice. {aiInsights.overdueTermin.length > 0 && <span className="font-semibold text-red-700">{aiInsights.overdueTermin.length} sudah overdue.</span>}
                  </div>
                  <button onClick={() => { setActiveView('ai'); runAIAnalysis(); }} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition" style={{ background: '#d97757' }}>
                    <Sparkles size={14} /> Lihat AI Recommendations <ChevronRight size={14} />
                  </button>
                </div>
                <div className="hidden md:block text-right">
                  <div className="text-xs text-stone-600 mb-1">Total Nilai Kontrak</div>
                  <div className="font-display text-2xl font-bold text-stone-800">{fmtShort(stats.totalKontrak)}</div>
                  <div className="text-xs text-stone-500 mt-1">{data.length} SPK • {allTermin.length} termin</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { label: 'Sudah Lunas', value: stats.lunasValue, count: stats.lunas.length, color: '#2d6a4f', bg: '#d8f3dc', icon: CheckCircle2 },
                { label: 'Belum Invoice', value: stats.belumInvoiceValue, count: stats.belumInvoice.length, color: '#a04a1f', bg: '#fde7d4', icon: AlertTriangle },
                { label: 'Invoice Belum Bayar', value: stats.sudahInvoiceBelumBayarValue, count: stats.sudahInvoiceBelumBayar.length, color: '#5c3d99', bg: '#e8def8', icon: Clock },
                { label: 'Overdue Invoice', value: stats.overdueValue, count: stats.overdue.length, color: '#991b1b', bg: '#fecaca', icon: Bell },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={i} className="bg-white rounded-xl p-5 border border-stone-200/80 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: s.bg }}>
                        <Icon size={16} style={{ color: s.color }} />
                      </div>
                      <span className="text-xs text-stone-400 font-medium">{s.count} termin</span>
                    </div>
                    <div className="text-xs text-stone-500 mb-1">{s.label}</div>
                    <div className="font-display text-2xl font-bold" style={{ color: s.color }}>{fmtShort(s.value)}</div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-stone-200/80">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-stone-800">Termin Pembayaran Mendatang</h3>
                  <p className="text-xs text-stone-500 mt-0.5">14 hari ke depan — total {fmtShort(aiInsights.upcomingValue)}</p>
                </div>
                <button onClick={() => setActiveView('schedule')} className="text-xs font-semibold hover:underline" style={{ color: '#1a3a52' }}>Lihat semua →</button>
              </div>
              {aiInsights.upcomingTermin.length === 0 ? (
                <div className="text-sm text-stone-400 py-4 text-center">Tidak ada termin yang jatuh tempo dalam 14 hari ke depan</div>
              ) : (
                <div className="space-y-2">
                  {aiInsights.upcomingTermin.slice(0, 4).map(t => (
                    <div key={`${t.spkId}-${t.id}`} className="flex items-center justify-between py-2 border-b border-stone-100 last:border-0">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg flex flex-col items-center justify-center flex-shrink-0" style={{ background: '#fef3eb' }}>
                          <div className="text-[10px] font-semibold uppercase" style={{ color: '#a04a1f' }}>{new Date(t.tanggal_jadwal).toLocaleDateString('id-ID', { month: 'short' })}</div>
                          <div className="text-sm font-bold leading-none" style={{ color: '#7a3614' }}>{new Date(t.tanggal_jadwal).getDate()}</div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-stone-800 truncate">{t.pekerjaan}</div>
                          <div className="text-xs text-stone-500">Termin {t.no} • {t.deskripsi}</div>
                        </div>
                      </div>
                      <div className="text-right ml-3 flex-shrink-0">
                        <div className="font-semibold text-sm text-stone-800">{fmtShort(t.nilai)}</div>
                        <div className="text-xs" style={{ color: daysUntil(t.tanggal_jadwal) <= 3 ? '#d97757' : '#64748b' }}>
                          {daysUntil(t.tanggal_jadwal) === 0 ? 'Hari ini' : `${daysUntil(t.tanggal_jadwal)} hari lagi`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === 'spk' && (
          <div className="animate-slide-up">
            <div className="flex flex-col md:flex-row gap-3 mb-5">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input type="text" placeholder="Cari SPK, pekerjaan, atau client…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 transition" />
              </div>
              <div className="flex gap-2">
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2.5 bg-white border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400">
                  <option value="all">Semua Status</option>
                  <option value="unbilled">⚠️ Ada Termin Belum Invoice</option>
                  <option value="unpaid">⏳ Ada Termin Belum Dibayar</option>
                  <option value="paid">✓ Semua Termin Lunas</option>
                  <option value="progress">→ On Progress</option>
                </select>
                <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition hover:opacity-90" style={{ background: '#1a3a52' }}>
                  <Plus size={16} /> SPK Baru
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {filteredData.map(spk => {
                const lunas = spk.termin.filter(t => t.tanggal_bayar && t.bukti_bayar).length;
                const total = spk.termin.length;
                const progress = (lunas / total) * 100;
                const hasOverdue = spk.termin.some(t => !t.tanggal_invoice && daysUntil(t.tanggal_jadwal) < 0 && spk.status_pekerjaan === 'Selesai');
                const isExpanded = expandedSPK === spk.id;
                return (
                  <div key={spk.id} className={`bg-white rounded-xl border ${hasOverdue ? 'border-orange-300' : 'border-stone-200/80'} overflow-hidden hover:shadow-md transition`}>
                    <div className="p-4 cursor-pointer hover:bg-stone-50/50 transition" onClick={() => setExpandedSPK(isExpanded ? null : spk.id)}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-stone-700">{spk.id}</span>
                            <Badge label={spk.status_pekerjaan} type={spk.status_pekerjaan === 'Selesai' ? 'success' : 'progress'} />
                            {hasOverdue && <Badge label="Ada Overdue" type="danger" />}
                            <span className="text-xs text-stone-400">{total} termin</span>
                          </div>
                          <div className="font-semibold text-stone-800">{spk.pekerjaan}</div>
                          <div className="text-xs text-stone-500 mt-0.5">{spk.client} • PIC: {spk.pic}</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-display text-lg font-bold text-stone-800">{fmtShort(spk.nilai)}</div>
                          <div className="text-xs text-stone-500">{lunas}/{total} termin lunas</div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: progress + '%', background: 'linear-gradient(90deg, #2d6a4f, #52b788)' }}></div>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-stone-200/80 bg-stone-50/40 p-4 animate-slide-up">
                        <div className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">Jadwal Pembayaran ({spk.termin.length} termin)</div>
                        <div className="space-y-2">
                          {spk.termin.map(t => {
                            const status = getTerminStatus(t);
                            return (
                              <div key={t.id} className="bg-white rounded-lg p-3 border border-stone-200/60">
                                <div className="flex items-start justify-between gap-3 mb-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                      <span className="text-xs font-bold px-2 py-0.5 rounded text-white" style={{ background: '#1a3a52' }}>Termin {t.no}</span>
                                      <span className="text-xs text-stone-600 font-semibold">{t.persen}%</span>
                                      <Badge label={status.label} type="custom" customStyle={{ background: status.bg, color: status.color }} />
                                    </div>
                                    <div className="text-sm text-stone-800 font-medium">{t.deskripsi}</div>
                                    <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                                      <Calendar size={11} /> Jadwal Invoice: {new Date(t.tanggal_jadwal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                                    </div>
                                  </div>
                                  <div className="text-right flex-shrink-0">
                                    <div className="font-semibold text-stone-800">{fmtShort(t.nilai)}</div>
                                    <button onClick={(e) => { e.stopPropagation(); setShowTerminModal({ spkId: spk.id, terminId: t.id }); }}
                                      className="text-xs mt-1 px-2 py-1 rounded font-semibold hover:opacity-80 transition flex items-center gap-1 text-white" style={{ background: '#1a3a52' }}>
                                      <Edit3 size={11} /> Update
                                    </button>
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-stone-100">
                                  <TerminStep label="Invoice" date={t.tanggal_invoice} icon={FileText} />
                                  <TerminStep label="Faktur Pajak" date={t.tanggal_faktur_pajak} icon={Receipt} />
                                  <TerminStep label="Bayar" date={t.tanggal_bayar} icon={Banknote} />
                                  <TerminStep label="Bukti Bayar" date={t.bukti_bayar ? '✓' : null} icon={FileCheck} isFile={!!t.bukti_bayar} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {filteredData.length === 0 && (
              <div className="bg-white rounded-xl border border-stone-200/80 p-12 text-center text-stone-400 text-sm">Tidak ada SPK yang cocok.</div>
            )}
            <div className="mt-3 text-xs text-stone-500 px-1">Menampilkan {filteredData.length} dari {data.length} SPK • Klik SPK untuk lihat termin pembayaran</div>
          </div>
        )}

        {activeView === 'schedule' && (
          <div className="animate-slide-up">
            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold text-stone-800">Jadwal Pembayaran</h2>
              <p className="text-sm text-stone-500 mt-1">Semua termin pembayaran dari semua SPK, diurutkan berdasarkan jadwal invoice</p>
            </div>
            <div className="bg-white rounded-xl border border-stone-200/80 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200" style={{ background: '#FAF7F2' }}>
                      <th className="text-left px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">Jadwal</th>
                      <th className="text-left px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">SPK / Termin</th>
                      <th className="text-left px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">Client</th>
                      <th className="text-right px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">Nilai</th>
                      <th className="text-center px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">Status</th>
                      <th className="text-center px-4 py-3 font-semibold text-stone-600 text-xs uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...allTermin].sort((a, b) => new Date(a.tanggal_jadwal) - new Date(b.tanggal_jadwal)).map(t => {
                      const status = getTerminStatus(t);
                      const overdue = !t.tanggal_invoice && daysUntil(t.tanggal_jadwal) < 0 && t.status_pekerjaan === 'Selesai';
                      return (
                        <tr key={`${t.spkId}-${t.id}`} className={`border-b border-stone-100 last:border-0 hover:bg-stone-50/70 transition ${overdue ? 'bg-orange-50/30' : ''}`}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="text-xs font-semibold text-stone-700">{new Date(t.tanggal_jadwal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                            <div className="text-[10px]" style={{ color: overdue ? '#991b1b' : daysUntil(t.tanggal_jadwal) <= 7 ? '#a04a1f' : '#94a3b8' }}>
                              {daysUntil(t.tanggal_jadwal) < 0 ? `${Math.abs(daysUntil(t.tanggal_jadwal))} hari lalu` : daysUntil(t.tanggal_jadwal) === 0 ? 'Hari ini' : `${daysUntil(t.tanggal_jadwal)} hari lagi`}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-stone-800 font-medium max-w-xs truncate">{t.pekerjaan}</div>
                            <div className="text-xs text-stone-500 font-mono">{t.spkId} • Termin {t.no}/{t.totalTermin} ({t.persen}%)</div>
                          </td>
                          <td className="px-4 py-3 text-stone-600 text-xs">{t.client}</td>
                          <td className="px-4 py-3 text-right font-semibold text-stone-800 font-mono text-xs whitespace-nowrap">{fmtShort(t.nilai)}</td>
                          <td className="px-4 py-3 text-center">
                            <Badge label={status.label} type="custom" customStyle={{ background: status.bg, color: status.color }} />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button onClick={() => setShowTerminModal({ spkId: t.spkId, terminId: t.id })}
                              className="text-xs px-2.5 py-1 rounded-md font-semibold hover:opacity-80 transition text-white" style={{ background: '#1a3a52' }}>Update</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeView === 'ai' && (
          <div className="space-y-6 animate-slide-up">
            <div className="rounded-2xl p-6 border relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a3a52 0%, #2d5878 100%)' }}>
              <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #fff, transparent)' }}></div>
              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center backdrop-blur-sm"><Sparkles size={16} className="text-white" /></div>
                  <div>
                    <div className="text-white/70 text-xs font-medium uppercase tracking-wider">AI Analysis</div>
                    <h2 className="font-display text-2xl font-bold text-white">Revenue Recovery Engine</h2>
                  </div>
                </div>
                <p className="text-white/80 text-sm max-w-2xl mb-5">AI menganalisis seluruh termin pembayaran dan mengidentifikasi action prioritas — overdue invoice, termin mendatang, dan invoice aging.</p>
                {!aiAnalysisDone && !aiAnalyzing && (
                  <button onClick={runAIAnalysis} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-sm font-semibold hover:bg-stone-50 transition" style={{ color: '#1a3a52' }}>
                    <Zap size={14} /> Run Analysis Now
                  </button>
                )}
                {aiAnalyzing && (
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/20 backdrop-blur-sm text-white text-sm font-semibold">
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                    AI sedang analisa data Anda…
                  </div>
                )}
                {aiAnalysisDone && (
                  <div className="inline-flex items-center gap-2 text-white/90 text-sm">
                    <CheckCircle2 size={14} /> Analisis selesai • {new Date().toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                )}
              </div>
            </div>

            {aiAnalyzing && <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="h-32 rounded-xl shimmer"></div>)}</div>}

            {aiAnalysisDone && (
              <>
                {aiInsights.overdueTermin.length > 0 && (
                  <InsightCard priority="urgent" title={`${aiInsights.overdueTermin.length} termin overdue — invoice belum dikirim`}
                    subtitle={`Total ${fmtShort(aiInsights.overdueValue)} sudah lewat jadwal invoice. Pekerjaan sudah selesai tapi belum ditagih.`}
                    recommendation="Prioritaskan kirim invoice hari ini. Setiap hari delay = cash flow tertahan.">
                    <div className="space-y-2 mt-3">
                      {aiInsights.overdueTermin.map(t => (
                        <div key={`${t.spkId}-${t.id}`} className="flex items-center justify-between bg-white rounded-lg p-3 border border-stone-200/60 gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-mono text-xs font-semibold text-stone-700">{t.spkId}</span>
                              <span className="text-xs px-2 py-0.5 rounded font-medium" style={{ background: '#fecaca', color: '#991b1b' }}>{Math.abs(daysUntil(t.tanggal_jadwal))} hari overdue</span>
                              <span className="text-xs text-stone-500">Termin {t.no}</span>
                            </div>
                            <div className="text-sm text-stone-800 truncate">{t.pekerjaan}</div>
                            <div className="text-xs text-stone-500">{t.client} • {t.deskripsi}</div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="text-right">
                              <div className="font-semibold text-sm" style={{ color: '#991b1b' }}>{fmtShort(t.nilai)}</div>
                            </div>
                            <button onClick={() => setShowTerminModal({ spkId: t.spkId, terminId: t.id })}
                              className="px-3 py-1.5 rounded-md text-white text-xs font-semibold hover:opacity-90 transition flex items-center gap-1" style={{ background: '#d97757' }}>
                              <Send size={12} /> Update
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </InsightCard>
                )}

                {aiInsights.upcomingTermin.length > 0 && (
                  <InsightCard priority="warning" title={`${aiInsights.upcomingTermin.length} termin akan jatuh tempo dalam 14 hari`}
                    subtitle={`Total ${fmtShort(aiInsights.upcomingValue)} perlu disiapkan invoice-nya`}
                    recommendation="Mulai siapkan dokumen pendukung dan draft invoice agar bisa dikirim tepat di tanggal jadwal.">
                    <div className="space-y-2 mt-3">
                      {aiInsights.upcomingTermin.slice(0, 5).map(t => (
                        <div key={`${t.spkId}-${t.id}`} className="flex items-center justify-between bg-white rounded-lg p-3 border border-stone-200/60 gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-mono text-xs font-semibold text-stone-700">{t.spkId}</span>
                              <span className="text-xs px-2 py-0.5 rounded font-medium" style={{ background: '#fde7d4', color: '#a04a1f' }}>
                                {daysUntil(t.tanggal_jadwal) === 0 ? 'Hari ini' : `${daysUntil(t.tanggal_jadwal)} hari lagi`}
                              </span>
                              <span className="text-xs text-stone-500">Termin {t.no}</span>
                            </div>
                            <div className="text-sm text-stone-800 truncate">{t.pekerjaan}</div>
                            <div className="text-xs text-stone-500">{t.client} • {t.deskripsi}</div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-semibold text-sm" style={{ color: '#a04a1f' }}>{fmtShort(t.nilai)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </InsightCard>
                )}

                {aiInsights.agingInvoice.length > 0 && (
                  <InsightCard priority="warning" title={`${aiInsights.agingInvoice.length} invoice menunggu pembayaran > 30 hari`}
                    subtitle={`Total ${fmtShort(aiInsights.agingValue)} di luar normal payment term`}
                    recommendation="Saatnya kirim follow-up reminder ke PIC client. AI bisa generate template email follow-up yang sopan tapi firm.">
                    <div className="space-y-2 mt-3">
                      {aiInsights.agingInvoice.map(t => (
                        <div key={`${t.spkId}-${t.id}`} className="flex items-center justify-between bg-white rounded-lg p-3 border border-stone-200/60 gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-mono text-xs font-semibold text-stone-700">{t.spkId}</span>
                              <span className="text-xs px-2 py-0.5 rounded font-medium" style={{ background: '#e8def8', color: '#5c3d99' }}>Invoice {daysSince(t.tanggal_invoice)} hari lalu</span>
                            </div>
                            <div className="text-sm text-stone-800 truncate">{t.pekerjaan}</div>
                            <div className="text-xs text-stone-500">{t.client} • PIC: {t.pic}</div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-semibold text-sm" style={{ color: '#5c3d99' }}>{fmtShort(t.nilai)}</div>
                            <button className="text-xs mt-1 px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 transition font-medium text-stone-700">Send Reminder</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </InsightCard>
                )}

                {aiInsights.noBuktiBayar.length > 0 && (
                  <InsightCard priority="info" title={`${aiInsights.noBuktiBayar.length} pembayaran belum ada bukti transfer`}
                    subtitle="Status sudah 'bayar' tapi bukti transfer belum di-upload — penting untuk audit & rekonsiliasi"
                    recommendation="Upload bukti transfer untuk completeness data audit. Bisa dilakukan dari menu Update Termin." />
                )}

                <InsightCard priority="info" title="Pattern detected: Multi-termin SPK lebih cepat dibayar"
                  subtitle="SPK dengan 2-3 termin pembayaran rata-rata lunas 18 hari lebih cepat dibanding lump sum"
                  recommendation="Pertimbangkan negosiasi termin pembayaran (DP + progress + pelunasan) untuk SPK > Rp 50jt agar cash flow lebih sehat." />
              </>
            )}
          </div>
        )}
      </main>

      {showTerminModal && (() => {
        const spk = data.find(s => s.id === showTerminModal.spkId);
        const termin = spk.termin.find(t => t.id === showTerminModal.terminId);
        return <UpdateTerminModal spk={spk} termin={termin} onClose={() => setShowTerminModal(null)}
          onUpdate={(updates) => { updateTermin(showTerminModal.spkId, showTerminModal.terminId, updates); setShowTerminModal(null); }} />;
      })()}

      {showAddModal && <AddSPKModal onClose={() => setShowAddModal(false)} onAdd={addNewSPK} />}
    </div>
  );
}

function Badge({ label, type, customStyle }) {
  const styles = {
    success: { bg: '#d8f3dc', color: '#2d6a4f' },
    warning: { bg: '#fde7d4', color: '#a04a1f' },
    danger: { bg: '#fecaca', color: '#991b1b' },
    progress: { bg: '#dbeafe', color: '#1e40af' },
    neutral: { bg: '#f1f5f9', color: '#64748b' },
  };
  const s = type === 'custom' ? customStyle : (styles[type] || styles.neutral);
  return <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap" style={{ background: s.bg, color: s.color }}>{label}</span>;
}

function TerminStep({ label, date, icon: Icon, isFile }) {
  const isDone = !!date;
  return (
    <div className={`text-center p-2 rounded ${isDone ? '' : ''}`} style={{ background: isDone ? '#d8f3dc' : '#f8fafc' }}>
      <div className="flex items-center justify-center gap-1 mb-0.5">
        <Icon size={11} style={{ color: isDone ? '#2d6a4f' : '#94a3b8' }} />
        <span className="text-[10px] font-semibold" style={{ color: isDone ? '#2d6a4f' : '#94a3b8' }}>{label}</span>
      </div>
      <div className="text-[10px]" style={{ color: isDone ? '#2d6a4f' : '#94a3b8' }}>
        {isFile ? '✓ Uploaded' : (date ? new Date(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '—')}
      </div>
    </div>
  );
}

function InsightCard({ priority, title, subtitle, recommendation, children }) {
  const styles = {
    urgent: { bg: '#fef3eb', border: '#f4c5a3', accent: '#d97757', label: 'URGENT', labelBg: '#d97757' },
    warning: { bg: '#f3f0fa', border: '#d1c4e9', accent: '#5c3d99', label: 'NEEDS ATTENTION', labelBg: '#5c3d99' },
    info: { bg: '#f0f7ff', border: '#bcdefa', accent: '#1a3a52', label: 'INSIGHT', labelBg: '#1a3a52' },
  };
  const s = styles[priority];
  return (
    <div className="rounded-2xl p-5 border" style={{ background: s.bg, borderColor: s.border }}>
      <div className="flex items-start gap-3 mb-2">
        <span className="px-2 py-1 rounded text-[10px] font-bold tracking-wider text-white" style={{ background: s.labelBg }}>{s.label}</span>
      </div>
      <h4 className="font-display text-lg font-bold mb-1" style={{ color: s.accent }}>{title}</h4>
      <p className="text-sm text-stone-700 mb-2">{subtitle}</p>
      <p className="text-xs text-stone-600 italic mb-1">→ {recommendation}</p>
      {children}
    </div>
  );
}

function Modal({ children, onClose, size = 'md' }) {
  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white rounded-2xl ${widths[size]} w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl animate-slide-up`} onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function UpdateTerminModal({ spk, termin, onClose, onUpdate }) {
  const [tglInvoice, setTglInvoice] = useState(termin.tanggal_invoice || '');
  const [tglFakturPajak, setTglFakturPajak] = useState(termin.tanggal_faktur_pajak || '');
  const [tglBayar, setTglBayar] = useState(termin.tanggal_bayar || '');
  const [buktiBayar, setBuktiBayar] = useState(termin.bukti_bayar || null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) setBuktiBayar(file.name);
  };

  const handleSave = () => {
    onUpdate({
      tanggal_invoice: tglInvoice || null,
      tanggal_faktur_pajak: tglFakturPajak || null,
      tanggal_bayar: tglBayar || null,
      bukti_bayar: buktiBayar
    });
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-start justify-between mb-4 gap-3">
        <div className="min-w-0">
          <div className="font-mono text-xs font-semibold text-stone-500 mb-1">{spk.id} • Termin {termin.no} dari {spk.termin.length}</div>
          <h3 className="font-display text-xl font-bold text-stone-800">{termin.deskripsi}</h3>
          <div className="text-sm text-stone-600 mt-1 truncate">{spk.pekerjaan}</div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 flex-shrink-0"><X size={18} className="text-stone-500" /></button>
      </div>

      <div className="rounded-lg p-3 mb-4" style={{ background: '#FAF7F2' }}>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div><div className="text-stone-500 mb-0.5">Nilai Termin</div><div className="font-semibold text-stone-800">{fmt(termin.nilai)}</div></div>
          <div><div className="text-stone-500 mb-0.5">Persentase</div><div className="font-semibold text-stone-800">{termin.persen}%</div></div>
          <div><div className="text-stone-500 mb-0.5">Jadwal Invoice</div><div className="font-semibold text-stone-800">{new Date(termin.tanggal_jadwal).toLocaleDateString('id-ID')}</div></div>
        </div>
      </div>

      <div className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">Update Tracking Pembayaran</div>

      <div className="space-y-3 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5"><FileText size={12} /> Tanggal Kirim Invoice</label>
            <input type="date" value={tglInvoice} onChange={(e) => setTglInvoice(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 focus:bg-white transition" />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5"><Receipt size={12} /> Tanggal Kirim Faktur Pajak</label>
            <input type="date" value={tglFakturPajak} onChange={(e) => setTglFakturPajak(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 focus:bg-white transition" />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5"><Banknote size={12} /> Tanggal Pembayaran Diterima</label>
          <input type="date" value={tglBayar} onChange={(e) => setTglBayar(e.target.value)}
            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 focus:bg-white transition" />
        </div>
        <div>
          <label className="text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5"><Upload size={12} /> Upload Bukti Pembayaran</label>
          {buktiBayar ? (
            <div className="flex items-center justify-between p-3 rounded-lg border-2 border-dashed gap-2" style={{ background: '#d8f3dc', borderColor: '#52b788' }}>
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck size={16} style={{ color: '#2d6a4f' }} className="flex-shrink-0" />
                <span className="text-sm font-medium truncate" style={{ color: '#2d6a4f' }}>{buktiBayar}</span>
              </div>
              <button onClick={() => setBuktiBayar(null)} className="p-1 rounded hover:bg-green-100 flex-shrink-0">
                <Trash2 size={14} style={{ color: '#2d6a4f' }} />
              </button>
            </div>
          ) : (
            <label className="block p-4 rounded-lg border-2 border-dashed border-stone-300 hover:border-stone-400 cursor-pointer transition text-center bg-stone-50/50">
              <Upload size={20} className="mx-auto mb-1 text-stone-400" />
              <div className="text-xs text-stone-600 font-medium">Klik untuk upload bukti transfer</div>
              <div className="text-[10px] text-stone-400 mt-0.5">PDF, JPG, PNG (max 5MB)</div>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} className="hidden" />
            </label>
          )}
        </div>
      </div>

      {tglBayar && !buktiBayar && (
        <div className="rounded-lg p-3 mb-4 flex items-start gap-2" style={{ background: '#fef3eb', border: '1px solid #f4c5a3' }}>
          <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" style={{ color: '#a04a1f' }} />
          <div className="text-xs">
            <div className="font-semibold mb-0.5" style={{ color: '#7a3614' }}>Tip</div>
            <div className="text-stone-700">Anda mengisi tanggal pembayaran tanpa bukti transfer. Disarankan upload bukti untuk audit trail.</div>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition">Batal</button>
        <button onClick={handleSave} className="flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition flex items-center justify-center gap-2" style={{ background: '#1a3a52' }}>
          <CheckCircle2 size={14} /> Simpan
        </button>
      </div>
    </Modal>
  );
}

function AddSPKModal({ onClose, onAdd }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    id: 'SPK-2026-' + String(Math.floor(Math.random() * 900) + 100),
    tanggal: '2026-01-15',
    pekerjaan: '',
    client: '',
    nilai: '',
    pic: '',
    status_pekerjaan: 'On Progress',
    tanggal_selesai: null
  });
  const [termin, setTermin] = useState([
    { id: 't1', no: 1, deskripsi: 'DP', persen: 30, nilai: 0, tanggal_jadwal: '' }
  ]);

  const nilaiNum = parseFloat(String(form.nilai).replace(/[^\d]/g, '')) || 0;

  useEffect(() => {
    setTermin(prev => prev.map(t => ({ ...t, nilai: (nilaiNum * t.persen) / 100 })));
  }, [nilaiNum]);

  const updateT = (idx, field, value) => {
    const updated = [...termin];
    updated[idx] = { ...updated[idx], [field]: value };
    if (field === 'persen') {
      updated[idx].nilai = (nilaiNum * parseFloat(value || 0)) / 100;
    }
    setTermin(updated);
  };

  const addT = () => {
    setTermin([...termin, { id: `t${termin.length + 1}`, no: termin.length + 1, deskripsi: '', persen: 0, nilai: 0, tanggal_jadwal: '' }]);
  };

  const removeT = (idx) => {
    if (termin.length === 1) return;
    setTermin(termin.filter((_, i) => i !== idx).map((t, i) => ({ ...t, no: i + 1, id: `t${i + 1}` })));
  };

  const totalPersen = termin.reduce((s, t) => s + parseFloat(t.persen || 0), 0);
  const validStep1 = form.pekerjaan && form.client && form.nilai && form.pic;
  const validStep2 = Math.abs(totalPersen - 100) < 0.5 && termin.every(t => t.deskripsi && t.tanggal_jadwal);

  const handleSubmit = () => {
    const newSPK = {
      ...form,
      nilai: nilaiNum,
      termin: termin.map(t => ({
        ...t,
        nilai: (nilaiNum * parseFloat(t.persen)) / 100,
        tanggal_invoice: null, tanggal_faktur_pajak: null, tanggal_bayar: null, bukti_bayar: null
      }))
    };
    onAdd(newSPK);
  };

  const applyPreset = (preset) => {
    if (preset === 'lump') {
      setTermin([{ id: 't1', no: 1, deskripsi: 'Pembayaran 100% setelah BAST', persen: 100, nilai: nilaiNum, tanggal_jadwal: '' }]);
    } else if (preset === '30-70') {
      setTermin([
        { id: 't1', no: 1, deskripsi: 'DP 30%', persen: 30, nilai: nilaiNum * 0.3, tanggal_jadwal: '' },
        { id: 't2', no: 2, deskripsi: 'Pelunasan 70% setelah BAST', persen: 70, nilai: nilaiNum * 0.7, tanggal_jadwal: '' }
      ]);
    } else if (preset === '30-40-30') {
      setTermin([
        { id: 't1', no: 1, deskripsi: 'DP 30%', persen: 30, nilai: nilaiNum * 0.3, tanggal_jadwal: '' },
        { id: 't2', no: 2, deskripsi: 'Progress 40%', persen: 40, nilai: nilaiNum * 0.4, tanggal_jadwal: '' },
        { id: 't3', no: 3, deskripsi: 'Pelunasan 30% setelah BAST', persen: 30, nilai: nilaiNum * 0.3, tanggal_jadwal: '' }
      ]);
    }
  };

  return (
    <Modal onClose={onClose} size="lg">
      <div className="flex items-start justify-between mb-4 gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-stone-800">Tambah SPK Baru</h3>
          <div className="text-sm text-stone-500 mt-0.5">Step {step} dari 2 — {step === 1 ? 'Detail SPK' : 'Jadwal Pembayaran'}</div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 flex-shrink-0"><X size={18} className="text-stone-500" /></button>
      </div>

      <div className="flex items-center gap-2 mb-5">
        <div className="flex-1 h-1 rounded-full overflow-hidden bg-stone-200">
          <div className="h-full transition-all" style={{ width: step === 1 ? '50%' : '100%', background: '#1a3a52' }}></div>
        </div>
      </div>

      {step === 1 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <FieldInput label="No SPK" value={form.id} onChange={v => setForm({ ...form, id: v })} />
            <FieldInput label="Tanggal SPK" type="date" value={form.tanggal} onChange={v => setForm({ ...form, tanggal: v })} />
            <div className="md:col-span-2">
              <FieldInput label="Nama Pekerjaan" value={form.pekerjaan} onChange={v => setForm({ ...form, pekerjaan: v })} placeholder="cth: Maintenance ATM Region Jakarta" />
            </div>
            <FieldInput label="Client" value={form.client} onChange={v => setForm({ ...form, client: v })} placeholder="cth: PT Bank Mandiri Tbk" />
            <FieldInput label="Nilai SPK (Rp)" value={form.nilai} onChange={v => setForm({ ...form, nilai: v })} placeholder="50000000" />
            <FieldInput label="PIC" value={form.pic} onChange={v => setForm({ ...form, pic: v })} placeholder="Nama PIC" />
            <div>
              <label className="text-xs font-semibold text-stone-700 mb-1 block">Status Pekerjaan</label>
              <select value={form.status_pekerjaan} onChange={(e) => setForm({ ...form, status_pekerjaan: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 focus:bg-white transition">
                <option>On Progress</option>
                <option>Selesai</option>
              </select>
            </div>
          </div>
          <div className="rounded-lg p-3 mb-4" style={{ background: '#FAF7F2' }}>
            <div className="flex items-start gap-2 text-xs text-stone-700">
              <Sparkles size={12} style={{ color: '#1a3a52' }} className="mt-0.5 flex-shrink-0" />
              <span><strong>Tip:</strong> Setelah ini, Anda akan diminta menentukan jadwal pembayaran (termin) — bisa 1 termin (lump sum) atau dipecah jadi DP, progress, dan pelunasan.</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition">Batal</button>
            <button onClick={() => setStep(2)} disabled={!validStep1}
              className="flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed" style={{ background: '#1a3a52' }}>
              Lanjut ke Termin <ChevronRight size={14} />
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="rounded-lg p-3 mb-4" style={{ background: '#FAF7F2' }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-stone-500">Nilai SPK</div>
                <div className="font-display text-lg font-bold text-stone-800">{fmt(nilaiNum)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-stone-500">Total Termin</div>
                <div className={`font-display text-lg font-bold ${Math.abs(totalPersen - 100) < 0.5 ? 'text-green-700' : 'text-orange-700'}`}>
                  {totalPersen.toFixed(1)}% / 100%
                </div>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <div className="text-xs font-semibold text-stone-600 mb-2">Quick preset:</div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => applyPreset('lump')} className="text-xs px-3 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50 font-medium">100% Lump Sum</button>
              <button onClick={() => applyPreset('30-70')} className="text-xs px-3 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50 font-medium">DP 30 + Pelunasan 70</button>
              <button onClick={() => applyPreset('30-40-30')} className="text-xs px-3 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50 font-medium">30 / 40 / 30 (BUMN style)</button>
            </div>
          </div>

          <div className="space-y-2 mb-4">
            {termin.map((t, idx) => (
              <div key={idx} className="bg-stone-50/60 rounded-lg p-3 border border-stone-200/60">
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: '#1a3a52' }}>{idx + 1}</div>
                  <div className="flex-1 grid grid-cols-12 gap-2">
                    <div className="col-span-12 md:col-span-5">
                      <label className="text-[10px] font-semibold text-stone-500 block mb-0.5">Deskripsi</label>
                      <input type="text" placeholder="cth: DP 30%" value={t.deskripsi}
                        onChange={(e) => updateT(idx, 'deskripsi', e.target.value)}
                        className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded text-xs focus:outline-none focus:border-stone-400" />
                    </div>
                    <div className="col-span-4 md:col-span-2">
                      <label className="text-[10px] font-semibold text-stone-500 block mb-0.5">Persen</label>
                      <div className="relative">
                        <input type="number" placeholder="30" value={t.persen}
                          onChange={(e) => updateT(idx, 'persen', e.target.value)}
                          className="w-full px-2 py-1.5 pr-5 bg-white border border-stone-200 rounded text-xs focus:outline-none focus:border-stone-400" />
                        <span className="absolute right-2 top-1/2 translate-y-0.5 text-xs text-stone-400">%</span>
                      </div>
                    </div>
                    <div className="col-span-8 md:col-span-3">
                      <label className="text-[10px] font-semibold text-stone-500 block mb-0.5">Jadwal Invoice</label>
                      <input type="date" value={t.tanggal_jadwal}
                        onChange={(e) => updateT(idx, 'tanggal_jadwal', e.target.value)}
                        className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded text-xs focus:outline-none focus:border-stone-400" />
                    </div>
                    <div className="col-span-12 md:col-span-2 flex items-end justify-between">
                      <div>
                        <div className="text-[10px] font-semibold text-stone-500">Nilai</div>
                        <div className="text-xs font-bold text-stone-700">{fmtShort(t.nilai)}</div>
                      </div>
                      {termin.length > 1 && (
                        <button onClick={() => removeT(idx)} className="p-1 rounded hover:bg-red-50">
                          <Trash2 size={12} className="text-red-500" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button onClick={addT} className="w-full mb-4 px-3 py-2 rounded-lg border-2 border-dashed border-stone-300 text-xs font-semibold text-stone-600 hover:bg-stone-50 hover:border-stone-400 transition flex items-center justify-center gap-2">
            <Plus size={14} /> Tambah Termin
          </button>

          {Math.abs(totalPersen - 100) >= 0.5 && (
            <div className="rounded-lg p-3 mb-4 flex items-start gap-2" style={{ background: '#fef3eb', border: '1px solid #f4c5a3' }}>
              <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" style={{ color: '#a04a1f' }} />
              <div className="text-xs text-stone-700">Total persentase termin harus 100% (saat ini {totalPersen.toFixed(1)}%)</div>
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="px-4 py-2.5 rounded-lg border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition">← Kembali</button>
            <button onClick={handleSubmit} disabled={!validStep2}
              className="flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed" style={{ background: '#1a3a52' }}>
              <CheckCircle2 size={14} /> Simpan SPK
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

function FieldInput({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <div>
      <label className="text-xs font-semibold text-stone-700 mb-1 block">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:border-stone-400 focus:bg-white transition" />
    </div>
  );
}
