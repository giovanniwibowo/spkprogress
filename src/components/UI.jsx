import React from 'react';

export const Badge = ({ label, className = '' }) => (
  <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${className}`}>{label}</span>
);

export const Btn = ({ children, onClick, variant = 'primary', size = 'md', disabled = false, className = '', type = 'button' }) => {
  const base = 'inline-flex items-center justify-center min-h-[40px] sm:min-h-0 gap-1.5 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-2.5 py-1 text-xs', md: 'px-3.5 py-1.5 text-sm', lg: 'px-5 py-2 text-sm' };
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    warning: 'bg-yellow-500 text-white hover:bg-yellow-600 focus:ring-yellow-400',
    success: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
    ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-400',
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

export const Input = ({ label, value, onChange, type = 'text', required = false, disabled = false, placeholder = '', className = '', error = '', daftar = null }) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="text-xs font-medium text-gray-600">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
    <input
      list={daftar ? `daftar-${label}` : undefined}
      type={type}
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder}
      className={`border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-50 disabled:text-gray-400 ${error ? 'border-red-400' : 'border-gray-300'}`}
    />
    {daftar && <datalist id={`daftar-${label}`}>{daftar.map(n => <option key={n} value={n} />)}</datalist>}
    {error && <span className="text-xs text-red-500">{error}</span>}
  </div>
);

export const Select = ({ label, value, onChange, options = [], required = false, disabled = false, className = '', error = '' }) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="text-xs font-medium text-gray-600">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-50 disabled:text-gray-400"
    >
      {options.map(o => (
        <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
      ))}
    </select>
    {error && <span className="text-xs text-red-500">{error}</span>}
  </div>
);

export const Textarea = ({ label, value, onChange, rows = 3, required = false, disabled = false, placeholder = '', className = '' }) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="text-xs font-medium text-gray-600">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
    <textarea
      value={value}
      onChange={onChange}
      rows={rows}
      disabled={disabled}
      placeholder={placeholder}
      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-50 resize-none"
    />
  </div>
);

export const Modal = ({ title, onClose, children, size = 'md' }) => {
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 overflow-y-auto py-3 sm:py-10">
      <div className={`bg-white rounded-xl shadow-xl w-full mx-2 sm:mx-4 min-w-0 ${sizes[size]}`}>
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b gap-3">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} aria-label="Tutup" className="text-gray-500 hover:text-gray-700 text-xl leading-none w-10 h-10 sm:w-6 sm:h-6 shrink-0">&times;</button>
        </div>
        <div className="px-4 sm:px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

export const Alert = ({ type = 'info', children }) => {
  const styles = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    danger: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-green-50 border-green-200 text-green-800',
  };
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm ${styles[type]}`}>{children}</div>
  );
};

export const TamperWarning = () => (
  <div className="bg-red-100 border border-red-400 text-red-800 rounded-lg px-4 py-3 text-sm font-medium flex items-center gap-2">
    ⚠️ Perhatian: Terdeteksi data yang mungkin telah dimanipulasi di luar aplikasi. Record yang terpengaruh ditandai. Hubungi Admin.
  </div>
);

export const Spinner = () => (
  <div className="flex justify-center items-center py-12">
    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
  </div>
);
