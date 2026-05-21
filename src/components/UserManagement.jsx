import React, { useState } from 'react';
import { Btn, Field, Input, Select, Modal } from './UI';
import { genId, addActivityLog } from '../utils';
import { ROLES, ROLE_COLOR } from '../constants';

export default function UserManagement({ users, onUpdateUsers, showToast, currentUser }) {
  const [showAdd, setShowAdd]     = useState(false);
  const [editUser, setEditUser]   = useState(null);
  const [filterRole, setFilterRole] = useState('');
  const sessionId = currentUser?.sessionId || '';

  function log(params) {
    addActivityLog({ ...params, userId: currentUser.id, userName: currentUser.nama, userRole: currentUser.role, sessionId });
  }

  const filtered = filterRole ? users.filter(u => u.role === filterRole) : users;

  function handleSave(form) {
    const exists = users.some(u => u.id === form.id);
    const old    = users.find(u => u.id === form.id);
    const updated = exists ? users.map(u => u.id === form.id ? form : u) : [...users, form];
    log({
      actionType: exists ? 'UPDATE' : 'CREATE', kategori: 'User',
      aksi: exists ? `Mengedit user ${form.nama}` : `Menambahkan user ${form.nama}`,
      oldValue: exists ? `${old?.nama} — ${old?.role} — ${old?.aktif?'Aktif':'Non-Aktif'}` : '',
      newValue: `${form.nama} — ${form.role} — ${form.aktif?'Aktif':'Non-Aktif'}`,
      referensiId: form.id, referensiLabel: form.nama,
    });
    onUpdateUsers(updated);
    setShowAdd(false); setEditUser(null);
    showToast(exists ? 'User diperbarui' : 'User ditambahkan', 'success');
  }

  function toggleAktif(user) {
    const updated = users.map(u => u.id === user.id ? { ...u, aktif: !u.aktif } : u);
    log({
      actionType: 'UPDATE', kategori: 'User',
      aksi: `${user.aktif?'Menonaktifkan':'Mengaktifkan'} user ${user.nama}`,
      oldValue: user.aktif ? 'Aktif' : 'Non-Aktif',
      newValue: user.aktif ? 'Non-Aktif' : 'Aktif',
      referensiId: user.id, referensiLabel: user.nama,
    });
    onUpdateUsers(updated);
    showToast(`Akun ${user.nama} ${user.aktif?'dinonaktifkan':'diaktifkan'}`, 'success');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select value={filterRole} onChange={e=>setFilterRole(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">Semua Role</option>
          {Object.values(ROLES).map(r=><option key={r} value={r}>{r}</option>)}
        </select>
        <Btn variant="primary" size="sm" onClick={()=>setShowAdd(true)} className="ml-auto">+ Tambah User</Btn>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 text-gray-600 text-xs">
            <th className="px-4 py-3 text-left">Nama</th>
            <th className="px-4 py-3 text-left">Email</th>
            <th className="px-4 py-3 text-left">Role</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Aksi</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(u=>(
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{u.nama}</td>
                <td className="px-4 py-3 text-gray-500">{u.email}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_COLOR[u.role]}`}>{u.role}</span></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.aktif?'bg-green-100 text-green-800':'bg-gray-100 text-gray-500'}`}>{u.aktif?'Aktif':'Non-Aktif'}</span></td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Btn variant="outline" size="sm" onClick={()=>setEditUser(u)}>Edit</Btn>
                    <Btn variant={u.aktif?'warning':'success'} size="sm" onClick={()=>toggleAktif(u)}>{u.aktif?'Non-Aktif':'Aktifkan'}</Btn>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(showAdd||editUser) && (
        <UserFormModal user={editUser} onClose={()=>{setShowAdd(false);setEditUser(null);}} onSave={handleSave} />
      )}
    </div>
  );
}

function UserFormModal({ user, onClose, onSave }) {
  const isEdit = !!user;
  const [form, setForm] = useState(isEdit ? {...user} : {
    id: genId(), nama: '', email: '', password: '', role: 'Sales', aktif: true, createdAt: new Date().toISOString().slice(0,10),
  });
  const [errors, setErrors] = useState({});
  function set(k,v){ setForm(f=>({...f,[k]:v})); }

  function handleSave() {
    const errs = {};
    if (!form.nama)  errs.nama  = 'Wajib diisi';
    if (!form.email) errs.email = 'Wajib diisi';
    if (!isEdit && !form.password) errs.password = 'Wajib diisi';
    if (Object.keys(errs).length>0){ setErrors(errs); return; }
    onSave(form);
  }

  return (
    <Modal title={isEdit?'Edit User':'Tambah User'} onClose={onClose} size="md">
      <div className="space-y-4">
        <Field label="Nama Lengkap" required error={errors.nama}>
          <Input value={form.nama} onChange={e=>set('nama',e.target.value)} />
        </Field>
        <Field label="Email" required error={errors.email}>
          <Input type="email" value={form.email} onChange={e=>set('email',e.target.value)} />
        </Field>
        {!isEdit && (
          <Field label="Password" required error={errors.password}>
            <Input type="password" value={form.password} onChange={e=>set('password',e.target.value)} />
          </Field>
        )}
        <Field label="Role" required>
          <Select value={form.role} onChange={e=>set('role',e.target.value)} options={Object.values(ROLES)} />
        </Field>
        <Field label="Status Akun">
          <Select value={form.aktif?'Aktif':'Non-Aktif'} onChange={e=>set('aktif',e.target.value==='Aktif')} options={['Aktif','Non-Aktif']} />
        </Field>
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <Btn variant="secondary" onClick={onClose}>Batal</Btn>
          <Btn variant="primary" onClick={handleSave}>{isEdit?'Simpan':'Tambah User'}</Btn>
        </div>
      </div>
    </Modal>
  );
}
