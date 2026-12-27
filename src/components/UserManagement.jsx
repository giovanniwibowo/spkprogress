import React, { useState } from 'react';
import { loadUsers, saveUsers, addActivityLog } from '../utils';
import { ROLES, ROLE_COLOR } from '../constants';
import { Btn, Badge, Input, Select, Modal } from './UI';
import { newId, normalisasi, tanggalLokal } from '../utils';
import { loadFeeRules, saveFeeRules } from '../feeAE';

export default function UserManagement({ user, spkData, onSaveSPK }) {
  const [users, setUsers] = useState(loadUsers());
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const refresh = () => setUsers(loadUsers());

  const handleSave = (userData, isEdit) => {
    const current = loadUsers();
    if (isEdit) {
      const old = current.find(u => u.id === userData.id);
      const updated = current.map(u => u.id === userData.id ? { ...u, ...userData } : u);
      saveUsers(updated);
      // SPK dan tarif fee terhubung lewat nama, jadi ikut diganti saat nama user berubah
      if (old && old.name !== userData.name) {
        const lama = normalisasi(old.name);
        const ganti = (x) => normalisasi(x.namaSales) === lama ? { ...x, namaSales: userData.name } : x;
        if (spkData.some(s => normalisasi(s.namaSales) === lama)) onSaveSPK(spkData.map(ganti));
        saveFeeRules(loadFeeRules().map(ganti));
      }
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
        actionType: 'UPDATE', kategori: 'User',
        aksi: `Mengubah data user ${userData.name}${old?.role !== userData.role ? ` — role dari ${old?.role} menjadi ${userData.role}` : ''}`,
        oldValue: JSON.stringify({ name: old?.name, role: old?.role, active: old?.active }),
        newValue: JSON.stringify({ name: userData.name, role: userData.role, active: userData.active }),
        referensiId: userData.id, referensiLabel: userData.name });
    } else {
      const newUser = { ...userData, id: newId('u'), createdAt: new Date().toISOString(), lastLogin: null };
      current.push(newUser);
      saveUsers(current);
      addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
        actionType: 'CREATE', kategori: 'User',
        aksi: `Menambahkan user baru ${newUser.name} (${newUser.role})`,
        oldValue: '', newValue: JSON.stringify({ name: newUser.name, role: newUser.role }),
        referensiId: newUser.id, referensiLabel: newUser.name });
    }
    refresh();
    setShowModal(false);
    setEditUser(null);
  };

  const toggleActive = (u) => {
    const action = u.active ? 'Non-aktifkan' : 'Aktifkan';
    if (!window.confirm(`${action} user ${u.name}?`)) return;
    const updated = loadUsers().map(x => x.id === u.id ? { ...x, active: !x.active } : x);
    saveUsers(updated);
    addActivityLog({ userId: user.id, userName: user.name, userRole: user.role, sessionId: user.sessionId,
      actionType: 'UPDATE', kategori: 'User',
      aksi: `${action} user ${u.name}`,
      oldValue: u.active ? 'Aktif' : 'Non-Aktif', newValue: u.active ? 'Non-Aktif' : 'Aktif',
      referensiId: u.id, referensiLabel: u.name });
    refresh();
  };

  const filtered = users.filter(u => {
    if (filterRole && u.role !== filterRole) return false;
    if (filterStatus === 'aktif' && !u.active) return false;
    if (filterStatus === 'nonaktif' && u.active) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Manajemen User</h2>
          <p className="text-sm text-gray-500">{users.length} user terdaftar</p>
        </div>
        <Btn size="sm" onClick={() => setShowModal(true)}>+ Tambah User</Btn>
      </div>

      <div className="flex gap-3">
        <Select value={filterRole} onChange={e => setFilterRole(e.target.value)} options={[{ value: '', label: 'Semua Role' }, ...Object.values(ROLES).map(r => ({ value: r, label: r }))]} />
        <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} options={[{ value: '', label: 'Semua Status' }, { value: 'aktif', label: 'Aktif' }, { value: 'nonaktif', label: 'Non-Aktif' }]} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="tabel-kartu w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Nama', 'Email', 'Role', 'Status', 'Terakhir Login', 'Aksi'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(u => (
              <tr key={u.id} className={`hover:bg-gray-50 ${!u.active ? 'opacity-50' : ''}`}>
                <td data-label="Nama" className="px-4 py-3 font-medium text-gray-800">{u.name}</td>
                <td data-label="Email" className="px-4 py-3 text-gray-500 text-xs">{u.email}</td>
                <td data-label="Role" className="px-4 py-3"><Badge label={u.role} className={ROLE_COLOR[u.role]} /></td>
                <td data-label="Status" className="px-4 py-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${u.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>{u.active ? 'Aktif' : 'Non-Aktif'}</span>
                </td>
                <td data-label="Terakhir Login" className="px-4 py-3 text-xs text-gray-400">{u.lastLogin ? `${tanggalLokal(new Date(u.lastLogin))} ${new Date(u.lastLogin).toTimeString().slice(0, 5)}` : '-'}</td>
                <td data-label="Aksi" className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <Btn variant="secondary" size="sm" onClick={() => { setEditUser(u); setShowModal(true); }}>Edit</Btn>
                    {u.id !== user.id && (
                      <Btn variant={u.active ? 'warning' : 'success'} size="sm" onClick={() => toggleActive(u)}>
                        {u.active ? 'Non-aktifkan' : 'Aktifkan'}
                      </Btn>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <UserModal
          u={editUser}
          currentUserId={user.id}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditUser(null); }}
        />
      )}
    </div>
  );
}

function UserModal({ u, currentUserId, onSave, onClose }) {
  const isEdit = !!u;
  const [form, setForm] = useState(isEdit ? { ...u } : { name: '', email: '', passwordHash: '', role: ROLES.SALES, active: true });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Wajib diisi';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Email tidak valid';
    else if (loadUsers().some(x => x.id !== u?.id && x.email === form.email.trim().toLowerCase())) e.email = 'Email sudah dipakai';
    if (loadUsers().some(x => x.id !== u?.id && normalisasi(x.name) === normalisasi(form.name))) e.name = 'Nama sudah dipakai user lain';
    if (!isEdit && (!form.passwordHash || form.passwordHash.length < 8)) e.password = 'Min. 8 karakter';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({ ...form, name: form.name.trim(), email: form.email.trim().toLowerCase() }, isEdit);
  };

  return (
    <Modal title={isEdit ? 'Edit User' : 'Tambah User Baru'} onClose={onClose} size="sm">
      <div className="space-y-3">
        <Input label="Nama Lengkap" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required error={errors.name} />
        <Input label="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} type="email" required error={errors.email} disabled={isEdit} />
        {!isEdit && <Input label="Password" value={form.passwordHash} onChange={e => setForm(f => ({ ...f, passwordHash: e.target.value }))} type="password" required error={errors.password} />}
        <Select label="Role" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} options={Object.values(ROLES)} required disabled={isEdit && u.id === currentUserId} />
        {isEdit && (
          <div className="flex items-center gap-2">
            <input type="checkbox" id="activeChk" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} disabled={u.id === currentUserId} />
            <label htmlFor="activeChk" className="text-sm text-gray-600">Akun Aktif</label>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t mt-4">
        <Btn variant="secondary" onClick={onClose}>Batal</Btn>
        <Btn onClick={handleSave}>{isEdit ? 'Simpan' : 'Tambah User'}</Btn>
      </div>
    </Modal>
  );
}
