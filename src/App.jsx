import React, { useState, useCallback } from 'react';
import { SEED_SPK, SEED_USERS, SPK_STATUS, JOURNEY } from './constants';
import { loadData, saveData, loadUsers, saveUsers, addAuditLog } from './utils';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ListSPK from './components/ListSPK';
import AgingPiutang from './components/AgingPiutang';
import UserManagement from './components/UserManagement';
import { Toast } from './components/UI';

const ROLE_COLOR = { Admin: '#EF4444', Sales: '#3B82F6', Finance: '#22C55E' };

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [spkList, setSpkListRaw] = useState(() => loadData(SEED_SPK));
  const [users, setUsersRaw] = useState(() => loadUsers(SEED_USERS));
  const [tab, setTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  // Journey filter
  const [journeyFilter, setJourneyFilter] = useState(null);

  const setSpkList = useCallback((updater, auditMeta) => {
    setSpkListRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveData(next);
      if (auditMeta) addAuditLog(auditMeta.type, auditMeta.id, auditMeta.action, auditMeta, currentUser);
      return next;
    });
  }, [currentUser]);

  const setUsers = useCallback((updater) => {
    setUsersRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveUsers(next);
      return next;
    });
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleJourneyClick = (key) => {
    setJourneyFilter(key);
    setTab('spk');
  };

  if (!currentUser) {
    return <Login users={users} onLogin={(u) => { setCurrentUser(u); setTab('dashboard'); }} />;
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'spk',       label: 'Daftar SPK' },
    { id: 'aging',     label: 'Aging Piutang', hideFor: ['Sales'] },
    { id: 'users',     label: 'Manajemen User', showFor: ['Admin'] },
  ].filter(t => {
    if (t.showFor && !t.showFor.includes(currentUser.role)) return false;
    if (t.hideFor && t.hideFor.includes(currentUser.role)) return false;
    return true;
  });

  // Pending SPK count for badge
  const pendingCount = spkList.filter(s =>
    (currentUser.role === 'Sales' ? s.namaSales === currentUser.nama : true) &&
    (s.statusSPK === SPK_STATUS.DRAFT || s.statusSPK === SPK_STATUS.MENUNGGU)
  ).length;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0F172A' }}>
      {/* Navbar */}
      <nav style={{ background: '#1E293B', borderBottom: '1px solid #334155', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 20px', height: 52, gap: 0 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 24 }}>
            <span style={{ fontSize: 20 }}>📋</span>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#F1F5F9' }}>SPKProgress</span>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', flex: 1, gap: 0 }}>
            {tabs.map(t => (
              <button key={t.id} onClick={() => { setTab(t.id); setJourneyFilter(null); }}
                style={{
                  background: 'none', border: 'none', padding: '0 14px', height: 52,
                  color: tab === t.id ? '#F1F5F9' : '#64748B',
                  fontWeight: tab === t.id ? 700 : 400, fontSize: 13, cursor: 'pointer',
                  borderBottom: tab === t.id ? '2px solid #3B82F6' : '2px solid transparent',
                  display: 'flex', alignItems: 'center', gap: 5,
                }}>
                {t.label}
                {t.id === 'spk' && pendingCount > 0 && (
                  <span style={{ background: '#EAB308', color: '#000', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 99 }}>{pendingCount}</span>
                )}
              </button>
            ))}
          </div>

          {/* User chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#F1F5F9' }}>{currentUser.nama}</div>
              <div style={{ fontSize: 10, color: ROLE_COLOR[currentUser.role], fontWeight: 700 }}>{currentUser.role}</div>
            </div>
            <div style={{
              width: 32, height: 32, borderRadius: 8, background: ROLE_COLOR[currentUser.role] + '22',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 700, color: ROLE_COLOR[currentUser.role],
            }}>{currentUser.nama.charAt(0)}</div>
            <button onClick={() => setCurrentUser(null)}
              style={{ background: 'none', border: '1px solid #334155', borderRadius: 7, padding: '4px 8px', color: '#64748B', fontSize: 11, cursor: 'pointer' }}>
              Keluar
            </button>
          </div>
        </div>
      </nav>

      {/* Journey filter banner */}
      {journeyFilter && tab === 'spk' && (
        <div style={{ background: '#1A1F2E', borderBottom: '1px solid #334155', padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#64748B' }}>Filter Journey:</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#3B82F6' }}>
            {JOURNEY.find(j => j.key === journeyFilter)?.label}
          </span>
          <button onClick={() => setJourneyFilter(null)}
            style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', fontSize: 14, marginLeft: 4 }}>×</button>
        </div>
      )}

      {/* Content */}
      <main style={{ flex: 1, padding: 20, maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        {tab === 'dashboard' && (
          <Dashboard
            spkList={spkList}
            currentUser={currentUser}
            onJourneyClick={handleJourneyClick}
          />
        )}
        {tab === 'spk' && (
          <ListSPK
            spkList={spkList}
            onUpdate={setSpkList}
            currentUser={currentUser}
            showToast={showToast}
            journeyFilter={journeyFilter}
          />
        )}
        {tab === 'aging' && (
          <AgingPiutang spkList={spkList} currentUser={currentUser} />
        )}
        {tab === 'users' && currentUser.role === 'Admin' && (
          <UserManagement users={users} onUpdate={setUsers} showToast={showToast} />
        )}
      </main>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
