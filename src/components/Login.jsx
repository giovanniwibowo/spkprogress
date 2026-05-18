import React, { useState } from 'react';

export default function Login({ users, onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const handle = () => {
    const u = users.find(u => u.email === email && u.password === password && u.status === 'Aktif');
    if (!u) { setErr('Email atau password salah, atau akun tidak aktif.'); return; }
    onLogin(u);
  };

  const demos = [
    { role: 'Admin',   email: 'admin@spkprogress.id',   password: 'admin123'   },
    { role: 'Sales',   email: 'andi@spkprogress.id',    password: 'sales123'   },
    { role: 'Finance', email: 'finance@spkprogress.id', password: 'finance123' },
  ];

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0F172A', fontFamily: 'var(--font)',
    }}>
      <div style={{ width: '100%', maxWidth: 380, padding: 16 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 52, height: 52, background: '#3B82F6', borderRadius: 14,
            fontSize: 24, marginBottom: 12,
          }}>📋</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#F1F5F9' }}>SPKProgress</div>
          <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>Manajemen SPK & Invoice</div>
        </div>

        {/* Form */}
        <div style={{
          background: '#1E293B', borderRadius: 14, padding: 24,
          border: '1px solid #334155',
        }}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#94A3B8', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '.06em' }}>Email</label>
            <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErr(''); }}
              placeholder="email@spkprogress.id"
              onKeyDown={e => e.key === 'Enter' && handle()}
              style={{ width: '100%', background: '#273549', border: '1px solid #334155', borderRadius: 8, padding: '9px 12px', color: '#F1F5F9', fontSize: 13, outline: 'none' }}
            />
          </div>
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#94A3B8', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '.06em' }}>Password</label>
            <input type="password" value={password} onChange={e => { setPassword(e.target.value); setErr(''); }}
              placeholder="••••••••"
              onKeyDown={e => e.key === 'Enter' && handle()}
              style={{ width: '100%', background: '#273549', border: '1px solid #334155', borderRadius: 8, padding: '9px 12px', color: '#F1F5F9', fontSize: 13, outline: 'none' }}
            />
          </div>
          {err && <div style={{ fontSize: 12, color: '#EF4444', marginBottom: 12, background: '#EF444418', borderRadius: 7, padding: '7px 10px' }}>{err}</div>}
          <button onClick={handle} style={{
            width: '100%', background: '#3B82F6', color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 0', fontSize: 14, fontWeight: 700, cursor: 'pointer',
          }}>Masuk</button>
        </div>

        {/* Demo accounts */}
        <div style={{ marginTop: 20, background: '#1E293B', borderRadius: 12, padding: 16, border: '1px solid #273549' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Demo Akun</div>
          {demos.map(d => (
            <button key={d.role} onClick={() => { setEmail(d.email); setPassword(d.password); setErr(''); }}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                width: '100%', background: '#273549', border: '1px solid #334155',
                borderRadius: 7, padding: '7px 10px', color: '#94A3B8', fontSize: 12,
                cursor: 'pointer', marginBottom: 6,
              }}>
              <span style={{ fontWeight: 600, color: d.role === 'Admin' ? '#EF4444' : d.role === 'Sales' ? '#3B82F6' : '#22C55E' }}>{d.role}</span>
              <span>{d.email}</span>
            </button>
          ))}
          <div style={{ fontSize: 11, color: '#475569', marginTop: 6 }}>Klik akun demo lalu klik Masuk</div>
        </div>
      </div>
    </div>
  );
}
