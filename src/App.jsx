import React, { useState, useEffect, useCallback } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ListSPK from './components/ListSPK';
import AgingPiutang from './components/AgingPiutang';
import UserManagement from './components/UserManagement';
import ActivityLog from './components/ActivityLog';
import MasterFeeAE from './components/MasterFeeAE';
import FeeSaya from './components/FeeSaya';
import DaftarKejar from './components/DaftarKejar';
import { daftarKejar } from './termin';
import { adaDataRusak } from './storage';
import { isiDataContohAwal, tandaiContohDiubah } from './dataContoh';
import { getCurrentUser, logout, loadSPKWithIntegrityCheck, saveSPK, seedUsers } from './utils';
import { LS, ROLES } from './constants';
import { TamperWarning } from './components/UI';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', roles: [ROLES.ADMIN, ROLES.SALES, ROLES.FINANCE] },
  { id: 'spk', label: 'Daftar SPK', roles: [ROLES.ADMIN, ROLES.SALES, ROLES.FINANCE] },
  { id: 'kejar', label: 'Daftar Kejar', roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { id: 'aging', label: 'Aging Piutang', roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { id: 'feeae', label: 'Fee AE', roles: [ROLES.ADMIN] },
  { id: 'feesaya', label: 'Fee Saya', roles: [ROLES.SALES] },
  { id: 'users', label: 'Manajemen User', roles: [ROLES.ADMIN] },
  { id: 'activitylog', label: 'Activity Log', roles: [ROLES.ADMIN] },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [spkData, setSpkData] = useState([]);
  const [hasTampered, setHasTampered] = useState(false);
  const [menuBuka, setMenuBuka] = useState(false);
  const [loading, setLoading] = useState(true);

  // ── Load session on mount ──────────────────────────────────────────────────
  useEffect(() => {
    seedUsers();
    isiDataContohAwal();
    const u = getCurrentUser();
    if (u) {
      setUser(u);
      loadData();
    }
    setLoading(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── [SEC-FIX] Inactivity auto-logout via sessionStorage session ───────────
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      const u = getCurrentUser({ catatAktivitas: false });
      if (!u) handleLogout();
    }, 60000); // check every 1 min
    const catat = () => { if (!getCurrentUser()) handleLogout(); };
    window.addEventListener('click', catat);
    window.addEventListener('keydown', catat);
    return () => {
      clearInterval(interval);
      window.removeEventListener('click', catat);
      window.removeEventListener('keydown', catat);
    };
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadData = useCallback(() => {
    const data = loadSPKWithIntegrityCheck();
    const tampered = data.some(s => s._tampered);
    setHasTampered(tampered);
    setSpkData(data);
  }, []);

  const handleLogin = () => {
    const u = getCurrentUser();
    setUser(u);
    loadData();
    setPage('dashboard');
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setPage('dashboard');
  };

  const handleSaveSPK = (data) => {
    saveSPK(tandaiContohDiubah(data, spkData));
    loadData();
  };

  if (loading) return null;
  if (!user) return <Login onLogin={handleLogin} />;

  // ── [SEC-FIX] Route guard — check role server-side style ──────────────────
  const allowedNav = NAV_ITEMS.filter(n => n.roles.includes(user.role));
  const allowedPages = allowedNav.map(n => n.id);
  const safePage = allowedPages.includes(page) ? page : allowedPages[0];

  const jumlahMendesak = allowedPages.includes('kejar') ? daftarKejar(spkData).filter(r => r.mendesak).length : 0;

  const lencana = jumlahMendesak > 0 && <span aria-hidden="true" className="ml-1.5 text-xs font-semibold bg-red-600 text-white rounded-full px-1.5 py-0.5">{jumlahMendesak}</span>;

  const ROLE_BADGE = {
    'Admin': 'bg-purple-100 text-purple-800',
    'Sales': 'bg-blue-100 text-blue-800',
    'Finance': 'bg-green-100 text-green-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-screen-xl mx-auto px-4 flex items-center justify-between gap-3 min-h-[56px] flex-wrap lg:flex-nowrap">
          <span className="font-bold text-blue-700 text-base tracking-tight lg:mr-3">SPKProgress</span>
          <button onClick={() => setMenuBuka(!menuBuka)} aria-expanded={menuBuka} aria-controls="menu-utama" className="lg:hidden min-h-[40px] px-3 rounded-lg text-sm font-medium text-gray-700 bg-gray-100">
            {menuBuka ? 'Tutup menu' : 'Menu'}{!menuBuka && lencana}
          </button>
          <div id="menu-utama" className={`${menuBuka ? 'flex' : 'hidden'} lg:flex flex-col lg:flex-row lg:items-center gap-1 w-full lg:w-auto lg:flex-1 min-w-0 pb-3 lg:pb-0`}>
            {allowedNav.map(n => (
              <button
                key={n.id}
                onClick={() => { setPage(n.id); setMenuBuka(false); }}
                aria-current={safePage === n.id ? 'page' : undefined}
                className={`px-3 lg:px-2 xl:px-3 py-2.5 lg:py-1.5 rounded-lg text-sm font-medium text-left whitespace-nowrap transition-colors ${safePage === n.id ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'}`}
              >
                {n.label}
                {n.id === 'kejar' && lencana}
              </button>
            ))}
            <div className="flex items-center gap-3 px-3 pt-3 lg:p-0 border-t lg:border-0 mt-1 lg:mt-0 lg:ml-auto min-w-0">
              <span title={user.name} className="text-sm text-gray-700 font-medium truncate min-w-0 lg:hidden xl:inline xl:max-w-[180px]">{user.name}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_BADGE[user.role]}`}>{user.role}</span>
              <button onClick={() => { setMenuBuka(false); handleLogout(); }} className="text-xs text-gray-500 hover:text-red-600 ml-auto lg:ml-1 shrink-0 min-h-[40px] lg:min-h-0 px-2 lg:px-0">Keluar</button>
            </div>
          </div>
        </div>
      </nav>

      {/* Tamper warning banner */}
      {hasTampered && (
        <div className="max-w-screen-xl mx-auto px-4 pt-3">
          <TamperWarning />
        </div>
      )}

      {/* Page content */}
      <main className="max-w-screen-xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {adaDataRusak(Object.values(LS)) && (
          <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800">Sebagian data tersimpan rusak dan tidak bisa dibaca. Salinan aslinya disimpan di browser ini. Jangan hapus data browser dan hubungi Admin.</div>
        )}
        {safePage === 'dashboard' && <Dashboard spkData={spkData} user={user} onNavigate={setPage} />}
        {safePage === 'spk' && <ListSPK spkData={spkData} user={user} onSave={handleSaveSPK} onMuatUlang={loadData} />}
        {safePage === 'kejar' && <DaftarKejar spkData={spkData} user={user} onSave={handleSaveSPK} />}
        {safePage === 'aging' && <AgingPiutang spkData={spkData} user={user} />}
        {safePage === 'feeae' && user.role === ROLES.ADMIN && <MasterFeeAE spkData={spkData} user={user} onSave={handleSaveSPK} />}
        {safePage === 'feesaya' && user.role === ROLES.SALES && <FeeSaya spkData={spkData} user={user} />}
        {safePage === 'users' && user.role === ROLES.ADMIN && <UserManagement user={user} spkData={spkData} onSaveSPK={handleSaveSPK} />}
        {safePage === 'activitylog' && user.role === ROLES.ADMIN && <ActivityLog user={user} />}
      </main>
    </div>
  );
}
