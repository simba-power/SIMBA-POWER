function esc(teks) {
  return String(teks).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

const IKON_LONCENG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';

function renderTopbar(halamanAktif) {
  const menu = [
    { id: 'dashboard', teks: 'Dashboard',               href: 'dashboard.html' },
    { id: 'input',     teks: 'Input Data',              href: 'input-data.html' },
    { id: 'hasil',     teks: 'Hasil Monitoring',        href: 'hasil.html' },
    { id: 'simulasi',  teks: 'Simulasi Ketahanan Stok', href: 'simulasi.html' },
    { id: 'laporan',   teks: 'Laporan',                 href: 'laporan.html' }
  ];

  const inisial = pengguna.nama.split(' ')
    .map(function (k) { return k[0]; }).join('').slice(0, 2).toUpperCase();

  const linkMenu = menu.map(function (m) {
    const kelas = m.id === halamanAktif ? 'aktif' : '';
    return '<a href="' + m.href + '" class="' + kelas + '">' + m.teks + '</a>';
  }).join('');

  document.getElementById('topbar').innerHTML =
    '<a class="logo" href="dashboard.html">' +
      '<img src="img/logo.png" alt="Logo SIMBA POWER">' +
      '<span class="logo-teks"><strong>SIMBA</strong><small>POWER</small></span>' +
    '</a>' +
    '<nav class="menu">' + linkMenu + '</nav>' +
    '<div class="kanan">' +
      '<span class="jam" id="jam"></span>' +
      '<button class="lonceng" id="lonceng" onclick="bukaPanel()" aria-label="Notifikasi">' + IKON_LONCENG +
        '<span class="lonceng-badge tersembunyi" id="lonceng-badge">0</span></button>' +
      '<button class="tombol-pil" onclick="keluar()">Keluar</button>' +
      '<span class="avatar">' + inisial + '</span>' +
    '</div>';

  if (!document.getElementById('panel-notif')) {
    const panel = document.createElement('div');
    panel.id = 'panel-notif';
    panel.className = 'panel-notif tersembunyi';
    document.body.appendChild(panel);
  }
  perbaruiLonceng();
}

// ---------- Panel notifikasi ----------
async function perbaruiLonceng() {
  const daftar = await ambilNotifikasi();
  const belum = daftar.filter(function (n) { return !n.dibaca; }).length;
  const badge = document.getElementById('lonceng-badge');
  if (badge) {
    badge.textContent = belum > 99 ? '99+' : belum;
    badge.className = belum > 0 ? 'lonceng-badge' : 'lonceng-badge tersembunyi';
  }
  const panel = document.getElementById('panel-notif');
  if (!panel) return;

  const izin = ('Notification' in window) ? Notification.permission : 'tidak-ada';
  const tombolIzin = izin === 'default'
    ? '<button class="tombol-kecil tombol-netral" onclick="aktifkanNotifBrowser()">Aktifkan notifikasi browser</button>'
    : '<span class="redup">Notifikasi browser: ' + (izin === 'granted' ? 'aktif' : 'tidak tersedia / diblokir') + '</span>';

  const isi = daftar.length === 0
    ? '<p class="redup panel-kosong">Belum ada notifikasi. Peringatan muncul di sini saat status stok atau emisi berubah.</p>'
    : daftar.slice().reverse().slice(0, 30).map(function (n) {
        return '<div class="notif ' + (n.dibaca ? '' : 'notif-baru') + '">' +
          '<div class="notif-atas"><span class="badge badge-' + n.tingkat + '">' + esc(n.jenis) + ' ' + n.tingkat + '</span>' +
          '<small>' + new Date(n.waktu).toLocaleString('id-ID') + '</small></div>' +
          '<p>' + esc(n.pesan) + '</p></div>';
      }).join('');

  panel.innerHTML =
    '<div class="panel-kepala"><strong>Notifikasi</strong>' +
      '<button class="tombol-kecil tombol-netral" onclick="tandaiDibacaSemua()">Tandai dibaca</button></div>' +
    '<div class="panel-isi">' + isi + '</div>' +
    '<div class="panel-kaki">' + tombolIzin + '</div>';
}

function bukaPanel() {
  const panel = document.getElementById('panel-notif');
  panel.classList.toggle('tersembunyi');
  if (!panel.classList.contains('tersembunyi')) perbaruiLonceng();
}

async function tandaiDibacaSemua() {
  await tandaiSemuaDibaca();
  perbaruiLonceng();
}

async function aktifkanNotifBrowser() {
  if (!('Notification' in window)) { tampilkanToast('Browser ini tidak mendukung notifikasi.'); return; }
  await Notification.requestPermission();
  perbaruiLonceng();
}

document.addEventListener('click', function (e) {
  const panel = document.getElementById('panel-notif');
  if (!panel || panel.classList.contains('tersembunyi')) return;
  if (panel.contains(e.target) || (e.target.closest && e.target.closest('#lonceng'))) return;
  panel.classList.add('tersembunyi');
});

// ---------- Teks peringatan ----------
function badgeStatus(status) {
  return '<span class="badge badge-' + status + '">' + status + '</span>';
}

function pesanStatusStok(status, hop, p) {
  const hopTeks = formatAngka(hop, 1);
  return {
    MENIPIS: 'Stok mulai menipis. HOP tinggal ' + hopTeks + ' hari. Mulai siapkan rencana pemesanan.',
    WASPADA: 'Waktunya cek dan pesan batu bara. HOP ' + hopTeks + ' hari, lead time pasokan ' + p.leadTime + ' hari.',
    KRITIS:  'KRITIS! HOP ' + hopTeks + ' hari sudah mencapai lead time pasokan. Segera ambil tindakan.'
  }[status] || '';
}

function pesanNotifStok(status, hop, p) {
  return pesanStatusStok(status, hop, p) || ('Stok kembali AMAN. HOP ' + formatAngka(hop, 1) + ' hari.');
}

function pesanEmisi(k, p) {
  const rincian = formatAngka(k.emisi) + ' ton CO₂/hari (' + formatAngka(k.persenEmisi, 0) + '% dari batas ' + formatAngka(p.batasEmisi) + ').';
  if (k.statusEmisi === 'WASPADA') return 'Emisi mendekati batas: ' + rincian;
  if (k.statusEmisi === 'BAHAYA') return 'BAHAYA! Emisi melewati batas: ' + rincian + ' Kurangi beban pembangkit atau periksa pengendali emisi.';
  return '';
}

function pesanNotifEmisi(k, p) {
  return pesanEmisi(k, p) || ('Emisi kembali AMAN: ' + formatAngka(k.emisi) + ' ton CO₂/hari.');
}

function pasangBanner(id, status, pesan) {
  const el = document.getElementById(id);
  if (!el) return;
  if (pesan) { el.textContent = pesan; el.className = 'banner banner-' + status; }
  else { el.className = 'banner tersembunyi'; }
}

function tampilkanBanner(k, p) {
  pasangBanner('banner', k.status, pesanStatusStok(k.status, k.hop, p));
  pasangBanner('banner-emisi', k.statusEmisi, pesanEmisi(k, p));
}

function tampilkanToast(teks) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = teks;
  t.classList.add('tampil');
  clearTimeout(t._timer);
  t._timer = setTimeout(function () { t.classList.remove('tampil'); }, 3500);
}
