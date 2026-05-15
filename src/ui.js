import React from 'react';
import { statusColor } from './data';

const s = {
  input: {
    width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
    borderRadius: 8, padding: '9px 12px', color: 'var(--text)', fontSize: 13,
    outline: 'none', transition: 'border-color .15s',
  },
  label: { display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' },
  fieldGroup: { marginBottom: 14 },
};

export function Input({ label, type = 'text', value, onChange, placeholder, required, readOnly, note, style }) {
  return (
    <div style={s.fieldGroup}>
      {label && <label style={s.label}>{label}{required && <span style={{ color: 'var(--red)', marginLeft: 3 }}>*</span>}</label>}
      <input
        type={type} value={value || ''} onChange={e => onChange && onChange(e.target.value)}
        placeholder={placeholder} required={required} readOnly={readOnly}
        style={{ ...s.input, ...(readOnly ? { opacity: 0.6, cursor: 'default' } : {}), ...style }}
        onFocus={e => { if (!readOnly) e.target.style.borderColor = 'var(--accent)'; }}
        onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
      />
      {note && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{note}</div>}
    </div>
  );
}

export function Select({ label, value, onChange, options, required, note, disabled }) {
  return (
    <div style={s.fieldGroup}>
      {label && <label style={s.label}>{label}{required && <span style={{ color: 'var(--red)', marginLeft: 3 }}>*</span>}</label>}
      <select
        value={value || ''} onChange={e => onChange && onChange(e.target.value)}
        required={required} disabled={disabled}
        style={{ ...s.input, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.6 : 1 }}
      >
        <option value="">— Pilih —</option>
        {options.map(o => (
          <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
            {typeof o === 'string' ? o : o.label}
          </option>
        ))}
      </select>
      {note && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{note}</div>}
    </div>
  );
}

export function Textarea({ label, value, onChange, placeholder, rows = 3, required }) {
  return (
    <div style={s.fieldGroup}>
      {label && <label style={s.label}>{label}{required && <span style={{ color: 'var(--red)', marginLeft: 3 }}>*</span>}</label>}
      <textarea
        value={value || ''} onChange={e => onChange && onChange(e.target.value)}
        placeholder={placeholder} required={required} rows={rows}
        style={{ ...s.input, resize: 'vertical', lineHeight: 1.5 }}
        onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }}
        onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
      />
    </div>
  );
}

export function Btn({ children, onClick, variant = 'primary', size = 'md', disabled, style, type = 'button' }) {
  const base = {
    border: 'none', borderRadius: 8, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1, transition: 'all .15s', fontFamily: 'var(--font-body)',
    display: 'inline-flex', alignItems: 'center', gap: 6,
  };
  const sizes = { sm: { padding: '6px 12px', fontSize: 12 }, md: { padding: '9px 16px', fontSize: 13 }, lg: { padding: '11px 20px', fontSize: 14 } };
  const variants = {
    primary: { background: 'var(--accent)', color: '#fff' },
    secondary: { background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)' },
    danger: { background: 'var(--red-bg)', color: 'var(--red)', border: '1px solid rgba(239,68,68,.3)' },
    ghost: { background: 'transparent', color: 'var(--text2)', border: '1px solid var(--border)' },
    green: { background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid rgba(34,197,94,.3)' },
    purple: { background: 'var(--purple-bg)', color: 'var(--purple)', border: '1px solid rgba(168,85,247,.3)' },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

export function Badge({ status }) {
  const c = statusColor(status);
  return (
    <span style={{
      display: 'inline-block', padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700,
      background: c.bg, color: c.text, whiteSpace: 'nowrap',
    }}>{status}</span>
  );
}

export function Modal({ children, onClose, width = 560 }) {
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
        width: '100%', maxWidth: width, maxHeight: '90vh', overflowY: 'auto',
        boxShadow: 'var(--shadow)',
      }}>
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({ title, subtitle, onClose }) {
  return (
    <div style={{
      padding: '18px 20px 14px', borderBottom: '1px solid var(--border)',
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    }}>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, color: 'var(--text)' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{subtitle}</div>}
      </div>
      <button onClick={onClose} style={{
        background: 'none', border: 'none', color: 'var(--text3)', fontSize: 20,
        cursor: 'pointer', padding: '0 4px', lineHeight: 1,
      }}>×</button>
    </div>
  );
}

export function InfoRow({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 12, color: 'var(--text2)' }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, fontFamily: mono ? 'monospace' : undefined, color: 'var(--text)' }}>{value}</span>
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase',
      letterSpacing: '0.1em', margin: '18px 0 10px',
    }}>{children}</div>
  );
}

export function Grid({ cols = 2, gap = 12, children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap }}>
      {children}
    </div>
  );
}

export function AutoField({ label, value }) {
  return (
    <div style={s.fieldGroup}>
      <label style={s.label}>{label} <span style={{ color: 'var(--accent)', fontSize: 10, fontWeight: 500 }}>AUTO</span></label>
      <div style={{
        ...s.input, background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.25)',
        color: 'var(--accent)', fontWeight: 600,
      }}>{value || '—'}</div>
    </div>
  );
}
