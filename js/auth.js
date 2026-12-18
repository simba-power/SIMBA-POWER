const pengguna = JSON.parse(sessionStorage.getItem('pengguna') || 'null');

if (!pengguna) {
  window.location.href = 'index.html';
}

function keluar() {
  sessionStorage.removeItem('pengguna');
  window.location.href = 'index.html';
}