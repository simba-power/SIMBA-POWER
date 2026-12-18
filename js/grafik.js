// Grafik SVG buatan sendiri, tanpa library. Mengembalikan teks SVG.

function grafikProyeksi(data, p) {
  const W = 640, H = 280, kiri = 56, kanan = 16, atas = 16, bawah = 36;
  const maxHari = data[data.length - 1].hari || 1;
  const maxStok = Math.max(p.kapasitas, data[0].stok) * 1.05;
  const x = function (h) { return kiri + (h / maxHari) * (W - kiri - kanan); };
  const y = function (s) { return atas + (1 - s / maxStok) * (H - atas - bawah); };

  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="grafik" role="img" aria-label="Proyeksi stok batu bara">';

  // garis bantu horizontal + label sumbu Y
  for (let i = 0; i <= 4; i++) {
    const nilai = (maxStok / 4) * i;
    svg += '<line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y(nilai) + '" y2="' + y(nilai) + '" class="g-bantu"/>';
    svg += '<text x="' + (kiri - 8) + '" y="' + (y(nilai) + 4) + '" class="g-teks" text-anchor="end">' + Math.round(nilai / 1000) + 'k</text>';
  }

  // label sumbu X
  const langkah = maxHari > 40 ? 10 : 5;
  for (let h = 0; h <= maxHari; h += langkah) {
    svg += '<text x="' + x(h) + '" y="' + (H - 12) + '" class="g-teks" text-anchor="middle">H+' + h + '</text>';
  }

  // garis ambang: stok saat kritis (lead time) dan saat waktunya pesan
  const stokKritis = p.konsumsiHarian * p.leadTime;
  const stokPesan = p.konsumsiHarian * p.batasPesan;
  svg += '<line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y(stokPesan) + '" y2="' + y(stokPesan) + '" class="g-ambang g-pesan"/>';
  svg += '<line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y(stokKritis) + '" y2="' + y(stokKritis) + '" class="g-ambang g-kritis"/>';
  svg += '<text x="' + (W - kanan - 4) + '" y="' + (y(stokPesan) - 5) + '" class="g-teks g-pesan-t" text-anchor="end">Batas pesan (H-' + p.batasPesan + ')</text>';
  svg += '<text x="' + (W - kanan - 4) + '" y="' + (y(stokKritis) - 5) + '" class="g-teks g-kritis-t" text-anchor="end">Kritis (lead time ' + p.leadTime + ' hari)</text>';

  // area + garis stok
  const titik = data.map(function (d) { return x(d.hari) + ',' + y(d.stok); }).join(' ');
  svg += '<polygon points="' + kiri + ',' + y(0) + ' ' + titik + ' ' + x(maxHari) + ',' + y(0) + '" class="g-area"/>';
  svg += '<polyline points="' + titik + '" class="g-garis"/>';
  svg += '</svg>';
  return svg;
}

function grafikDonut(persen, label) {
  const r = 54, keliling = 2 * Math.PI * r;
  const isi = Math.max(0, Math.min(100, persen)) / 100 * keliling;
  return '<svg viewBox="0 0 140 140" class="donut" role="img" aria-label="' + label + '">' +
    '<circle cx="70" cy="70" r="' + r + '" class="d-latar"/>' +
    '<circle cx="70" cy="70" r="' + r + '" class="d-isi" stroke-dasharray="' + isi + ' ' + keliling + '" transform="rotate(-90 70 70)"/>' +
    '<text x="70" y="76" text-anchor="middle" class="d-teks">' + Math.round(persen) + '%</text>' +
  '</svg>';
}
