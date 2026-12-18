// Grafik SVG buatan sendiri dengan tooltip interaktif (laptop & HP).

function grafikProyeksi(data, p) {
  const W = 640, H = 280, kiri = 56, kanan = 16, atas = 16, bawah = 36;
  const maxHari = data[data.length - 1].hari || 1;
  const maxStok = Math.max(p.kapasitas, data[0].stok) * 1.05;
  const x = function (h) { return kiri + (h / maxHari) * (W - kiri - kanan); };
  const y = function (s) { return atas + (1 - s / maxStok) * (H - atas - bawah); };

  // Siapkan data lengkap per titik untuk tooltip
  const daftarTitik = data.map(function (d) {
    const hopTitik = p.konsumsiHarian > 0 ? (d.stok / p.konsumsiHarian) : 0;
    let status = 'AMAN';
    if (d.stok <= 0) status = 'HABIS';
    else if (hopTitik <= p.leadTime) status = 'KRITIS';
    else if (hopTitik <= p.batasPesan) status = 'PERLU PESAN';

    return {
      hari: d.hari,
      stok: Math.round(d.stok),
      hop: hopTitik.toFixed(1).replace('.', ','),
      status: status,
      cx: Number(x(d.hari).toFixed(2)),
      cy: Number(y(d.stok).toFixed(2))
    };
  });

  const dataJson = JSON.stringify(daftarTitik).replace(/"/g, '&quot;');

  let svg = '<div class="grafik-interaktif" style="position:relative; width:100%; user-select:none;" data-titik="' + dataJson + '" onmousemove="gerakGrafik(event, this)" ontouchmove="gerakGrafik(event, this)" ontouchstart="gerakGrafik(event, this)" onmouseleave="sembunyiGrafik(this)" ontouchend="sembunyiGrafik(this)">';
  svg += '<svg viewBox="0 0 ' + W + ' ' + H + '" class="grafik" role="img" aria-label="Proyeksi stok batu bara" style="display:block; width:100%; height:auto; overflow:visible;">';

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

  // elemen penunjuk interaktif (garis vertikal + titik bulat)
  svg += '<line class="g-kursor-garis" x1="0" y1="' + atas + '" x2="0" y2="' + (H - bawah) + '" stroke="#1f2937" stroke-width="1.2" stroke-dasharray="3 3" style="display:none; pointer-events:none;"/>';
  svg += '<circle class="g-kursor-titik" cx="0" cy="0" r="5" fill="#111827" stroke="#ffffff" stroke-width="2" style="display:none; pointer-events:none;"/>';
  svg += '</svg>';

  // kotak keterangan melayang (tooltip)
  svg += '<div class="g-tooltip" style="display:none; position:absolute; top:8px; left:0; background:rgba(17, 24, 39, 0.94); color:#ffffff; padding:8px 12px; border-radius:10px; font-size:12px; line-height:1.45; pointer-events:none; box-shadow:0 6px 18px rgba(0,0,0,0.18); z-index:20; white-space:nowrap;"></div>';
  svg += '</div>';

  return svg;
}

function gerakGrafik(event, wadah) {
  const svgEl = wadah.querySelector('svg');
  const garis = wadah.querySelector('.g-kursor-garis');
  const titik = wadah.querySelector('.g-kursor-titik');
  const tooltip = wadah.querySelector('.g-tooltip');
  if (!svgEl || !garis || !titik || !tooltip) return;

  const daftar = JSON.parse(wadah.getAttribute('data-titik') || '[]');
  if (daftar.length === 0) return;

  const sumber = event.touches && event.touches.length > 0 ? event.touches[0] : event;
  const rect = svgEl.getBoundingClientRect();
  if (!rect.width) return;

  // Konversi posisi kursor layar ke koordinat viewBox SVG (0..640)
  const rasioX = (sumber.clientX - rect.left) / rect.width;
  const svgX = rasioX * 640;

  // Cari titik hari terdekat dengan posisi kursor
  let terdekat = daftar[0];
  let jarakMin = Math.abs(svgX - terdekat.cx);
  for (let i = 1; i < daftar.length; i++) {
    const jarak = Math.abs(svgX - daftar[i].cx);
    if (jarak < jarakMin) {
      jarakMin = jarak;
      terdekat = daftar[i];
    }
  }

  // Pindahkan garis vertikal dan titik bulat ke titik terdekat
  garis.setAttribute('x1', terdekat.cx);
  garis.setAttribute('x2', terdekat.cx);
  garis.style.display = 'block';

  titik.setAttribute('cx', terdekat.cx);
  titik.setAttribute('cy', terdekat.cy);
  titik.style.display = 'block';

  // Format angka stok (contoh: 84.990 ton)
  const stokTeks = typeof formatAngka === 'function'
    ? formatAngka(terdekat.stok)
    : terdekat.stok.toLocaleString('id-ID');

  const warnaStatus = terdekat.status === 'AMAN' ? '#4ade80'
    : (terdekat.status === 'PERLU PESAN' ? '#facc15' : '#f87171');

  tooltip.innerHTML =
    '<div style="font-weight:700; margin-bottom:2px;">Hari ke-' + terdekat.hari + ' (H+' + terdekat.hari + ')</div>' +
    '<div>Stok: <strong>' + stokTeks + ' ton</strong></div>' +
    '<div>Sisa HOP: <strong>' + terdekat.hop + ' hari</strong></div>' +
    '<div>Status: <strong style="color:' + warnaStatus + ';">' + terdekat.status + '</strong></div>';

  tooltip.style.display = 'block';

  // Posisikan tooltip agar tidak keluar dari pinggir kanan/kiri layar
  const posXPx = (terdekat.cx / 640) * rect.width;
  const posYPx = (terdekat.cy / 280) * rect.height;
  const lebarTip = tooltip.offsetWidth || 150;
  const tinggiTip = tooltip.offsetHeight || 75;

  let kiriTip = posXPx + 12;
  if (kiriTip + lebarTip > rect.width) {
    kiriTip = posXPx - lebarTip - 12;
  }
  if (kiriTip < 4) kiriTip = 4;

  let atasTip = posYPx - tinggiTip - 10;
  if (atasTip < 4) {
    atasTip = posYPx + 14;
  }

  tooltip.style.left = kiriTip + 'px';
  tooltip.style.top = atasTip + 'px';
}

function sembunyiGrafik(wadah) {
  const garis = wadah.querySelector('.g-kursor-garis');
  const titik = wadah.querySelector('.g-kursor-titik');
  const tooltip = wadah.querySelector('.g-tooltip');
  if (garis) garis.style.display = 'none';
  if (titik) titik.style.display = 'none';
  if (tooltip) tooltip.style.display = 'none';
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