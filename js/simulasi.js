const KONTROL = ['stokAwal', 'konsumsiHarian', 'leadTime'];
let dasar;

function gambarSimulasi() {
  const p = Object.assign({}, dasar);
  KONTROL.forEach(function (k) {
    p[k] = Number(document.getElementById(k).value);
    document.getElementById('v-' + k).textContent = formatAngka(p[k]);
  });

  const hop = hitungHOP(p.stokAwal, p.konsumsiHarian);
  const status = tentukanStatus(hop, p);
  const persenEmisi = hitungEmisiHarian(p.konsumsiHarian, p.faktorEmisi) / p.batasEmisi * 100;
  document.getElementById('hop').textContent = formatAngka(hop, 1);
  const badge = document.getElementById('badge-status');
  badge.textContent = status;
  badge.className = 'badge badge-' + status;
  const be = document.getElementById('badge-emisi');
  const se = tentukanStatusEmisi(persenEmisi);
  be.textContent = 'Emisi ' + se + ' · ' + formatAngka(persenEmisi, 0) + '%';
  be.className = 'badge badge-' + se;

  const selisih = hop - p.leadTime;
  document.getElementById('kesimpulan').textContent = selisih > 0
    ? 'Stok bertahan ' + formatAngka(selisih, 1) + ' hari lebih lama dari lead time pasokan.'
    : 'Stok habis ' + formatAngka(-selisih, 1) + ' hari sebelum pasokan baru bisa tiba.';

  const hari = Math.min(120, Math.max(30, Math.ceil(hop) + 5));
  document.getElementById('grafik').innerHTML = grafikProyeksi(proyeksiStok(p.stokAwal, p.konsumsiHarian, hari), p);
}

async function mulaiSimulasi() {
  renderTopbar('simulasi');
  mulaiMesin();                                  // jam dan notifikasi tetap berjalan
  const p = await ambilParameter();
  const k = hitungKeadaan(p, await ambilKecepatan(), Date.now());
  dasar = Object.assign({}, p, { stokAwal: Math.round(k.stok) });   // mulai dari stok saat ini

  KONTROL.forEach(function (nama) {
    const el = document.getElementById(nama);
    if (nama === 'stokAwal') el.max = dasar.kapasitas;
    if (nama === 'konsumsiHarian') el.max = Math.max(10000, dasar.konsumsiHarian * 2);
    if (nama === 'leadTime') el.max = Math.max(30, dasar.leadTime * 2);
    el.value = dasar[nama];
    el.addEventListener('input', gambarSimulasi);
  });
  document.getElementById('tombol-reset').addEventListener('click', function () {
    KONTROL.forEach(function (nama) { document.getElementById(nama).value = dasar[nama]; });
    gambarSimulasi();
  });
  gambarSimulasi();
}

mulaiSimulasi();
