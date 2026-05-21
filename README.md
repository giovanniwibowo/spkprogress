# SPKProgress v2.1

Sistem Manajemen SPK, Invoice & Piutang untuk perusahaan vendor/IT services.

## ✨ Fitur Baru v2.1

- **Billing Plan**: Finance/Admin bisa set jadwal rencana pengiriman invoice per termin → dashboard otomatis tampilkan forecast tagihan bulan ini & bulan depan
- **Invoice At-Risk Alerts**: 3 fase highlight — 🟡 Upcoming (7 hari), 🟠 Due Today, 🔴 Overdue (beserta hari keterlambatan) — muncul di Dashboard, Daftar SPK, Detail SPK, dan notifikasi lonceng navbar
- **Masa Berlaku Faktur Pajak**: Indikator real-time sisa hari berlaku faktur (aturan: expired tanggal 10 bulan berikutnya). Color-coded: Hijau → Kuning → Oranye → Merah

## Deploy ke GitHub + Vercel

### Cara upload ke repo existing (github.dev)

1. Buka `github.dev/<username>/<repo>` (tekan `.` di halaman GitHub repo)
2. Di Explorer panel, **upload** semua file dari zip ini ke posisi yang sama
3. Untuk replace file: drag & drop dari file explorer komputer ke panel GitHub
4. File yang perlu diupdate:
   - `src/App.jsx` ← replace
   - `src/constants.js` ← replace
   - `src/utils.js` ← replace
   - `src/index.js` ← replace
   - `src/index.css` ← replace
   - `src/components/UI.jsx` ← replace
   - `src/components/Login.jsx` ← replace
   - `src/components/Dashboard.jsx` ← replace
   - `src/components/ListSPK.jsx` ← replace
   - `src/components/ModalSPK.jsx` ← replace
   - `src/components/ModalInvoice.jsx` ← replace
   - `src/components/ModalDetail.jsx` ← replace
   - `src/components/AgingPiutang.jsx` ← replace
   - `src/components/UserManagement.jsx` ← replace
   - `src/components/BillingPlanModal.jsx` ← **FILE BARU**
   - `src/components/AtRiskPanel.jsx` ← **FILE BARU**
   - `package.json` ← replace (ditambah tailwindcss)
   - `tailwind.config.js` ← **FILE BARU**
   - `postcss.config.js` ← **FILE BARU**
5. Commit changes → Vercel auto-rebuild

### Jalankan lokal

```bash
npm install
npm start
# Buka http://localhost:3000
```

## Akun Demo

| Role    | Email                    | Password     |
|---------|--------------------------|--------------|
| Admin   | admin@spkprogress.id     | admin123     |
| Sales   | andi@spkprogress.id      | sales123     |
| Sales 2 | rina@spkprogress.id      | sales456     |
| Finance | finance@spkprogress.id   | finance123   |

## Struktur File

```
src/
├── App.jsx                    # Root: auth, navbar, routing, at-risk bell
├── index.js / index.css
├── constants.js               # Status enums, colors, billing plan, at-risk, faktur urgency
├── utils.js                   # Tax calc, billing plan helpers, faktur expiry, at-risk logic, xlsx
└── components/
    ├── UI.jsx                 # Shared components: Btn, Modal, FakturExpiryBadge, AtRiskBadge
    ├── Login.jsx
    ├── Dashboard.jsx          # Pipeline + summary + at-risk card + billing forecast
    ├── ListSPK.jsx            # Daftar SPK dengan at-risk badges + filter
    ├── ModalSPK.jsx           # Form tambah/edit SPK
    ├── ModalInvoice.jsx       # Invoice + Faktur (dengan expiry indicator) + Payment
    ├── ModalDetail.jsx        # Detail SPK: tab Invoice, Billing Plan, Info, Audit
    ├── BillingPlanModal.jsx   # ★ BARU: kelola entri billing plan
    ├── AtRiskPanel.jsx        # ★ BARU: panel notifikasi at-risk
    ├── AgingPiutang.jsx       # Aging piutang + faktur expiry
    └── UserManagement.jsx
```

## Riwayat Versi

| Versi | Perubahan |
|-------|-----------|
| 1.0 | SPK, Invoice, Faktur, Pembayaran, Dashboard, Aging |
| 2.0 | Pre-SPK Flow, Edit+Audit, RBAC, Upload/Template, Export Excel, Dashboard Journey |
| 2.1 | Billing Plan, Invoice At-Risk Alerts, Masa Berlaku Faktur Pajak |
