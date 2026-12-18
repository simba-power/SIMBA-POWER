const form = document.getElementById('form-login');
const pesan = document.getElementById('pesan-error');

form.addEventListener('submit', function (e) {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (username === '' || password === '') {
    pesan.textContent = 'Username dan password wajib diisi.';
    return;
  }

  const akun = DAFTAR_AKUN.find(function (a) {
    return a.username === username && a.password === password;
  });

  if (!akun) {
    pesan.textContent = 'Username atau password salah.';
    return;
  }

  sessionStorage.setItem('pengguna', JSON.stringify({
    username: akun.username,
    nama: akun.nama,
    peran: akun.peran
  }));
  window.location.href = 'dashboard.html';
});