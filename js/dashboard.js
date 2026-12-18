let pengirimanDash = [];
let ketukDash = 0;

function tickDashboard(k, p) {
  const hopTeks = formatAngka(k.hop, 1);
  document.getElementById('angka-stok').textContent = formatAngka(k.stok);
  document.getElementById('angka-hop').textContent = hopTeks;
  document.getElementById('angka-lead').textContent = p.leadTime;
  document.getElementById('hop-besar').textContent = hopTeks;
  document.getElementById('angka-emisi').textContent = formatAngka(k.emisi);

  const badge = document.getElementById('badge-status');
  badge.textContent = k.status;
  badge.className = 'badge badge-' + k.status;
  const badgeEmisi = document.getElementById('badge-emisi');
  badgeEmisi.textContent = k.statusEmisi + ' · ' + formatAngka(k.persenEmisi, 0) + '% batas';
  badgeEmisi.className = 'badge badge-' + k.statusEmisi;

  tampilkanBanner(k, p);

  // Pasokan: tonase yang masih dalam perjalanan
  const dalamJalan = pengirimanDash.filter(function (t) { return t.status !== 'Tiba'; })
    .reduce(function (jml, t) { return jml + Number(t.tonase); }, 0);
  document.getElementById('pasokan-ton').textContent = formatAngka(dalamJalan) + ' ton';
  document.getElementById('pasokan-hop').textContent = formatAngka(hitungHOP(k.stok + dalamJalan, p.konsumsiHarian), 1) + ' hari';

  const persen = k.stok / p.kapasitas * 100;
  document.getElementById('donut').innerHTML = grafikDonut(persen, 'Isi stockpile ' + Math.round(persen) + ' persen');
  document.getElementById('donut-ket').textContent = formatAngka(k.stok) + ' dari ' + formatAngka(p.kapasitas) + ' ton';

  // Grafik cukup digambar ulang tiap 10 detik
  if (ketukDash % 10 === 0) {
    document.getElementById('grafik').innerHTML =
      grafikProyeksi(proyeksiStok(k.stok, p.konsumsiHarian, 30), p);
  }
  ketukDash++;
}

async function mulaiDashboard() {
  renderTopbar('dashboard');
  const p = await ambilParameter();
  pengirimanDash = await ambilPengiriman();

  document.getElementById('judul').textContent = 'Selamat datang, ' + pengguna.nama;
  document.getElementById('subjudul').textContent =
    p.namaPltu + '  ·  Kapasitas stockpile ' + formatAngka(p.kapasitas) + ' ton  ·  Data diperbarui tiap detik';

  document.getElementById('isi-tabel').innerHTML = pengirimanDash.length === 0
    ? '<tr><td colspan="4" class="redup">Belum ada pengiriman. Tambahkan di menu Input Data.</td></tr>'
    : pengirimanDash.map(function (t) {
        return '<tr><td><strong>' + esc(t.tongkang) + '</strong></td>' +
          '<td>' + formatAngka(t.tonase) + ' ton</td><td>' + esc(t.tiba) + '</td>' +
          '<td>' + badgeStatus(t.status) + '</td></tr>';
      }).join('');

  mulaiMesin(tickDashboard);
}

mulaiDashboard();
