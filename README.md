# SEMAK

**Sistem Elektronik Maklumat Audit Kesihatan**
Bahagian Perkhidmatan Kejuruteraan, Jabatan Kesihatan Negeri Pulau Pinang

SEMAK menggantikan borang audit manual. Pemeriksa merekod penemuan terus di lapangan (dengan gambar daripada kamera telefon), dan sistem menjana laporan audit teknikal serta surat rasmi bertandatangan dan bercop secara automatik.

## Ciri utama
- **Jenis audit**: PSH (Perkhidmatan Sokongan Hospital) dan PSK (Perkhidmatan Sokongan Klinik). Admin boleh menambah jenis audit lain (perkhidmatan, kategori, syarikat, isi surat) tanpa mengubah kod.
- **Penemuan dengan gambar**: gambar dimampatkan dalam pelayar, disimpan di Google Drive, dan dimasukkan terus ke dalam jadual laporan (bukan lampiran berasingan).
- **Pustaka penemuan**: cadangan teks semasa menaip; implikasi, cadangan pembaikan dan deduction diisi automatik. Pustaka belajar daripada setiap penemuan baharu.
- **Laporan automatik** (Google Doc / Word / PDF): ringkasan, analisa mengikut tema dan lokasi, keutamaan tinggi, kesimpulan dan syor, jadual penemuan terperinci bergambar, pasukan audit.
- **Surat rasmi automatik**: bilangan penemuan dalam perkataan Bahasa Melayu, tarikh Hijrah, s.k., tandatangan dan cop digital.
- **Peranan**: Admin, Auditor, Pemantau (lihat sahaja). Log masuk dengan akaun Google MOH atau kata laluan.

## Struktur
| Laluan | Kegunaan |
|---|---|
| `apps-script/` | Kod Google Apps Script (pelayan + antara muka) |
| `index.html`, `manifest.json`, `sw.js`, ikon | Pelancar PWA di GitHub Pages |
| `.github/workflows/static.yml` | Terbit pelancar ke GitHub Pages |

## Pemasangan
1. Buka https://script.google.com dengan akaun MOH, **Projek baharu**, namakan `SEMAK`.
2. Salin fail dalam `apps-script/`: `Code.gs`, `Laporan.gs`, `Pustaka.gs`, `Index.html`. Untuk `appsscript.json`: *Tetapan projek* > tanda *Tunjukkan fail manifes "appsscript.json"*, kemudian tampal.
3. Pilih fungsi `setup` > **Jalankan** > benarkan akses. Log memaparkan pautan Sheet, folder Drive dan kata laluan sementara Admin (akaun yang menjalankan setup menjadi Admin).
4. **Deploy** > *Deployment baharu* > jenis **Aplikasi web**: *Laksanakan sebagai*: Saya; *Siapa yang boleh akses*: Sesiapa sahaja dalam moh.gov.my. Salin URL `/exec`.
5. Dalam `index.html` repo ini, ganti `GANTI_DENGAN_URL_EXEC` dengan URL tersebut dan commit.
6. GitHub: *Settings* > *Pages* > Source: **GitHub Actions**. Pelancar akan tersedia di `https://<pengguna>.github.io/semak-jknpp/`.
7. Dalam SEMAK, menu **Cop & tandatangan**: muat naik tandatangan, cop dan logo, isi nama penandatangan. Menu **Pengguna**: daftar pegawai.

Setiap kali kod Apps Script dikemas kini: *Deploy* > *Urus deployment* > ubah > *Versi baharu*, supaya URL kekal sama.
