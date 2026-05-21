import React, { useState } from 'react';
import { FAKTUR_URGENCY, AT_RISK_COLOR, BILLING_STATUS_COLOR } from '../constants';

// ─── Button ───────────────────────────────────────────────────────────────────
export function Btn({ children, onClick, variant = 'primary', size = 'md', className = '', disabled = false, title }) {
  const base = 'inline-flex items-center gap-1.5 font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary:   'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-400',
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-800 focus:ring-gray-300',
    success:   'bg-green-600 hover:bg-green-700 text-white focus:ring-green-400',
    danger:    'bg-red-600 hover:bg-red-700 text-white focus:ring-red-400',
    warning:   'bg-yellow-500 hover:bg-yellow-600 text-white focus:ring-yellow-400',
    ghost:     'bg-transparent hover:bg-gray-100 text-gray-700 focus:ring-gray-300',
    outline:   'border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 focus:ring-blue-300',
  };
  const sizes = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-3.5 py-2 text-sm', lg: 'px-5 py-2.5 text-base' };
  return (
    <button onClick={onClick} disabled={disabled} title={title}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </button>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ title, onClose, children, size = 'lg' }) {
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl', full: 'max-w-6xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto py-6 px-4">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${widths[size]} my-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Input / Select / Textarea ────────────────────────────────────────────────
export function Field({ label, required, children, hint, error }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ value, onChange, type = 'text', placeholder, disabled, className = '' }) {
  return (
    <input type={type} value={value ?? ''} onChange={onChange} placeholder={placeholder}
      disabled={disabled}
      className={`border border-gray-200 rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-gray-50 disabled:text-gray-400 ${className}`}
    />
  );
}

export function Select({ value, onChange, options, disabled, placeholder, className = '' }) {
  return (
    <select value={value ?? ''} onChange={onChange} disabled={disabled}
      className={`border border-gray-200 rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-gray-50 disabled:text-gray-400 ${className}`}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => (
        <option key={typeof o === 'object' ? o.value : o} value={typeof o === 'object' ? o.value : o}>
          {typeof o === 'object' ? o.label : o}
        </option>
      ))}
    </select>
  );
}

export function Textarea({ value, onChange, placeholder, rows = 3, disabled }) {
  return (
    <textarea value={value ?? ''} onChange={onChange} placeholder={placeholder} rows={rows}
      disabled={disabled}
      className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-gray-50 resize-y"
    />
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
export function Badge({ children, className = '' }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className}`}>{children}</span>;
}

// ─── Faktur Expiry Badge ──────────────────────────────────────────────────────
export function FakturExpiryBadge({ expiryInfo }) {
  if (!expiryInfo) return null;
  const urg = FAKTUR_URGENCY[expiryInfo.urgency] || FAKTUR_URGENCY.SAFE;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${urg.bg} ${urg.color}`}>
      {expiryInfo.urgency === 'EXPIRED' ? '⛔' : expiryInfo.urgency === 'TODAY' ? '🔴' : expiryInfo.urgency === 'CRITICAL' ? '🟠' : expiryInfo.urgency === 'WARNING' ? '🟡' : '🟢'}
      {expiryInfo.text}
    </span>
  );
}

// ─── At-Risk Badge ────────────────────────────────────────────────────────────
export function AtRiskBadge({ phase, daysLate }) {
  if (!phase) return null;
  const c = AT_RISK_COLOR[phase];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.badge}`}>
      {c.icon} {phase}
      {phase === 'Overdue' && daysLate > 0 && ` (${daysLate} hari)`}
    </span>
  );
}

// ─── Billing Status Badge ─────────────────────────────────────────────────────
export function BillingStatusBadge({ status }) {
  const cls = BILLING_STATUS_COLOR[status] || 'bg-gray-100 text-gray-700';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{status}</span>;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
export function Toast({ message, type = 'success', onClose }) {
  const colors = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-blue-600', warning: 'bg-yellow-500' };
  return (
    <div className={`fixed bottom-6 right-6 z-[100] ${colors[type]} text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 max-w-sm`}>
      <span className="text-sm font-medium">{message}</span>
      <button onClick={onClose} className="text-white/70 hover:text-white ml-2">&times;</button>
    </div>
  );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
export function ConfirmDialog({ title, message, onConfirm, onCancel, confirmLabel = 'Konfirmasi', variant = 'danger' }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
        <h3 className="text-base font-semibold text-gray-800 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-5">{message}</p>
        <div className="flex justify-end gap-2">
          <Btn variant="secondary" onClick={onCancel}>Batal</Btn>
          <Btn variant={variant} onClick={onConfirm}>{confirmLabel}</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────
export function Card({ title, children, className = '', action }) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      {title && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800 text-sm">{title}</h3>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ icon = '📋', title, desc }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <span className="text-5xl mb-3">{icon}</span>
      <p className="text-gray-600 font-medium">{title}</p>
      {desc && <p className="text-gray-400 text-sm mt-1">{desc}</p>}
    </div>
  );
}

// ─── Loading Spinner ──────────────────────────────────────────────────────────
export function Spinner() {
  return <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />;
}

// ─── Tooltip wrapper ──────────────────────────────────────────────────────────
export function Tooltip({ text, children }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-flex" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-50 shadow">
          {text}
        </span>
      )}
    </span>
  );
}
