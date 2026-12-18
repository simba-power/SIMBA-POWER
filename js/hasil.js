let ketukHasil = 0;

function tickHasil(k, p) {
  tampilkanBanner(k, p);
  document.getElementById('hop').textContent = formatAngka(k.hop, 1);
  const badge = document.getElementById('badge-status');
  badge.textContent = k.status;
  badge.className = 'badge badge-' + k.status;
  document.getElementById('h-emisi').textContent = formatAngka(k.emisi) + ' ton/hari';
  const be = document.getElementById('badge-emisi');
  be.textContent = k.statusEmisi + ' · ' + formatAngka(k.persenEmisi, 0) + '%';
  be.className = 'badge badge-' + k.statusEmisi;

  const habis = tambahHari(k.hop);
  const harusPesan = tambahHari(Math.max(0, k.hop - p.batasPesan));
  const baris = [
    ['Stok saat ini', formatAngka(k.stok) + ' ton'],
    ['Konsumsi harian', formatAngka(p.konsumsiHarian) + ' ton/hari'],
    ['Biaya batu bara harian', formatRupiah(hitungBiayaHarian(p.konsumsiHarian, p.harga))],
    ['Perkiraan emisi CO₂ harian', formatAngka(k.emisi) + ' ton (batas ' + formatAngka(p.batasEmisi) + ')'],
    ['Emisi CO₂ sejak pencatatan', formatAngka(k.emisiKumulatif, 1) + ' ton'],
    ['Energi dari batu bara per hari', formatAngka(hitungEnergiHarianGJ(p), 0) + ' GJ'],
    ['Stok pengaman (' + p.safetyStock + ' hari)', formatAngka(hitungStokPengaman(p)) + ' ton'],
    ['Titik pesan ulang (lead time + pengaman)', formatAngka(hitungTitikPesan(p)) + ' ton'],
    ['Ruang kosong stockpile', formatAngka(Math.max(0, p.kapasitas - k.stok)) + ' ton'],
    ['Perkiraan stok habis', formatTanggal(habis)],
    ['Batas waktu mulai memesan', (k.status === 'AMAN' || k.status === 'MENIPIS') ? formatTanggal(harusPesan) : 'Sekarang']
  ];
  document.getElementById('isi-tabel').innerHTML = baris.map(function (b) {
    return '<tr><td>' + b[0] + '</td><td><strong>' + b[1] + '</strong></td></tr>';
  }).join('');

  const saran = {
    AMAN: 'Stok aman. Pantau berkala dan jadwalkan pemesanan sebelum HOP mencapai H-' + p.batasPeringatan + '.',
    MENIPIS: 'Mulai siapkan rencana pemesanan. Minta penawaran dan konfirmasi jadwal tongkang.',
    WASPADA: 'Pesan sekarang. Pesanan baru butuh ' + p.leadTime + ' hari, sedangkan stok cukup ' + formatAngka(k.hop, 1) + ' hari.',
    KRITIS: 'Ambil tindakan darurat: percepat pengiriman yang tertunda, cari pasokan cadangan, dan pertimbangkan menurunkan beban.'
  };
  document.getElementById('saran').textContent = saran[k.status];

  if (ketukHasil % 10 === 0) {
    document.getElementById('grafik').innerHTML = grafikProyeksi(proyeksiStok(k.stok, p.konsumsiHarian, 30), p);
  }
  ketukHasil++;
}

renderTopbar('hasil');
mulaiMesin(tickHasil);
