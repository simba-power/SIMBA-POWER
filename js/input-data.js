const DAFTAR_FIELD = [
  'namaPltu', 'stokAwal', 'kapasitas', 'konsumsiHarian', 'nilaiKalor', 'harga',
  'leadTime', 'safetyStock', 'batasPeringatan', 'batasPesan', 'faktorEmisi', 'batasEmisi'
];
let daftarPengiriman = [];

function isiForm(p) {
  DAFTAR_FIELD.forEach(function (f) { document.getElementById(f).value = p[f]; });
}

function bacaForm() {
  const p = {};
  DAFTAR_FIELD.forEach(function (f) {
    const nilai = document.getElementById(f).value;
    p[f] = f === 'namaPltu' ? nilai.trim() : Number(nilai);
  });
  return p;
}

function validasi(p) {
  if (!p.namaPltu) return 'Nama PLTU wajib diisi.';
  for (const f of DAFTAR_FIELD) {
    if (f !== 'namaPltu' && (isNaN(p[f]) || p[f] < 0)) return 'Semua angka harus diisi dan tidak boleh negatif.';
  }
  if (p.konsumsiHarian <= 0) return 'Konsumsi harian harus lebih dari 0.';
  if (p.batasEmisi <= 0) return 'Batas emisi harus lebih dari 0.';
  if (p.stokAwal > p.kapasitas) return 'Stok tidak boleh melebihi kapasitas stockpile.';
  if (p.batasPesan > p.batasPeringatan) return 'Batas pesan (H-' + p.batasPesan + ') harus lebih kecil dari batas peringatan (H-' + p.batasPeringatan + ').';
  if (p.leadTime >= p.batasPesan) return 'Lead time harus lebih kecil dari batas pesan, kalau tidak status WASPADA tidak pernah muncul.';
  return '';
}

function tampilkanPengiriman() {
  document.getElementById('isi-tabel').innerHTML = daftarPengiriman.length === 0
    ? '<tr><td colspan="5" class="redup">Belum ada pengiriman.</td></tr>'
    : daftarPengiriman.map(function (t, i) {
        return '<tr><td><strong>' + esc(t.tongkang) + '</strong></td>' +
          '<td>' + formatAngka(t.tonase) + ' ton</td><td>' + esc(t.tiba) + '</td>' +
          '<td>' + badgeStatus(t.status) + '</td>' +
          '<td><button class="tombol-kecil" onclick="hapusPengiriman(' + i + ')">Hapus</button></td></tr>';
      }).join('');
}

async function hapusPengiriman(i) {
  daftarPengiriman.splice(i, 1);
  await simpanPengiriman(daftarPengiriman);
  tampilkanPengiriman();
}

async function mulaiInput() {
  renderTopbar('input');
  mulaiMesin();
  const p = await ambilParameter();
  const kec = await ambilKecepatan();
  // Kolom stok menampilkan stok saat ini (sudah berkurang mengikuti waktu)
  const k = hitungKeadaan(p, kec, Date.now());
  isiForm(Object.assign({}, p, { stokAwal: Math.round(k.stok) }));
  document.getElementById('kecepatan').value = String(kec);

  daftarPengiriman = await ambilPengiriman();
  tampilkanPengiriman();

  document.getElementById('form-parameter').addEventListener('submit', async function (e) {
    e.preventDefault();
    const baru = bacaForm();
    const galat = validasi(baru);
    document.getElementById('galat').textContent = galat;
    if (galat) return;
    baru.waktuCatat = Date.now();            // stok yang diisi berlaku mulai detik ini
    await simpanParameter(baru);
    await muatUlangMesin();
    await catatHistori('Input data: stok ' + formatAngka(baru.stokAwal) + ' ton, konsumsi ' + formatAngka(baru.konsumsiHarian) + ' ton/hari');
    tampilkanToast('Data tersimpan dan dicatat di histori.');
  });

  document.getElementById('tombol-reset').addEventListener('click', async function () {
    await resetParameter();
    await simpanKecepatan(1);
    await muatUlangMesin();
    const awal = await ambilParameter();
    isiForm(awal);
    document.getElementById('kecepatan').value = '1';
    document.getElementById('galat').textContent = '';
    tampilkanToast('Data dikembalikan ke nilai awal.');
  });

  document.getElementById('kecepatan').addEventListener('change', async function (e) {
    await ubahKecepatan(Number(e.target.value));
    tampilkanToast('Kecepatan waktu diubah. Stok berjalan dari nilai saat ini.');
  });

  document.getElementById('form-tongkang').addEventListener('submit', async function (e) {
    e.preventDefault();
    const nama = document.getElementById('t-nama').value.trim();
    const tonase = Number(document.getElementById('t-tonase').value);
    const tiba = document.getElementById('t-tiba').value.trim();
    if (!nama || !tiba || !(tonase > 0)) { tampilkanToast('Lengkapi nama, tonase, dan tanggal tiba.'); return; }
    daftarPengiriman.push({ tongkang: nama, tonase: tonase, tiba: tiba, status: document.getElementById('t-status').value });
    await simpanPengiriman(daftarPengiriman);
    tampilkanPengiriman();
    e.target.reset();
    tampilkanToast('Tongkang ditambahkan.');
  });
}

mulaiInput();
