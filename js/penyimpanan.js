const KUNCI_PARAMETER = 'simba_parameter';
const KUNCI_PENGIRIMAN = 'simba_pengiriman';
const KUNCI_HISTORI = 'simba_histori';
const KUNCI_NOTIF = 'simba_notifikasi';
const KUNCI_STATUS = 'simba_status_terakhir';
const KUNCI_KECEPATAN = 'simba_kecepatan';
const BATAS_CATATAN = 500;

const PARAMETER_DEFAULT = {
  namaPltu: 'PLTU Unit 1',
  stokAwal: 85000,       // stok (ton) pada saat waktuCatat
  kapasitas: 120000,
  konsumsiHarian: 4200,
  nilaiKalor: 4600,
  leadTime: 12,
  safetyStock: 5,
  harga: 1380000,
  batasPeringatan: 30,   // H-30: stok mulai menipis
  batasPesan: 26,        // H-26: waktunya cek dan pesan
  faktorEmisi: 2.4,      // ton CO2 per ton batu bara (perkiraan)
  batasEmisi: 13000      // batas emisi CO2 harian (ton/hari), asumsi
};

const PENGIRIMAN_DEFAULT = [
  { tongkang: 'TB Samudra 07',   tonase: 6000, tiba: '16 Des', status: 'Tiba' },
  { tongkang: 'TB Nusantara 12', tonase: 5500, tiba: '18 Des', status: 'Dikirim' },
  { tongkang: 'TB Bahari 03',    tonase: 4800, tiba: '21 Des', status: 'Tertunda' }
];

function bacaJson(kunci, bawaan) {
  try {
    const teks = localStorage.getItem(kunci);
    return teks ? JSON.parse(teks) : bawaan;
  } catch (e) { return bawaan; }
}

// ---- Parameter ----
async function ambilParameter() {
  const p = Object.assign({}, PARAMETER_DEFAULT, bacaJson(KUNCI_PARAMETER, {}));
  if (!p.waktuCatat) {            // pertama kali: mulai "jam berjalan" dari sekarang
    p.waktuCatat = Date.now();
    localStorage.setItem(KUNCI_PARAMETER, JSON.stringify(p));
  }
  return p;
}
async function simpanParameter(p) { localStorage.setItem(KUNCI_PARAMETER, JSON.stringify(p)); }
async function resetParameter() {
  localStorage.removeItem(KUNCI_PARAMETER);
  localStorage.removeItem(KUNCI_STATUS);
}

// ---- Kecepatan waktu (1 = waktu nyata; lebih besar untuk demo) ----
async function ambilKecepatan() { return Number(localStorage.getItem(KUNCI_KECEPATAN)) || 1; }
async function simpanKecepatan(k) { localStorage.setItem(KUNCI_KECEPATAN, String(k)); }

// ---- Pengiriman ----
async function ambilPengiriman() { return bacaJson(KUNCI_PENGIRIMAN, PENGIRIMAN_DEFAULT.slice()); }
async function simpanPengiriman(daftar) { localStorage.setItem(KUNCI_PENGIRIMAN, JSON.stringify(daftar)); }

// ---- Histori ----
async function ambilHistori() { return bacaJson(KUNCI_HISTORI, []); }
async function tambahHistori(catatan) {
  const daftar = bacaJson(KUNCI_HISTORI, []);
  daftar.push(catatan);
  localStorage.setItem(KUNCI_HISTORI, JSON.stringify(daftar.slice(-BATAS_CATATAN)));
}
async function hapusHistori() { localStorage.removeItem(KUNCI_HISTORI); }

// ---- Notifikasi ----
async function ambilNotifikasi() { return bacaJson(KUNCI_NOTIF, []); }
async function tambahNotifikasi(n) {
  const daftar = bacaJson(KUNCI_NOTIF, []);
  daftar.push(Object.assign({ waktu: Date.now(), dibaca: false }, n));
  localStorage.setItem(KUNCI_NOTIF, JSON.stringify(daftar.slice(-100)));
}
async function tandaiSemuaDibaca() {
  const daftar = bacaJson(KUNCI_NOTIF, []).map(function (n) { n.dibaca = true; return n; });
  localStorage.setItem(KUNCI_NOTIF, JSON.stringify(daftar));
}

// ---- Status terakhir (supaya notifikasi hanya muncul saat status berganti) ----
async function ambilStatusTerakhir() { return bacaJson(KUNCI_STATUS, null); }
async function simpanStatusTerakhir(s) { localStorage.setItem(KUNCI_STATUS, JSON.stringify(s)); }
