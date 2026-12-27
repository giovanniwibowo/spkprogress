// Satu-satunya tempat yang menyentuh penyimpanan browser.
// Saat database bersama dipakai, isi file ini yang diganti, bukan tiap fitur.

const baca = (gudang) => (kunci, bawaan) => {
  try {
    const mentah = gudang().getItem(kunci);
    return mentah === null ? bawaan : JSON.parse(mentah);
  } catch { return bawaan; }
};
const tulis = (gudang) => (kunci, nilai) => gudang().setItem(kunci, JSON.stringify(nilai));

const data = () => window.localStorage;
const sesi = () => window.sessionStorage;

export const bacaData = baca(data);
export const tulisData = tulis(data);
export const bacaSesi = baca(sesi);
export const tulisSesi = tulis(sesi);
export const hapusSesi = (kunci) => sesi().removeItem(kunci);

// Daftar yang rusak tidak boleh membuat aplikasi berhenti, dan tidak boleh hilang diam-diam:
// isi aslinya disalin ke "<kunci>_rusak" sebelum daftar kosong dipakai.
const AKHIRAN_RUSAK = '_rusak';
export const bacaDaftar = (kunci, bawaan = [], sah = () => true) => {
  const mentah = data().getItem(kunci);
  if (mentah === null) return bawaan;
  let isi = null;
  try { isi = JSON.parse(mentah); } catch { /* ditangani di bawah */ }
  const baik = Array.isArray(isi) ? isi.filter(o => o && typeof o === 'object' && !Array.isArray(o) && sah(o)) : null;
  if (baik && baik.length === isi.length) return isi;
  try { if (data().getItem(kunci + AKHIRAN_RUSAK) !== mentah) data().setItem(kunci + AKHIRAN_RUSAK, mentah); } catch { /* penyimpanan penuh */ }
  return baik || bawaan;
};
export const adaDataRusak = (daftarKunci) => daftarKunci.some(k => data().getItem(k + AKHIRAN_RUSAK) !== null);
export const adaData = (kunci) => data().getItem(kunci) !== null;
