// "Mesin" real time: berdetak tiap detik, menghitung ulang stok, memeriksa
// perubahan status, mengirim notifikasi, dan memanggil fungsi tiap halaman.
let _p = null, _kec = 1, _callback = null, _sibuk = false;

function perbaruiJam() {
  const el = document.getElementById('jam');
  if (!el) return;
  const n = new Date();
  el.textContent = n.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' · ' +
    n.toLocaleTimeString('id-ID') + (_kec > 1 ? ' · simulasi ×' + formatAngka(_kec) : '');
}

async function muatUlangMesin() {
  _p = await ambilParameter();
  _kec = await ambilKecepatan();
}

function keadaanSekarang() { return hitungKeadaan(_p, _kec, Date.now()); }

// Ubah kecepatan tanpa membuat stok "melompat": stok saat ini dijadikan titik awal baru
async function ubahKecepatan(kecBaru) {
  const k = keadaanSekarang();
  _p.stokAwal = Math.round(k.stok);
  _p.waktuCatat = Date.now();
  await simpanParameter(_p);
  await simpanKecepatan(kecBaru);
  await muatUlangMesin();
}

async function catatHistori(keterangan) {
  const k = keadaanSekarang();
  await tambahHistori({
    waktu: Date.now(), stok: Math.round(k.stok), hop: Number(k.hop.toFixed(1)),
    status: k.status, statusEmisi: k.statusEmisi, keterangan: keterangan
  });
}

async function periksaPerubahan(k) {
  const terakhir = await ambilStatusTerakhir();
  if (terakhir && terakhir.stok === k.status && terakhir.emisi === k.statusEmisi) return;
  await simpanStatusTerakhir({ stok: k.status, emisi: k.statusEmisi });

  const baru = [];
  if (!terakhir || terakhir.stok !== k.status) {
    baru.push({ jenis: 'Stok', tingkat: k.status, pesan: pesanNotifStok(k.status, k.hop, _p) });
  }
  if (!terakhir || terakhir.emisi !== k.statusEmisi) {
    baru.push({ jenis: 'Emisi', tingkat: k.statusEmisi, pesan: pesanNotifEmisi(k, _p) });
  }
  // Saat pertama kali dibuka dan semuanya AMAN, tidak perlu notifikasi
  const tampil = terakhir ? baru : baru.filter(function (n) { return n.tingkat !== 'AMAN'; });

  for (const n of tampil) {
    await tambahNotifikasi(n);
    kirimNotifBrowser(n);
    tampilkanToast(n.jenis + ' ' + n.tingkat + ': ' + n.pesan);
  }
  if (tampil.length > 0) {
    await catatHistori('Status berubah: stok ' + k.status + ', emisi ' + k.statusEmisi);
    perbaruiLonceng();
  }
}

function kirimNotifBrowser(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { new Notification('SIMBA POWER · ' + n.jenis + ' ' + n.tingkat, { body: n.pesan, icon: 'img/logo.png' }); }
  catch (e) { /* beberapa browser memblokir; abaikan */ }
}

async function ketuk() {
  if (_sibuk) return;
  _sibuk = true;
  try {
    const k = keadaanSekarang();
    perbaruiJam();
    await periksaPerubahan(k);
    if (_callback) _callback(k, _p);
  } finally { _sibuk = false; }
}

async function mulaiMesin(callback) {
  _callback = callback || null;
  await muatUlangMesin();
  window.addEventListener('storage', muatUlangMesin);   // tab lain mengubah data
  await ketuk();
  setInterval(ketuk, 1000);
}
