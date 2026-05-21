import React, { useState } from 'react';
import { Btn, Input, Field } from './UI';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const demos = [
    { label: 'Admin', email: 'admin@spkprogress.id', password: 'admin123', color: 'bg-purple-100 text-purple-800' },
    { label: 'Sales (Andi)', email: 'andi@spkprogress.id', password: 'sales123', color: 'bg-blue-100 text-blue-800' },
    { label: 'Finance', email: 'finance@spkprogress.id', password: 'finance123', color: 'bg-green-100 text-green-800' },
  ];

  function handleSubmit() {
    const err = onLogin(email, password);
    if (err) setError(err);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">📋</div>
          <h1 className="text-2xl font-bold text-gray-900">SPKProgress</h1>
          <p className="text-gray-500 text-sm mt-1">Sistem Manajemen SPK & Invoice</p>
          <p className="text-xs text-gray-400 mt-0.5">v2.1</p>
        </div>

        <div className="space-y-4">
          <Field label="Email">
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@perusahaan.com" />
          </Field>
          <Field label="Password">
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            />
          </Field>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Btn onClick={handleSubmit} className="w-full justify-center" size="lg">Masuk</Btn>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center mb-3">Demo akun — klik untuk mengisi otomatis:</p>
          <div className="flex gap-2 flex-wrap justify-center">
            {demos.map(d => (
              <button key={d.email} onClick={() => { setEmail(d.email); setPassword(d.password); setError(''); }}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-opacity hover:opacity-80 ${d.color}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
