import React, { useState, useEffect } from 'react';
import { SEED_DATA, fmt, fmtDate, daysDiff, ageLabel, ageColor, STATUS, statusColor, calcPajak } from './data';
import { Btn, Badge } from './ui';
import ModalSPK from './ModalSPK';
import ModalDetail from './ModalDetail';

// ── localStorage persistence ────────────────────────────
const STORAGE_KEY = 'spkprogress_v2';
const load = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED_DATA; }
  catch { return SEED_DATA; }
};
const save = (data) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
};

// ── Navbar ──────────────────────────────────────────────
function Navbar({ tab, setTab }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'spk', label: 'Daftar SPK' },
    { id: 'piutang', label: 'Aging Piutang' },
  ];
  return (
    <nav style={{
      background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 24px', height: 52, gap: 0,
      position: 'sticky', top: 0, zIndex: 100,
    }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, color: 'var(--text)', marginRight: 28 }}>
        SPKProgress
      </div>
      {tabs.map(t => (
        <button key={t.id} onClick={() => setTab(t.id)} style={{
          background: 'none', border: 'none', padding: '0 14px', height: 52,
          color: tab === t.id ? 'var(--accent)' : 'var(--text2)',
          fontWeight: tab === t.id ? 700 : 400, fontSize: 13,
          borderBottom: tab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
          cursor: 'pointer', transition: 'all .15s',
        }}>{t.label}</button>
      ))}
    </nav>
  );
}

// ── Dashboard ──────────────────────────────────────────
function Dashboard({ spks }) {
  const allTermin = spks.flatMap(s => s.termin.map(t => ({ ...t, spk: s })));
  const stats = {
    totalSPK: spks.length,
    activeSPK: spks.filter(s => s.termin.some(t => t.status !== STATUS.DONE)).length,
    totalOutstanding: allTermin.filter(t => t.status !== STATUS.DONE).reduce((s, t) => s + calcPajak(t.nominalDPP).total, 0),
    overdue: allTermin.filter(t => t.invoice?.deliveryDate && t.status === STATUS.TERKIRIM && daysDiff(t.invoice.deliveryDate) > 30).length,
    totalPaid: allTermin.filter(t => t.status === STATUS.DONE).reduce((s, t) => s + (t.payment?.nominalDiterima || 0), 0),
  };

  const upcoming = allTermin
    .filter(t => t.status === STATUS.DRAFT && t.tglJadwal)
    .sort((a, b) => new Date(a.tglJadwal) - new Date(b.tglJadwal))
    .slice(0, 5);

  const needAction = allTermin.filter(t => t.status === STATUS.TERKIRIM || t.status === STATUS.FAKTUR);

  return (
    <div style={{ padding: '24px', maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 4 }}>Dashboard</h1>
      <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 24 }}>
        {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      </p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Total SPK Aktif', value: stats.activeSPK, sub: `dari ${stats.totalSPK} SPK`, color: 'var(--accent)' },
          { label: 'Outstanding Piutang', value: fmt(stats.totalOutstanding), sub: 'belum lunas', color: 'var(--orange)' },
          { label: 'Total Terbayar', value: fmt(stats.totalPaid), sub: 'semua termin', color: 'var(--green)' },
          { label: 'Perlu Tindakan', value: needAction.length, sub: 'invoice/faktur menunggu', color: needAction.length > 0 ? 'var(--red)' : 'var(--text3)' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.color, fontFamily: 'var(--font-display)' }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Need action */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
            Perlu Tindakan
          </div>
          {needAction.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text3)' }}>Tidak ada yang menunggu tindakan.</p>
          ) : needAction.map(t => (
            <div key={t.id + t.spk.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{t.spk.namaClient}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{t.deskripsi} · TOP {t.top}</div>
              </div>
              <Badge status={t.status} />
            </div>
          ))}
        </div>

        {/* Upcoming schedule */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
            Jadwal Invoice Mendatang
          </div>
          {upcoming.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text3)' }}>Tidak ada jadwal mendatang.</p>
          ) : upcoming.map(t => {
            const days = daysDiff(t.tglJadwal);
            return (
              <div key={t.id + t.spk.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{t.spk.namaClient}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{fmtDate(t.tglJadwal)} · {t.deskripsi}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: ageColor(days * -1) }}>{ageLabel(days)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── SPK Table ──────────────────────────────────────────
function SPKTable({ spks, onAddSPK, onViewDetail }) {
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const filtered = spks.filter(s =>
    (!search || s.nomorSPK.toLowerCase().includes(search.toLowerCase()) || s.namaClient.toLowerCase().includes(search.toLowerCase()) || s.judulSPK.toLowerCase().includes(search.toLowerCase())) &&
    (!filterJenis || s.jenisClient === filterJenis)
  );

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 2 }}>Daftar SPK</h1>
          <p style={{ color: 'var(--text2)', fontSize: 13 }}>{spks.length} SPK terdaftar</p>
        </div>
        <Btn onClick={onAddSPK}>+ Tambah SPK</Btn>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Cari nomor SPK, client, judul..."
          style={{ flex: 1, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none' }} />
        <select value={filterJenis} onChange={e => setFilterJenis(e.target.value)}
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none' }}>
          <option value="">Semua Jenis</option>
          <option value="BUMN">BUMN</option>
          <option value="Swasta">Swasta</option>
        </select>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Nomor SPK', 'Client', 'Nilai SPK', 'Jenis Tagihan', 'Termin', 'Status', 'Aksi'].map(h => (
                <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>Tidak ada SPK ditemukan.</td></tr>
            )}
            {filtered.map((spk, i) => {
              const done = spk.termin.filter(t => t.status === STATUS.DONE).length;
              const terkirim = spk.termin.filter(t => t.status === STATUS.TERKIRIM || t.status === STATUS.FAKTUR).length;
              const overallStatus = done === spk.totalTermin ? STATUS.DONE
                : terkirim > 0 ? STATUS.TERKIRIM
                : STATUS.DRAFT;
              return (
                <tr key={spk.id} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,.02)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>{spk.nomorSPK}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>{spk.judulSPK.slice(0, 40)}{spk.judulSPK.length > 40 ? '…' : ''}</div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{spk.namaClient}</div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4,
                      background: spk.jenisClient === 'BUMN' ? 'rgba(59,130,246,.15)' : 'rgba(168,85,247,.15)',
                      color: spk.jenisClient === 'BUMN' ? 'var(--accent)' : 'var(--purple)',
                    }}>{spk.jenisClient}</span>
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{fmt(spk.nominalSPK)}</td>
                  <td style={{ padding: '12px 14px', fontSize: 12, color: 'var(--text2)' }}>{spk.jenisTagihan}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text)' }}>{done}/{spk.totalTermin} selesai</div>
                    <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, width: 60, marginTop: 4 }}>
                      <div style={{ height: '100%', background: 'var(--green)', borderRadius: 2, width: `${(done / spk.totalTermin) * 100}%` }} />
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px' }}><Badge status={overallStatus} /></td>
                  <td style={{ padding: '12px 14px' }}>
                    <Btn size="sm" variant="ghost" onClick={() => onViewDetail(spk)}>Detail →</Btn>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Aging Piutang ──────────────────────────────────────
function AgingPiutang({ spks }) {
  const rows = spks.flatMap(s =>
    s.termin
      .filter(t => t.status === STATUS.TERKIRIM || t.status === STATUS.FAKTUR)
      .map(t => {
        const p = calcPajak(t.nominalDPP);
        const refDate = t.faktur?.tglFaktur || t.invoice?.deliveryDate;
        const age = refDate ? daysDiff(refDate) : null;
        return { spk: s, termin: t, total: p.total, age };
      })
  ).sort((a, b) => (b.age || 0) - (a.age || 0));

  const bucket = (age) => {
    if (age === null) return '—';
    if (age <= 30) return '1–30 hari';
    if (age <= 60) return '31–60 hari';
    if (age <= 90) return '61–90 hari';
    return '> 90 hari';
  };

  const totalOutstanding = rows.reduce((s, r) => s + r.total, 0);

  return (
    <div style={{ padding: '24px', maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 4 }}>Aging Piutang</h1>
      <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 20 }}>Invoice & Faktur yang belum lunas — dihitung real-time dari hari ini</p>

      {/* Bucket summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        {['1–30 hari', '31–60 hari', '61–90 hari', '> 90 hari'].map(b => {
          const bRows = rows.filter(r => bucket(r.age) === b);
          const bTotal = bRows.reduce((s, r) => s + r.total, 0);
          const color = b === '1–30 hari' ? 'var(--green)' : b === '31–60 hari' ? 'var(--accent)' : b === '61–90 hari' ? 'var(--orange)' : 'var(--red)';
          return (
            <div key={b} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase' }}>{b}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color, fontFamily: 'var(--font-display)' }}>{fmt(bTotal)}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{bRows.length} termin</div>
            </div>
          );
        })}
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Total Outstanding</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--orange)' }}>{fmt(totalOutstanding)}</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Client', 'Termin / TOP', 'Nomor Invoice', 'Nominal', 'Status', 'Umur', 'Bucket'].map(h => (
                <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>Tidak ada piutang outstanding. 🎉</td></tr>
            )}
            {rows.map((r, i) => (
              <tr key={r.termin.id + r.spk.id} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,.02)' }}>
                <td style={{ padding: '10px 14px' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{r.spk.namaClient}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{r.spk.nomorSPK}</div>
                </td>
                <td style={{ padding: '10px 14px' }}>
                  <div style={{ fontSize: 12, color: 'var(--text)' }}>{r.termin.deskripsi}</div>
                  <span style={{ background: 'rgba(59,130,246,.15)', color: 'var(--accent)', padding: '1px 7px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>{r.termin.top}</span>
                </td>
                <td style={{ padding: '10px 14px', fontSize: 11, fontFamily: 'monospace', color: 'var(--text2)' }}>{r.termin.invoice?.nomorInvoice || '—'}</td>
                <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{fmt(r.total)}</td>
                <td style={{ padding: '10px 14px' }}><Badge status={r.termin.status} /></td>
                <td style={{ padding: '10px 14px', fontSize: 12, fontWeight: 700, color: ageColor(r.age) }}>{ageLabel(r.age)}</td>
                <td style={{ padding: '10px 14px' }}>
                  <span style={{
                    padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                    background: bucket(r.age) === '> 90 hari' ? 'var(--red-bg)' : bucket(r.age) === '61–90 hari' ? 'var(--orange-bg)' : 'var(--green-bg)',
                    color: bucket(r.age) === '> 90 hari' ? 'var(--red)' : bucket(r.age) === '61–90 hari' ? 'var(--orange)' : 'var(--green)',
                  }}>{bucket(r.age)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Root App ────────────────────────────────────────────
export default function App() {
  const [spks, setSpks] = useState(load);
  const [tab, setTab] = useState('dashboard');
  const [showAddSPK, setShowAddSPK] = useState(false);
  const [detailSPK, setDetailSPK] = useState(null);

  useEffect(() => { save(spks); }, [spks]);

  const addSPK = (spk) => setSpks(prev => [spk, ...prev]);

  const updateTermin = (spkId, terminId, data) => {
    setSpks(prev => prev.map(s => {
      if (s.id !== spkId) return s;
      return {
        ...s,
        termin: s.termin.map(t => {
          if (t.id !== terminId) return t;
          return { ...t, ...data };
        }),
      };
    }));
    // refresh detail view
    setDetailSPK(prev => {
      if (!prev || prev.id !== spkId) return prev;
      return {
        ...prev,
        termin: prev.termin.map(t => t.id !== terminId ? t : { ...t, ...data }),
      };
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar tab={tab} setTab={setTab} />
      {tab === 'dashboard' && <Dashboard spks={spks} />}
      {tab === 'spk' && (
        <SPKTable
          spks={spks}
          onAddSPK={() => setShowAddSPK(true)}
          onViewDetail={setDetailSPK}
        />
      )}
      {tab === 'piutang' && <AgingPiutang spks={spks} />}

      {showAddSPK && <ModalSPK onClose={() => setShowAddSPK(false)} onSave={addSPK} />}
      {detailSPK && (
        <ModalDetail
          spk={spks.find(s => s.id === detailSPK.id) || detailSPK}
          onClose={() => setDetailSPK(null)}
          onUpdate={updateTermin}
        />
      )}
    </div>
  );
}
