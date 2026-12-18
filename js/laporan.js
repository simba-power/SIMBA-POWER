let barisProyeksi = [];
let barisHistori = [];

function unduhCsv(nama, isi) {
  const tautan = document.createElement('a');
  tautan.href = URL.createObjectURL(new Blob(['\ufeff' + isi], { type: 'text/csv' }));
  tautan.download = nama;
  tautan.click();
}

async function tampilkanHistori() {
  barisHistori = (await ambilHistori()).slice().reverse();
  document.getElementById('isi-histori').innerHTML = barisHistori.length === 0
    ? '<tr><td colspan="6" class="redup">Belum ada histori. Histori tercatat saat data diinput, status berubah, atau saat kamu menekan "Catat sekarang".</td></tr>'
    : barisHistori.map(function (h) {
        return '<tr><td>' + new Date(h.waktu).toLocaleString('id-ID') + '</td>' +
          '<td>' + formatAngka(h.stok) + ' ton</td><td>' + formatAngka(h.hop, 1) + '</td>' +
          '<td>' + badgeStatus(h.status) + '</td><td>' + badgeStatus(h.statusEmisi) + '</td>' +
          '<td>' + esc(h.keterangan) + '</td></tr>';
      }).join('');
}

async function mulaiLaporan() {
  renderTopbar('laporan');
  await mulaiMesin();
  const p = await ambilParameter();
  const k = keadaanSekarang();
  document.getElementById('sub').textContent = p.namaPltu + '  ·  dibuat ' + new Date().toLocaleString('id-ID');

  barisProyeksi = proyeksiStok(k.stok, p.konsumsiHarian, 60)
    .filter(function (d) { return d.hari % 5 === 0; })
    .map(function (d) {
      const hop = hitungHOP(d.stok, p.konsumsiHarian);
      return { hari: d.hari, tanggal: formatTanggal(tambahHari(d.hari)), stok: d.stok, hop: hop, status: tentukanStatus(hop, p) };
    });
  document.getElementById('isi-tabel').innerHTML = barisProyeksi.map(function (b) {
    return '<tr><td>H+' + b.hari + '</td><td>' + b.tanggal + '</td><td>' + formatAngka(b.stok) +
      ' ton</td><td>' + formatAngka(b.hop, 1) + '</td><td>' + badgeStatus(b.status) + '</td></tr>';
  }).join('');
  await tampilkanHistori();

  document.getElementById('tombol-csv').addEventListener('click', function () {
    unduhCsv('proyeksi-stok-batubara.csv', ['hari;tanggal;stok_ton;hop_hari;status'].concat(barisProyeksi.map(function (b) {
      return [b.hari, b.tanggal, Math.round(b.stok), b.hop.toFixed(1), b.status].join(';');
    })).join('\n'));
  });
  document.getElementById('tombol-csv-histori').addEventListener('click', function () {
    unduhCsv('histori-stok-batubara.csv', ['waktu;stok_ton;hop_hari;status_stok;status_emisi;keterangan'].concat(barisHistori.map(function (h) {
      return [new Date(h.waktu).toLocaleString('id-ID'), h.stok, h.hop, h.status, h.statusEmisi, '"' + h.keterangan.replace(/"/g, '""') + '"'].join(';');
    })).join('\n'));
  });
  document.getElementById('tombol-catat').addEventListener('click', async function () {
    await catatHistori('Catatan manual');
    await tampilkanHistori();
    tampilkanToast('Kondisi saat ini dicatat di histori.');
  });
  document.getElementById('tombol-hapus').addEventListener('click', async function () {
    if (!confirm('Hapus semua histori?')) return;
    await hapusHistori();
    await tampilkanHistori();
  });
  document.getElementById('tombol-cetak').addEventListener('click', function () { window.print(); });
}

mulaiLaporan();
