import { useState, useRef, useCallback } from "react";

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  bg: "#FAF7F2",
  surface: "#FFFFFF",
  surfaceAlt: "#F5F2ED",
  border: "#E8E3DB",
  borderLight: "#F0ECE6",
  navy: "#1A3A52",
  navyLight: "#2B5070",
  coral: "#D97757",
  coralLight: "#F0956E",
  green: "#2D6A4F",
  greenLight: "#3D8A65",
  purple: "#534AB7",
  purpleLight: "#6B62D4",
  gold: "#B8860B",
  text: "#1A1714",
  textSecondary: "#6B6560",
  textTertiary: "#9B948D",
  white: "#FFFFFF",
};

const F = {
  display: "'Fraunces', Georgia, serif",
  body: "'Plus Jakarta Sans', system-ui, sans-serif",
};

// ─── SAMPLE DATA ──────────────────────────────────────────────────────────────
const SAMPLE_SPKS = [
  {
    id: "SPK-001",
    nomorSpk: "B.1100 P-DRB/01/2026",
    tanggalSpk: "2026-01-10",
    namaPerusahaan: "PT. Entrepreneur Trust Digital",
    jenisPekerjaan: "Pengembangan Sistem Monitoring Jaringan",
    nilaiKontrak: 450000000,
    jangkaWaktu: 8,
    status: "aktif",
    termins: [
      { id: "T1", nama: "Termin 1 - 30%", nilai: 135000000, status: "paid", tanggalInvoice: "2026-02-01", tanggalBayar: "2026-02-15" },
      { id: "T2", nama: "Termin 2 - 40%", nilai: 180000000, status: "unpaid", tanggalInvoice: "2026-03-15", tanggalBayar: null },
      { id: "T3", nama: "Termin 3 - 30%", nilai: 135000000, status: "unbilled", tanggalInvoice: null, tanggalBayar: null },
    ],
  },
  {
    id: "SPK-002",
    nomorSpk: "B.1150 P-DRB/02/2026",
    tanggalSpk: "2026-02-05",
    namaPerusahaan: "PT. Mitra Solusi Teknologi",
    jenisPekerjaan: "Implementasi Core Banking Module",
    nilaiKontrak: 820000000,
    jangkaWaktu: 12,
    status: "aktif",
    termins: [
      { id: "T1", nama: "Termin 1 - 25%", nilai: 205000000, status: "paid", tanggalInvoice: "2026-02-20", tanggalBayar: "2026-03-05" },
      { id: "T2", nama: "Termin 2 - 25%", nilai: 205000000, status: "unbilled", tanggalInvoice: null, tanggalBayar: null },
      { id: "T3", nama: "Termin 3 - 25%", nilai: 205000000, status: "unbilled", tanggalInvoice: null, tanggalBayar: null },
      { id: "T4", nama: "Termin 4 - 25%", nilai: 205000000, status: "unbilled", tanggalInvoice: null, tanggalBayar: null },
    ],
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const fmtS = (n) => {
  if (n >= 1e9) return `Rp ${(n / 1e9).toFixed(1)}M`;
  if (n >= 1e6) return `Rp ${(n / 1e6).toFixed(0)}jt`;
  return fmt(n);
};
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";

const statusConfig = {
  paid: { label: "Lunas", color: C.green, bg: "#E8F5EE" },
  unpaid: { label: "Belum Bayar", color: C.purple, bg: "#EEEDF9" },
  unbilled: { label: "Belum Invoice", color: C.coral, bg: "#FDF0EB" },
};

// ─── COMPONENTS ───────────────────────────────────────────────────────────────
const Badge = ({ status }) => {
  const cfg = statusConfig[status] || { label: status, color: C.textSecondary, bg: C.surfaceAlt };
  return (
    <span style={{ fontSize: 11, fontWeight: 600, color: cfg.color, background: cfg.bg, padding: "3px 8px", borderRadius: 20, fontFamily: F.body, letterSpacing: "0.02em" }}>
      {cfg.label}
    </span>
  );
};

const Card = ({ children, style }) => (
  <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "20px 24px", ...style }}>
    {children}
  </div>
);

// ─── UPLOAD SPK MODAL ─────────────────────────────────────────────────────────
const UploadSPKModal = ({ onClose, onConfirm }) => {
  const [step, setStep] = useState("upload"); // upload | extracting | preview | error
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [extracted, setExtracted] = useState(null);
  const [editedData, setEditedData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const handleFile = useCallback((f) => {
    if (!f) return;
    const allowed = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (!allowed.includes(f.type)) {
      setErrorMsg("Format tidak didukung. Gunakan JPG, PNG, atau PDF.");
      setStep("error");
      return;
    }
    setFile(f);
    if (f.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(f);
    } else {
      setPreview(null);
    }
    setStep("confirm-upload");
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const extractData = async () => {
    setStep("extracting");
    try {
      // Convert file to base64
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.onerror = () => rej(new Error("Read failed"));
        r.readAsDataURL(file);
      });

      const isImage = file.type.startsWith("image/");
      const mediaType = file.type === "image/png" ? "image/png" : file.type === "application/pdf" ? "application/pdf" : "image/jpeg";

      const contentBlock = isImage
        ? { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } }
        : { type: "document", source: { type: "base64", media_type: "application/pdf", data: base64 } };

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: [
              contentBlock,
              {
                type: "text",
                text: `Ekstrak data dari dokumen SPK (Surat Perintah Kerja) ini dan kembalikan HANYA JSON tanpa markdown, tanpa backtick, tanpa penjelasan apapun. Format JSON:
{
  "nomorSpk": "nomor SPK",
  "tanggalSpk": "YYYY-MM-DD",
  "namaPerusahaan": "nama perusahaan penerima tugas",
  "alamatPerusahaan": "alamat",
  "noTelp": "nomor telepon",
  "suratPenawaran": "nomor surat penawaran",
  "tanggalPenawaran": "YYYY-MM-DD",
  "jenisPekerjaan": "jenis pekerjaan",
  "nilaiKontrak": angka_numerik_tanpa_titik_koma,
  "jangkaWaktu": angka_bulan_saja,
  "catatan": "catatan jika ada"
}
Jika field tidak ditemukan, gunakan string kosong "" atau 0 untuk angka.`
              }
            ]
          }]
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "API error");

      const rawText = data.content?.map(b => b.text || "").join("").trim();
      const clean = rawText.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);

      setExtracted(parsed);
      setEditedData({
        ...parsed,
        jangkaWaktu: parsed.jangkaWaktu || 6,
        nilaiKontrak: parsed.nilaiKontrak || 0,
      });
      setStep("preview");
    } catch (err) {
      console.error(err);
      setErrorMsg("Gagal mengekstrak data. Pastikan foto jelas dan cukup terang. " + err.message);
      setStep("error");
    }
  };

  const updateField = (key, val) => setEditedData(prev => ({ ...prev, [key]: val }));

  const handleConfirm = () => {
    const newSpk = {
      id: `SPK-${Date.now()}`,
      nomorSpk: editedData.nomorSpk,
      tanggalSpk: editedData.tanggalSpk,
      namaPerusahaan: editedData.namaPerusahaan,
      alamatPerusahaan: editedData.alamatPerusahaan,
      noTelp: editedData.noTelp,
      suratPenawaran: editedData.suratPenawaran,
      jenisPekerjaan: editedData.jenisPekerjaan,
      nilaiKontrak: Number(editedData.nilaiKontrak),
      jangkaWaktu: Number(editedData.jangkaWaktu),
      catatan: editedData.catatan,
      status: "aktif",
      termins: [],
    };
    onConfirm(newSpk);
  };

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(26,23,20,0.6)",
    backdropFilter: "blur(4px)", zIndex: 1000,
    display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
  };

  const modal = {
    background: C.surface, borderRadius: 20, width: "100%", maxWidth: 560,
    maxHeight: "90vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
    fontFamily: F.body,
  };

  const modalHeader = {
    padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}`,
    display: "flex", justifyContent: "space-between", alignItems: "center",
    position: "sticky", top: 0, background: C.surface, zIndex: 1,
  };

  const inp = {
    width: "100%", border: `1px solid ${C.border}`, borderRadius: 8,
    padding: "8px 12px", fontSize: 13, fontFamily: F.body, color: C.text,
    background: C.bg, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={modal}>
        {/* Header */}
        <div style={modalHeader}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text, fontFamily: F.display }}>Upload Dokumen SPK</div>
            <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>
              {step === "upload" && "Upload foto atau PDF dokumen SPK"}
              {step === "confirm-upload" && "File siap — klik Ekstrak untuk memproses"}
              {step === "extracting" && "Mengekstrak data dengan AI..."}
              {step === "preview" && "Periksa & konfirmasi data yang diekstrak"}
              {step === "error" && "Terjadi kesalahan"}
            </div>
          </div>
          <button onClick={onClose} style={{ background: C.surfaceAlt, border: "none", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 16, color: C.textSecondary }}>✕</button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          {/* STEP: upload / confirm-upload */}
          {(step === "upload" || step === "confirm-upload") && (
            <div>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                style={{
                  border: `2px dashed ${dragOver ? C.coral : C.border}`,
                  borderRadius: 12, padding: "32px 24px", textAlign: "center",
                  cursor: "pointer", background: dragOver ? "#FDF0EB" : C.surfaceAlt,
                  transition: "all 0.2s",
                }}
              >
                <div style={{ fontSize: 36, marginBottom: 10 }}>📄</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: C.text, marginBottom: 4 }}>
                  {file ? file.name : "Drag & drop file SPK di sini"}
                </div>
                <div style={{ fontSize: 12, color: C.textSecondary }}>
                  {file ? `${(file.size / 1024).toFixed(0)} KB · Klik untuk ganti` : "atau klik untuk pilih file · JPG, PNG, PDF"}
                </div>
                <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files[0])} />
              </div>

              {preview && (
                <div style={{ marginTop: 16, textAlign: "center" }}>
                  <img src={preview} alt="preview" style={{ maxWidth: "100%", maxHeight: 200, borderRadius: 8, border: `1px solid ${C.border}` }} />
                </div>
              )}

              {file && (
                <button
                  onClick={extractData}
                  style={{
                    marginTop: 20, width: "100%", padding: "12px", borderRadius: 10,
                    background: C.navy, color: C.white, border: "none", cursor: "pointer",
                    fontSize: 14, fontWeight: 600, fontFamily: F.body, letterSpacing: "0.02em",
                  }}
                >
                  ✦ Ekstrak Data dengan AI
                </button>
              )}
            </div>
          )}

          {/* STEP: extracting */}
          {step === "extracting" && (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ fontSize: 48, marginBottom: 16, animation: "spin 1s linear infinite", display: "inline-block" }}>⚙️</div>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
              <div style={{ fontSize: 16, fontWeight: 600, color: C.text, marginBottom: 8, fontFamily: F.display }}>Menganalisis Dokumen...</div>
              <div style={{ fontSize: 13, color: C.textSecondary }}>AI sedang membaca dan mengekstrak data dari SPK kamu</div>
              <div style={{ marginTop: 24, display: "flex", gap: 6, justifyContent: "center" }}>
                {["Deteksi teks","Ekstrak field","Validasi data"].map((s, i) => (
                  <div key={i} style={{ fontSize: 11, padding: "4px 10px", background: C.surfaceAlt, borderRadius: 20, color: C.textSecondary }}>{s}</div>
                ))}
              </div>
            </div>
          )}

          {/* STEP: preview */}
          {step === "preview" && editedData && (
            <div>
              <div style={{ background: "#E8F5EE", border: "1px solid #B8E0C8", borderRadius: 10, padding: "10px 14px", marginBottom: 20, fontSize: 13, color: C.green }}>
                ✓ Data berhasil diekstrak. Periksa dan koreksi jika ada yang salah sebelum menyimpan.
              </div>

              {[
                { label: "Nomor SPK", key: "nomorSpk", type: "text" },
                { label: "Tanggal SPK", key: "tanggalSpk", type: "date" },
                { label: "Nama Perusahaan", key: "namaPerusahaan", type: "text" },
                { label: "Alamat", key: "alamatPerusahaan", type: "text" },
                { label: "No. Telepon", key: "noTelp", type: "text" },
                { label: "Surat Penawaran", key: "suratPenawaran", type: "text" },
                { label: "Jenis Pekerjaan", key: "jenisPekerjaan", type: "text" },
                { label: "Nilai Kontrak (Rp)", key: "nilaiKontrak", type: "number" },
                { label: "Jangka Waktu (bulan)", key: "jangkaWaktu", type: "number" },
                { label: "Catatan", key: "catatan", type: "text" },
              ].map(({ label, key, type }) => (
                <div key={key} style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: C.textSecondary, marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
                  <input
                    type={type}
                    value={editedData[key] || ""}
                    onChange={(e) => updateField(key, type === "number" ? Number(e.target.value) : e.target.value)}
                    style={inp}
                  />
                </div>
              ))}

              {/* Nilai preview */}
              {editedData.nilaiKontrak > 0 && (
                <div style={{ background: C.surfaceAlt, borderRadius: 10, padding: "12px 14px", marginBottom: 20 }}>
                  <div style={{ fontSize: 11, color: C.textSecondary, marginBottom: 4 }}>Preview Nilai Kontrak</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.navy, fontFamily: F.display }}>{fmt(editedData.nilaiKontrak)}</div>
                </div>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setStep("upload")}
                  style={{ flex: 1, padding: "11px", borderRadius: 10, background: C.surfaceAlt, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: F.body }}
                >
                  ← Upload Ulang
                </button>
                <button
                  onClick={handleConfirm}
                  style={{ flex: 2, padding: "11px", borderRadius: 10, background: C.navy, color: C.white, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: F.body }}
                >
                  ✓ Simpan SPK
                </button>
              </div>
            </div>
          )}

          {/* STEP: error */}
          {step === "error" && (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.text, marginBottom: 8 }}>Ekstraksi Gagal</div>
              <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 24 }}>{errorMsg}</div>
              <button
                onClick={() => { setStep("upload"); setFile(null); setPreview(null); setErrorMsg(""); }}
                style={{ padding: "10px 24px", borderRadius: 10, background: C.navy, color: C.white, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: F.body }}
              >
                Coba Lagi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── SPK DETAIL MODAL ─────────────────────────────────────────────────────────
const SPKDetailModal = ({ spk, onClose, onUpdateTermin }) => {
  const overlay = { position: "fixed", inset: 0, background: "rgba(26,23,20,0.55)", backdropFilter: "blur(4px)", zIndex: 900, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
  const modal = { background: C.surface, borderRadius: 20, width: "100%", maxWidth: 500, maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", fontFamily: F.body };

  const totalPaid = spk.termins.filter(t => t.status === "paid").reduce((s, t) => s + t.nilai, 0);
  const progress = spk.nilaiKontrak > 0 ? (totalPaid / spk.nilaiKontrak) * 100 : 0;

  return (
    <div style={overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={modal}>
        <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "sticky", top: 0, background: C.surface }}>
          <div>
            <div style={{ fontSize: 11, color: C.coral, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>{spk.nomorSpk}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text, fontFamily: F.display, lineHeight: 1.3 }}>{spk.jenisPekerjaan}</div>
            <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>{spk.namaPerusahaan}</div>
          </div>
          <button onClick={onClose} style={{ background: C.surfaceAlt, border: "none", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 16, color: C.textSecondary, marginLeft: 12 }}>✕</button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          {/* Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
            {[
              ["Nilai Kontrak", fmt(spk.nilaiKontrak), C.navy],
              ["Sudah Lunas", fmtS(totalPaid), C.green],
              ["Tanggal SPK", fmtDate(spk.tanggalSpk), C.text],
              ["Jangka Waktu", `${spk.jangkaWaktu} bulan`, C.text],
            ].map(([l, v, col]) => (
              <div key={l} style={{ background: C.surfaceAlt, borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 10, color: C.textTertiary, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{l}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: col }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.textSecondary, marginBottom: 6 }}>
              <span>Progress Pembayaran</span>
              <span style={{ fontWeight: 600, color: C.green }}>{progress.toFixed(0)}%</span>
            </div>
            <div style={{ height: 8, background: C.surfaceAlt, borderRadius: 4, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progress}%`, background: C.green, borderRadius: 4, transition: "width 0.5s ease" }} />
            </div>
          </div>

          {/* Termins */}
          <div style={{ fontWeight: 700, fontSize: 13, color: C.text, marginBottom: 12 }}>Termin Pembayaran</div>
          {spk.termins.length === 0 && (
            <div style={{ textAlign: "center", padding: "20px", color: C.textSecondary, fontSize: 13 }}>Belum ada termin. Tambahkan termin pembayaran.</div>
          )}
          {spk.termins.map((t) => (
            <div key={t.id} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{t.nama}</div>
                <Badge status={t.status} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.navy, fontFamily: F.display, marginBottom: 6 }}>{fmt(t.nilai)}</div>
              {t.tanggalInvoice && (
                <div style={{ fontSize: 11, color: C.textSecondary }}>Invoice: {fmtDate(t.tanggalInvoice)}</div>
              )}
              {t.tanggalBayar && (
                <div style={{ fontSize: 11, color: C.green }}>Dibayar: {fmtDate(t.tanggalBayar)}</div>
              )}
              {/* Quick status change */}
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                {t.status === "unbilled" && (
                  <button onClick={() => onUpdateTermin(spk.id, t.id, { status: "unpaid", tanggalInvoice: new Date().toISOString().split("T")[0] })} style={{ fontSize: 11, padding: "4px 10px", borderRadius: 6, background: "#EEEDF9", color: C.purple, border: "none", cursor: "pointer", fontFamily: F.body, fontWeight: 600 }}>
                    + Buat Invoice
                  </button>
                )}
                {t.status === "unpaid" && (
                  <button onClick={() => onUpdateTermin(spk.id, t.id, { status: "paid", tanggalBayar: new Date().toISOString().split("T")[0] })} style={{ fontSize: 11, padding: "4px 10px", borderRadius: 6, background: "#E8F5EE", color: C.green, border: "none", cursor: "pointer", fontFamily: F.body, fontWeight: 600 }}>
                    ✓ Tandai Lunas
                  </button>
                )}
              </div>
            </div>
          ))}

          {spk.catatan && (
            <div style={{ marginTop: 16, background: "#FFFBF0", border: "1px solid #F0D98A", borderRadius: 10, padding: "10px 14px" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: C.gold, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Catatan</div>
              <div style={{ fontSize: 12, color: C.text }}>{spk.catatan}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [spks, setSpks] = useState(SAMPLE_SPKS);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedSPK, setSelectedSPK] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAddSPK = (newSpk) => {
    setSpks(prev => [newSpk, ...prev]);
    setShowUpload(false);
    showToast(`SPK ${newSpk.nomorSpk} berhasil ditambahkan!`);
    setTab("spk");
  };

  const handleUpdateTermin = (spkId, terminId, updates) => {
    setSpks(prev => prev.map(s => s.id === spkId
      ? { ...s, termins: s.termins.map(t => t.id === terminId ? { ...t, ...updates } : t) }
      : s
    ));
  };

  // Stats
  const allTermins = spks.flatMap(s => s.termins);
  const stats = {
    total: spks.reduce((s, x) => s + x.nilaiKontrak, 0),
    count: spks.length,
    pVal: allTermins.filter(t => t.status === "paid").reduce((s, t) => s + t.nilai, 0),
    pCnt: allTermins.filter(t => t.status === "paid").length,
    ubVal: allTermins.filter(t => t.status === "unbilled").reduce((s, t) => s + t.nilai, 0),
    ubCnt: allTermins.filter(t => t.status === "unbilled").length,
    upVal: allTermins.filter(t => t.status === "unpaid").reduce((s, t) => s + t.nilai, 0),
    upCnt: allTermins.filter(t => t.status === "unpaid").length,
    terminCount: allTermins.length,
  };

  const filteredSPKs = spks.filter(s => {
    const matchSearch = search === "" || s.nomorSpk.toLowerCase().includes(search.toLowerCase()) || s.namaPerusahaan.toLowerCase().includes(search.toLowerCase()) || s.jenisPekerjaan.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || s.termins.some(t => t.status === filter);
    return matchSearch && matchFilter;
  });

  const S = {
    app: { fontFamily: F.body, background: C.bg, minHeight: "100vh", maxWidth: 480, margin: "0 auto", position: "relative" },
    header: { background: C.navy, padding: "20px 20px 0", position: "sticky", top: 0, zIndex: 100 },
    headerTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    logo: { fontSize: 20, fontWeight: 700, color: C.white, fontFamily: F.display, letterSpacing: "-0.01em" },
    logoSub: { fontSize: 10, color: "rgba(255,255,255,0.5)", letterSpacing: "0.1em", textTransform: "uppercase" },
    uploadBtn: {
      background: C.coral, color: C.white, border: "none", borderRadius: 10,
      padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
      fontFamily: F.body, display: "flex", alignItems: "center", gap: 6,
    },
    nav: { display: "flex", gap: 0 },
    navBtn: (active) => ({
      flex: 1, padding: "10px 0", background: "transparent", border: "none",
      borderBottom: `2px solid ${active ? C.coral : "transparent"}`,
      color: active ? C.white : "rgba(255,255,255,0.5)",
      fontSize: 13, fontWeight: active ? 700 : 500, cursor: "pointer",
      fontFamily: F.body, transition: "all 0.15s",
    }),
    content: { padding: "20px 16px", paddingBottom: 80 },
    card: { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px 18px", marginBottom: 12 },
    statGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 },
    statCard: (col) => ({ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }),
    inp: { flex: 1, border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 12px", fontSize: 13, fontFamily: F.body, color: C.text, background: C.surface, outline: "none" },
    select: { border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 12px", fontSize: 13, fontFamily: F.body, color: C.text, background: C.surface, outline: "none", cursor: "pointer" },
  };

  return (
    <div style={S.app}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
          background: toast.type === "success" ? C.green : C.coral,
          color: C.white, padding: "10px 20px", borderRadius: 30,
          fontSize: 13, fontWeight: 600, zIndex: 2000, whiteSpace: "nowrap",
          boxShadow: "0 8px 24px rgba(0,0,0,0.2)", fontFamily: F.body,
        }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={S.header}>
        <div style={S.headerTop}>
          <div>
            <div style={S.logo}>SPKFlow</div>
            <div style={S.logoSub}>Vendor Operations OS</div>
          </div>
          <button style={S.uploadBtn} onClick={() => setShowUpload(true)}>
            <span style={{ fontSize: 16 }}>+</span> Upload SPK
          </button>
        </div>
        <div style={S.nav}>
          {[["dashboard", "Dashboard"], ["spk", "Daftar SPK"]].map(([key, label]) => (
            <button key={key} style={S.navBtn(tab === key)} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
      </div>

      <div style={S.content}>
        {/* DASHBOARD */}
        {tab === "dashboard" && (
          <div>
            {/* Alert */}
            {stats.ubVal > 0 && (
              <div style={{ background: `linear-gradient(135deg, ${C.coral} 0%, ${C.coralLight} 100%)`, borderRadius: 16, padding: "18px 20px", marginBottom: 16, color: C.white }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.8, marginBottom: 4 }}>⚠ REVENUE AT RISK</div>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: F.display, marginBottom: 4 }}>{fmtS(stats.ubVal)}</div>
                <div style={{ fontSize: 12, opacity: 0.85 }}>{stats.ubCnt} termin belum di-invoice. Segera buat invoice!</div>
              </div>
            )}

            {/* Stat grid */}
            <div style={S.statGrid}>
              {[
                ["Sudah Lunas", fmtS(stats.pVal), `${stats.pCnt} termin`, C.green],
                ["Belum Invoice", fmtS(stats.ubVal), `${stats.ubCnt} termin`, C.coral],
                ["Belum Dibayar", fmtS(stats.upVal), `${stats.upCnt} termin`, C.purple],
                ["Total Kontrak", fmtS(stats.total), `${stats.count} SPK`, C.navy],
              ].map(([label, val, sub, col]) => (
                <div key={label} style={S.statCard(col)}>
                  <div style={{ fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: F.display, color: col }}>{val}</div>
                  <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 2 }}>{sub}</div>
                </div>
              ))}
            </div>

            {/* SPK List preview */}
            <div style={{ fontWeight: 700, fontSize: 13, color: C.text, marginBottom: 12 }}>SPK Aktif</div>
            {spks.slice(0, 3).map(s => {
              const unbilled = s.termins.filter(t => t.status === "unbilled").reduce((a, t) => a + t.nilai, 0);
              return (
                <div key={s.id} style={{ ...S.card, cursor: "pointer" }} onClick={() => { setSelectedSPK(s); }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{ fontSize: 11, color: C.coral, fontWeight: 700 }}>{s.nomorSpk}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.navy, fontFamily: F.display }}>{fmtS(s.nilaiKontrak)}</div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 4 }}>{s.jenisPekerjaan}</div>
                  <div style={{ fontSize: 11, color: C.textSecondary }}>{s.namaPerusahaan}</div>
                  {unbilled > 0 && (
                    <div style={{ marginTop: 8, fontSize: 11, color: C.coral, fontWeight: 600 }}>⚠ {fmtS(unbilled)} belum di-invoice</div>
                  )}
                </div>
              );
            })}

            {/* Upload CTA */}
            <div
              onClick={() => setShowUpload(true)}
              style={{ border: `2px dashed ${C.border}`, borderRadius: 14, padding: "18px", textAlign: "center", cursor: "pointer", marginTop: 4 }}
            >
              <div style={{ fontSize: 20, marginBottom: 6 }}>📄</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>Upload SPK Baru</div>
              <div style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>Foto / PDF → AI ekstrak data otomatis</div>
            </div>
          </div>
        )}

        {/* SPK LIST */}
        {tab === "spk" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <input style={{ ...S.inp }} placeholder="Cari SPK, perusahaan..." value={search} onChange={e => setSearch(e.target.value)} />
              <select style={S.select} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">Semua</option>
                <option value="unbilled">Belum Invoice</option>
                <option value="unpaid">Belum Bayar</option>
                <option value="paid">Lunas</option>
              </select>
            </div>

            {filteredSPKs.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 20px", color: C.textSecondary }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>Tidak ada SPK ditemukan</div>
              </div>
            )}

            {filteredSPKs.map(s => {
              const totalPaid = s.termins.filter(t => t.status === "paid").reduce((a, t) => a + t.nilai, 0);
              const progress = s.nilaiKontrak > 0 ? (totalPaid / s.nilaiKontrak) * 100 : 0;
              const hasIssue = s.termins.some(t => t.status === "unbilled" || t.status === "unpaid");

              return (
                <div key={s.id} style={{ ...S.card, cursor: "pointer", borderLeft: hasIssue ? `3px solid ${C.coral}` : `1px solid ${C.border}` }} onClick={() => setSelectedSPK(s)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div style={{ flex: 1, marginRight: 12 }}>
                      <div style={{ fontSize: 11, color: C.coral, fontWeight: 700, marginBottom: 3 }}>{s.nomorSpk}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>{s.jenisPekerjaan}</div>
                      <div style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{s.namaPerusahaan}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: C.navy, fontFamily: F.display }}>{fmtS(s.nilaiKontrak)}</div>
                      <div style={{ fontSize: 10, color: C.textTertiary, marginTop: 1 }}>{s.jangkaWaktu} bln</div>
                    </div>
                  </div>

                  {/* Progress */}
                  <div style={{ height: 4, background: C.surfaceAlt, borderRadius: 2, overflow: "hidden", marginBottom: 8 }}>
                    <div style={{ height: "100%", width: `${progress}%`, background: C.green, borderRadius: 2 }} />
                  </div>

                  {/* Termin badges */}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {s.termins.map(t => <Badge key={t.id} status={t.status} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {showUpload && <UploadSPKModal onClose={() => setShowUpload(false)} onConfirm={handleAddSPK} />}
      {selectedSPK && <SPKDetailModal spk={selectedSPK} onClose={() => setSelectedSPK(null)} onUpdateTermin={handleUpdateTermin} />}
    </div>
  );
}
