# From Zero to Hero

> *"Setiap cahaya besar lahir dari gelap yang paling pekat. Mereka yang hari ini mengubah dunia, pernah berdiri di titik paling rapuh tanpa kepastian, tanpa jalan pintas. Ini bukan sekadar kisah sukses. Ini tentang bertahan saat tak ada alasan untuk tetap melangkah."*

Eksperimen visual interaktif berbasis **WebGL2 Transform Feedback** yang menampilkan 100.000 partikel dinamis—dimulai dari kutipan pembuka, lalu bermorfosis menjadi potret 15 tokoh dunia beserta kisah perjuangan mereka dari titik nol, dan ditutup oleh **Wijaya Kusuma**.

live web: https://wijayakusumaa.github.io/ZeroToHero-Particel/

## Fitur Utama

- **Simulasi Partikel GPU (WebGL2 Transform Feedback)** — Posisi, kecepatan, *ABC flow*, dorongan kursor (*hover*), dan efek ledakan (*burst*) saat klik dihitung langsung di GPU.
- **Partikel Wajah ↔ Partikel Teks Kisah** — Tekan tombol **Kisah Tokoh** untuk mengubah potret tokoh menjadi huruf-huruf partikel yang menceritakan kisah di balik kesuksesannya.
- **Musik Latar** — Tombol **Play / Pause Musik** terintegrasi.
- **Responsif Desktop & Mobile** — Mendukung *scroll*, *touch swipe*, tombol panah keyboard, dan penyesuaian jumlah partikel otomatis di perangkat mobile.
- **Verifikasi Integritas & GitHub Actions** — Dilengkapi `CHECKSUMS.sha256` dan workflow otomatis ke GitHub Pages.

## Daftar Tokoh

1. **Jensen Huang** — CEO NVIDIA
2. **Linus Torvalds** — Pencipta Kernel Linux
3. **Tim Berners-Lee** — Penemu World Wide Web
4. **Jack Ma** — Pendiri Alibaba
5. **Larry Ellison** — Pendiri Oracle
6. **Jan Koum** — Pendiri WhatsApp
7. **Zhou Qunfei** — Pendiri Lens Technology
8. **Amancio Ortega** — Pendiri Zara
9. **Li Ka-shing** — Konglomerat CK Hutchison
10. **Oprah Winfrey** — Ratu Media AS
11. **Do Won Chang** — Pendiri Forever 21
12. **Cristiano Ronaldo** — Pesepak Bola
13. **Ingvar Kamprad** — Pendiri IKEA
14. **Djoko Susanto** — Pendiri Alfamart
15. **Colonel Harland Sanders** — Pendiri KFC
16. **Wijaya Kusuma** — Calon Visioner Teknologi di Masa Depan

## Menjalankan Secara Lokal

```bash
python -m http.server 8765
```

Buka `http://localhost:8765` di browser.

## Build Terproteksi (Opsional)

Untuk menghasilkan versi *obfuscated* ke folder `dist/`:

```powershell
.\build-protected.ps1
```

## Lisensi

Copyright © 2026 **Wijaya Kusuma**. All Rights Reserved. Lihat [LICENSE](LICENSE).
