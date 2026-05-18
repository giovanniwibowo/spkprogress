# SPKProgress v2.0

Aplikasi manajemen **SPK, Invoice, Faktur Pajak & Piutang** berbasis React.
Dibangun sesuai SRS v2.0 — siap deploy ke GitHub + Vercel.

---

## Fitur Lengkap

| Fitur | Keterangan |
|-------|-----------|
| Pre-SPK Flow | Talent onboard tanpa SPK formal — status Draft & Menunggu SPK |
| Edit SPK & Invoice | Edit dengan audit trail & alasan perubahan wajib |
| User Access (RBAC) | 3 role: Admin, Sales, Finance — akses berbeda tiap role |
| Upload File | Import data SPK/Invoice via Excel + download template berisi contoh |
| Export Excel | Export Daftar SPK, Invoice, dan Aging Piutang ke .xlsx |
| Dashboard Journey | Pipeline visual 6 tahap: Pre-SPK sampai Done Payment, klikable |
| Aging Piutang | Monitor umur piutang real-time dengan kode warna & bucket filter |
| Kalkulasi Pajak | DPP, VAT 11%, PPh23 2%, Fee AE 1% — semua otomatis |

---

## Deploy ke GitHub + Vercel

### Langkah 1 — Buat Repo di GitHub

1. Buka github.com -> klik New repository
2. Nama repo: spkprogress
3. JANGAN centang "Add README" (sudah ada)
4. Klik Create repository

### Langkah 2 — Upload ke GitHub (cara browser)

1. Di halaman repo kosong, klik "uploading an existing file"
2. Drag & drop seluruh ISI folder ini (bukan foldernya sendiri)
   Yang ter-upload harus langsung: package.json, public/, src/, dll
3. Tulis commit message: feat: SPKProgress v2.0
4. Klik Commit changes

Atau via Git CLI:
```bash
cd spkprogress-github
git init
git add .
git commit -m "feat: SPKProgress v2.0"
git branch -M main
git remote add origin https://github.com/USERNAME/spkprogress.git
git push -u origin main
```

### Langkah 3 — Deploy ke Vercel

1. Buka vercel.com -> Login dengan GitHub
2. Klik Add New Project -> pilih repo spkprogress
3. Framework Preset: Create React App (auto-detected)
4. Build Command: npm run build
5. Output Directory: build
6. Klik Deploy -> tunggu 2 menit -> Live!

### Update ke Versi Baru

Setiap push ke GitHub otomatis trigger re-deploy di Vercel:
```bash
git add .
git commit -m "fix: perbaikan X"
git push
```

---

## Jalankan Lokal

```bash
npm install
npm start
# Buka http://localhost:3000
```

Node.js versi 16+ diperlukan.

---

## Akun Demo

| Role    | Email                    | Password     |
|---------|--------------------------|--------------|
| Admin   | admin@spkprogress.id     | admin123     |
| Sales   | andi@spkprogress.id      | sales123     |
| Sales 2 | rina@spkprogress.id      | sales456     |
| Finance | finance@spkprogress.id   | finance123   |

Data disimpan di localStorage browser.

---

## Struktur Folder

```
src/
├── App.jsx              # Root: auth, routing, navbar, toast
├── index.js             # React entry point
├── index.css            # Global styles & CSS variables (dark theme)
├── constants.js         # Status enums, colors, JOURNEY, seed data
├── utils.js             # Tax calc, localStorage, Excel export/import/template
└── components/
    ├── UI.jsx           # Komponen reusable: Btn, Modal, Input, Badge, Toast
    ├── Login.jsx        # Halaman login + demo account shortcuts
    ├── Dashboard.jsx    # Pipeline journey + summary cards + aging chart
    ├── ListSPK.jsx      # Daftar SPK: filter, search, upload, export, aksi
    ├── ModalSPK.jsx     # Form tambah/edit SPK (Pre-SPK aware, field locking)
    ├── ModalInvoice.jsx # Form: tambah invoice, edit invoice, faktur, payment
    ├── AgingPiutang.jsx # Tabel aging + bucket filter + export
    └── UserManagement.jsx # CRUD user (Admin only)
```

---

## Riwayat Versi

| Versi | Tanggal | Perubahan |
|-------|---------|-----------|
| 1.0 | Q1 2026 | SPK, Invoice, Faktur Pajak, Pembayaran, Dashboard, Aging |
| 2.0 | Mei 2026 | Pre-SPK Flow, Edit + Audit Trail, RBAC, Upload/Template, Export Excel, Dashboard Journey |
