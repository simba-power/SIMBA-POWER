function hitungHOP(stok, konsumsiHarian) {
  return stok / konsumsiHarian;
}

// Urutan dari yang paling gawat ke paling aman
function tentukanStatus(hop, p) {
  if (hop <= p.leadTime) return 'KRITIS';
  if (hop <= p.batasPesan) return 'WASPADA';
  if (hop <= p.batasPeringatan) return 'MENIPIS';
  return 'AMAN';
}

function hitungBiayaHarian(konsumsiHarian, hargaPerTon) {
  return konsumsiHarian * hargaPerTon;
}

// 2,4 ton CO2 per ton batu bara hanyalah perkiraan. Ganti dengan rumus di laporanmu.
function hitungEmisiHarian(konsumsiHarian, faktor) {
  return konsumsiHarian * (faktor || 2.4);
}

function proyeksiStok(stokAwal, konsumsiHarian, jumlahHari) {
  const hasil = [];
  for (let hari = 0; hari <= jumlahHari; hari++) {
    hasil.push({ hari: hari, stok: Math.max(0, stokAwal - konsumsiHarian * hari) });
  }
  return hasil;
}

// Stok minimum (ton) yang harus selalu ada: konsumsi selama safety stock
function hitungStokPengaman(p) {
  return p.konsumsiHarian * p.safetyStock;
}

// Titik pesan ulang (ROP): stok saat harus memesan = konsumsi x (lead time + safety stock)
function hitungTitikPesan(p) {
  return p.konsumsiHarian * (p.leadTime + p.safetyStock);
}

// Berapa ton yang bisa dipesan tanpa melebihi kapasitas stockpile
function hitungRuangKosong(p) {
  return Math.max(0, p.kapasitas - p.stokAwal);
}

// Energi harian (GJ) dari nilai kalor kcal/kg: ton x 1000 kg x kcal x 4,1868 kJ / 1.000.000
function hitungEnergiHarianGJ(p) {
  return p.konsumsiHarian * 1000 * p.nilaiKalor * 4.1868 / 1000000;
}

function tambahHari(jumlahHari) {
  const t = new Date();
  t.setDate(t.getDate() + Math.round(jumlahHari));
  return t;
}

function formatTanggal(tanggal) {
  return tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRupiah(angka) {
  if (angka >= 1e9) return 'Rp ' + formatAngka(angka / 1e9, 2) + ' M';
  if (angka >= 1e6) return 'Rp ' + formatAngka(angka / 1e6, 1) + ' jt';
  return 'Rp ' + formatAngka(angka);
}

function formatAngka(angka, desimal) {
  const d = desimal || 0;
  return angka.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
}

// Status emisi terhadap batas harian: AMAN < 80%, WASPADA 80-100%, BAHAYA > 100%
function tentukanStatusEmisi(persen) {
  if (persen > 100) return 'BAHAYA';
  if (persen >= 80) return 'WASPADA';
  return 'AMAN';
}

// Seluruh keadaan pada waktu "sekarang". Stok berkurang mengikuti waktu:
// stok = stok saat dicatat - konsumsi per detik x detik sejak dicatat (x kecepatan simulasi)
function hitungKeadaan(p, kecepatan, sekarang) {
  const detik = Math.max(0, (sekarang - p.waktuCatat) / 1000) * (kecepatan || 1);
  const stok = Math.max(0, p.stokAwal - p.konsumsiHarian / 86400 * detik);
  const hop = hitungHOP(stok, p.konsumsiHarian);
  const emisi = hitungEmisiHarian(p.konsumsiHarian, p.faktorEmisi);
  const persenEmisi = emisi / p.batasEmisi * 100;
  return {
    stok: stok,
    hop: hop,
    status: tentukanStatus(hop, p),
    emisi: emisi,
    persenEmisi: persenEmisi,
    statusEmisi: tentukanStatusEmisi(persenEmisi),
    emisiKumulatif: emisi / 86400 * detik
  };
}
