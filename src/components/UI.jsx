import React, { useState } from 'react';

// ─── Button ───────────────────────────────────────────────
const BTN_VARIANTS = {
  primary: { background: '#3B82F6', color: '#fff', border: 'none' },
  success: { background: '#22C55E', color: '#fff', border: 'none' },
  danger:  { background: '#EF4444', color: '#fff', border: 'none' },
  orange:  { background: '#F97316', color: '#fff', border: 'none' },
  purple:  { background: '#A855F7', color: '#fff', border: 'none' },
  ghost:   { background: 'transparent', color: '#94A3B8', border: '1px solid #334155' },
  outline: { background: 'transparent', color: '#3B82F6', border: '1px solid #3B82F6' },
};
export function Btn({ variant = 'primary', size = 'md', children, onClick, disabled, style, title }) {
  const v = BTN_VARIANTS[variant] || BTN_VARIANTS.primary;
  const sz = size === 'sm' ? { padding: '4px 10px', fontSize: 11 } : { padding: '7px 14px', fontSize: 13 };
  return (
    <button
      onClick={onClick} disabled={disabled} title={title}
      style={{
        ...v, ...sz, borderRadius: 7, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1, transition: 'opacity .15s', display: 'inline-flex',
        alignItems: 'center', gap: 5, ...style,
      }}
    >{children}</button>
  );
}

// ─── Badge ────────────────────────────────────────────────
export function Badge({ label, color, bg }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 99,
      fontSize: 11, fontWeight: 700, letterSpacing: '.03em',
      color: color || '#fff',
      background: bg || color + '22' || '#33415540',
      border: `1px solid ${color || '#475569'}44`,
    }}>{label}</span>
  );
}

// ─── Input ────────────────────────────────────────────────
const inputStyle = {
  width: '100%', background: '#273549', border: '1px solid #334155',
  borderRadius: 8, padding: '8px 11px', color: '#F1F5F9', fontSize: 13,
  outline: 'none',
};
const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 600, color: '#94A3B8',
  marginBottom: 5, textTransform: 'uppercase', letterSpacing: '.06em',
};

export function Input({ label, type = 'text', value, onChange, placeholder, required, readOnly, error, style }) {
  return (
    <div style={{ marginBottom: 13 }}>
      {label && <label style={labelStyle}>{label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}</label>}
      <input type={type} value={value ?? ''} readOnly={readOnly}
        onChange={e => onChange && onChange(e.target.value)}
        placeholder={placeholder}
        style={{ ...inputStyle, ...(error ? { borderColor: '#EF4444' } : {}), ...(readOnly ? { opacity: .55, cursor: 'not-allowed' } : {}), ...style }}
      />
      {error && <div style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{error}</div>}
    </div>
  );
}

export function Select({ label, value, onChange, options, required, error, style }) {
  return (
    <div style={{ marginBottom: 13 }}>
      {label && <label style={labelStyle}>{label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}</label>}
      <select value={value ?? ''} onChange={e => onChange && onChange(e.target.value)}
        style={{ ...inputStyle, ...(error ? { borderColor: '#EF4444' } : {}), ...style }}>
        <option value=''>— Pilih —</option>
        {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
      </select>
      {error && <div style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{error}</div>}
    </div>
  );
}

export function Textarea({ label, value, onChange, rows = 3, required, placeholder }) {
  return (
    <div style={{ marginBottom: 13 }}>
      {label && <label style={labelStyle}>{label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}</label>}
      <textarea value={value ?? ''} rows={rows} placeholder={placeholder}
        onChange={e => onChange && onChange(e.target.value)}
        style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
      />
    </div>
  );
}

export function Grid({ cols = 2, children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 12 }}>{children}</div>;
}

// ─── Modal ────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 620 }) {
  return (
    <div className="fade-in" style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.65)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: '#1E293B', borderRadius: 14, width: '100%', maxWidth: width,
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        border: '1px solid #334155', boxShadow: '0 24px 64px rgba(0,0,0,.5)',
      }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700, fontSize: 15 }}>{title}</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748B', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Section title inside modal ───────────────────────────
export function SectionTitle({ children }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 700, color: '#3B82F6', textTransform: 'uppercase',
      letterSpacing: '.08em', marginBottom: 10, marginTop: 16, paddingBottom: 6,
      borderBottom: '1px solid #273549',
    }}>{children}</div>
  );
}

// ─── Auto-calculated field display ────────────────────────
export function AutoField({ label, value, color }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <label style={labelStyle}>{label} <span style={{ color: '#3B82F6', fontSize: 10 }}>AUTO</span></label>
      <div style={{ ...inputStyle, background: '#1E293B', color: color || '#94A3B8', borderStyle: 'dashed' }}>{value}</div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────
export function Toast({ message, type = 'success', onClose }) {
  React.useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  const bg = type === 'success' ? '#22C55E' : type === 'error' ? '#EF4444' : '#3B82F6';
  return (
    <div className="fade-in" style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      background: bg, color: '#fff', borderRadius: 10, padding: '10px 18px',
      fontSize: 13, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.4)',
      display: 'flex', alignItems: 'center', gap: 8,
    }}>
      {type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ'} {message}
    </div>
  );
}

// ─── Confirm dialog ───────────────────────────────────────
export function ConfirmDialog({ title, message, onConfirm, onCancel, dangerous }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 16,
    }}>
      <div className="fade-in" style={{
        background: '#1E293B', borderRadius: 12, padding: 24, maxWidth: 400, width: '100%',
        border: '1px solid #334155',
      }}>
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{title}</div>
        <div style={{ color: '#94A3B8', fontSize: 13, marginBottom: 20 }}>{message}</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Btn variant='ghost' size='sm' onClick={onCancel}>Batal</Btn>
          <Btn variant={dangerous ? 'danger' : 'primary'} size='sm' onClick={onConfirm}>Ya, Lanjutkan</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────
export function Empty({ icon = '📭', text }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px', color: '#475569' }}>
      <div style={{ fontSize: 36, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 13 }}>{text}</div>
    </div>
  );
}
