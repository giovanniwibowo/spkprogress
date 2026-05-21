import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ListSPK from './components/ListSPK';
import AgingPiutang from './components/AgingPiutang';
import UserManagement from './components/UserManagement';
import ActivityLog from './components/ActivityLog';
import AtRiskPanel from './components/AtRiskPanel';
import { Toast } from './components/UI';
import { loadUsers, saveUsers, loadSPKs, saveSPKs, loadSession, saveSession, clearSession, getAllAtRiskEntries, genId } from './utils';
import { ROLE_COLOR } from './constants';

export default function App() {
  const [users,   setUsers]   = useState(() => loadUsers());
  const [spks,    setSpks]    = useState(() => loadSPKs());
  const [session, setSession] = useState(() => loadSession());
  const [page,    setPage]    = useState('dashboard');
  const [toast,   setToast]   = useState(null);
  const [showAtRisk, setShowAtRisk] = useState(false);

  useEffect(() => { saveSPKs(spks); },   [spks]);
  useEffect(() => { saveUsers(users); },  [users]);
  useEffect(() => { if (session) saveSession(session); else clearSession(); }, [session]);

  function showToast(message, type='success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }

  function handleLogin(email, password) {
    const user = users.find(u => u.email === email && u.password === password);
    if (!user)       return 'Email atau password salah';
    if (!user.aktif) return 'Akun Anda telah dinonaktifkan';
    // attach a sessionId for this login session
    const sessionUser = { ...user, sessionId: genId() };
    setSession(sessionUser);
    setPage('dashboard');
    return null;
  }

  function handleLogout() { setSession(null); setPage('dashboard'); }

  if (!session) return <Login onLogin={handleLogin} />;

  const mySpks = session.role === 'Sales' ? spks.filter(s => s.namaSales === session.nama) : spks;
  const atRiskEntries = getAllAtRiskEntries(mySpks);
  const urgentCount = atRiskEntries.filter(e => e.risk.phase === 'Overdue' || e.risk.phase === 'Due Today').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard',     roles: ['Admin','Sales','Finance'] },
    { id: 'spk',       label: 'Daftar SPK',     roles: ['Admin','Sales','Finance'] },
    { id: 'aging',     label: 'Aging Piutang',  roles: ['Admin','Finance'] },
    { id: 'users',     label: 'Manajemen User', roles: ['Admin'] },
    { id: 'actlog',    label: 'Activity Log',   roles: ['Admin'] },
  ].filter(n => n.roles.includes(session.role));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <span className="font-bold text-blue-700 text-lg whitespace-nowrap">📋 SPKProgress</span>
          <span className="text-xs text-gray-400">v2.2</span>
          <div className="flex items-center gap-1 ml-4">
            {navItems.map(n => (
              <button key={n.id} onClick={() => setPage(n.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${page===n.id?'bg-blue-100 text-blue-700':'text-gray-600 hover:bg-gray-100'}`}>
                {n.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {/* At-Risk Bell */}
            <div className="relative">
              <button onClick={() => setShowAtRisk(v=>!v)}
                className={`relative p-2 rounded-lg transition-colors ${urgentCount>0?'text-orange-600 bg-orange-50 hover:bg-orange-100':'text-gray-400 hover:bg-gray-100'}`}>
                <span className="text-lg">🔔</span>
                {urgentCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {urgentCount > 9 ? '9+' : urgentCount}
                  </span>
                )}
              </button>
              {showAtRisk && (
                <AtRiskPanel
                  spks={mySpks}
                  onClose={() => setShowAtRisk(false)}
                  onNavigateSPK={() => setPage('spk')}
                />
              )}
            </div>
            {/* User badge */}
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLOR[session.role]}`}>{session.role}</span>
              <span className="text-sm text-gray-700 font-medium">{session.nama}</span>
              <button onClick={handleLogout} className="text-xs text-gray-400 hover:text-red-500 ml-1">Keluar</button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {page === 'dashboard' && (
          <><h1 className="text-xl font-bold text-gray-900 mb-5">Dashboard</h1>
          <Dashboard spks={spks} user={session} onNavigateSPK={() => setPage('spk')} /></>
        )}
        {page === 'spk' && (
          <><h1 className="text-xl font-bold text-gray-900 mb-5">Daftar SPK</h1>
          <ListSPK spks={spks} onUpdateSPKs={setSpks} currentUser={session} showToast={showToast} /></>
        )}
        {page === 'aging' && (
          <><h1 className="text-xl font-bold text-gray-900 mb-5">Aging Piutang</h1>
          <AgingPiutang spks={spks} currentUser={session} /></>
        )}
        {page === 'users' && (
          <><h1 className="text-xl font-bold text-gray-900 mb-5">Manajemen User</h1>
          <UserManagement users={users} onUpdateUsers={setUsers} showToast={showToast} currentUser={session} /></>
        )}
        {page === 'actlog' && (
          <><h1 className="text-xl font-bold text-gray-900 mb-5">Activity Log</h1>
          <ActivityLog users={users} /></>
        )}
      </main>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {showAtRisk && <div className="fixed inset-0 z-30" onClick={() => setShowAtRisk(false)} />}
    </div>
  );
}
