import React, { useState } from 'react';
import { uid } from '../utils';
import { Btn, Modal, Input, Select, Grid, SectionTitle, Badge, Empty, ConfirmDialog } from './UI';

const ROLE_COLOR = { Admin: '#EF4444', Sales: '#3B82F6', Finance: '#22C55E' };

export default function UserManagement({ users, onUpdate, showToast }) {
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [filterRole, setFilterRole] = useState('');

  const filtered = filterRole ? users.filter(u => u.role === filterRole) : users;

  const saveUser = (data) => {
    onUpdate(prev => {
      const idx = prev.findIndex(u => u.id === data.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = data; return n; }
      return [...prev, data];
    });
    setModal(null);
    showToast('User berhasil disimpan');
  };

  const toggleStatus = (user) => {
    setConfirm({
      title: user.status === 'Aktif' ? 'Non-aktifkan User' : 'Aktifkan User',
      message: `${user.status === 'Aktif' ? 'Non-aktifkan' : 'Aktifkan'} akun "${user.nama}"?`,
      onConfirm: () => {
        onUpdate(prev => prev.map(u => u.id !== user.id ? u : { ...u, status: u.status === 'Aktif' ? 'Non-Aktif' : 'Aktif' }));
        setConfirm(null);
        showToast('Status user diperbarui');
      },
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Manajemen User</div>
          <div style={{ fontSize: 13, color: '#64748B' }}>Kelola akun dan hak akses pengguna</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
            style={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, padding: '6px 10px', color: '#94A3B8', fontSize: 13 }}>
            <option value="">Semua Role</option>
            {['Admin', 'Sales', 'Finance'].map(r => <option key={r}>{r}</option>)}
          </select>
          <Btn variant="primary" size="sm" onClick={() => setModal({ type: 'add' })}>+ Tambah User</Btn>
        </div>
      </div>

      {filtered.length === 0 ? <Empty icon="👤" text="Tidak ada user" /> : (
        <div>
          {filtered.map(user => (
            <div key={user.id} style={{ background: '#1E293B', borderRadius: 10, padding: '12px 16px', marginBottom: 8, border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: ROLE_COLOR[user.role] + '22',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 15, fontWeight: 700, color: ROLE_COLOR[user.role], flexShrink: 0,
              }}>{user.nama.charAt(0)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>{user.nama}</span>
                  <Badge label={user.role} color={ROLE_COLOR[user.role]} />
                  <Badge label={user.status} color={user.status === 'Aktif' ? '#22C55E' : '#475569'} />
                </div>
                <div style={{ fontSize: 12, color: '#64748B' }}>{user.email}</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn size="sm" variant="ghost" onClick={() => setModal({ type: 'edit', user })}>Edit</Btn>
                <Btn size="sm" variant={user.status === 'Aktif' ? 'danger' : 'success'} onClick={() => toggleStatus(user)}>
                  {user.status === 'Aktif' ? 'Non-aktifkan' : 'Aktifkan'}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit User Modal */}
      {modal && (
        <UserModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSave={saveUser}
        />
      )}

      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
    </div>
  );
}

function UserModal({ user, onClose, onSave }) {
  const isEdit = !!user?.id;
  const [form, setForm] = useState({
    nama: user?.nama || '',
    email: user?.email || '',
    password: user?.password || '',
    role: user?.role || 'Sales',
    status: user?.status || 'Aktif',
  });
  const [errors, setErrors] = useState({});
  const set = k => v => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.nama) e.nama = 'Wajib';
    if (!form.email || !form.email.includes('@')) e.email = 'Email tidak valid';
    if (!isEdit && !form.password) e.password = 'Wajib untuk user baru';
    if (form.password && form.password.length < 6) e.password = 'Min. 6 karakter';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({ ...user, ...form, id: user?.id || uid() });
  };

  return (
    <Modal title={isEdit ? `Edit User — ${user.nama}` : 'Tambah User Baru'} onClose={onClose} width={480}>
      <Input label="Nama Lengkap *" value={form.nama} onChange={set('nama')} error={errors.nama} />
      <Input label="Email *" type="email" value={form.email} onChange={set('email')} error={errors.email} />
      <Input label={`Password${isEdit ? ' (kosongkan jika tidak diubah)' : ' *'}`} type="password" value={form.password} onChange={set('password')} error={errors.password} placeholder={isEdit ? '••••••••' : 'Min. 6 karakter'} />
      <Grid cols={2}>
        <Select label="Role *" value={form.role} onChange={set('role')} options={['Admin', 'Sales', 'Finance']} />
        <Select label="Status" value={form.status} onChange={set('status')} options={['Aktif', 'Non-Aktif']} />
      </Grid>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant="primary" onClick={handleSave}>Simpan</Btn>
      </div>
    </Modal>
  );
}
