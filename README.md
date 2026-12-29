# Jamroom

Putar musik bareng di browser, dengan cara pakai seperti bot musik Discord: satu antrean, semua orang mendengar bagian lagu yang sama, dan diatur lewat perintah `/play`, `/skip`, `/lofi`.

Gratis, tanpa API key, dan tanpa akun.

## Menjalankan di komputer sendiri

Butuh [Node.js](https://nodejs.org) 20.9 atau lebih baru.

```bash
npm install
npm run build
npm start
```

Buka http://localhost:3000. Room tersimpan di folder `.data`, jadi tetap ada setelah server dimatikan. Room yang tidak dipakai 7 hari dihapus.

### Mengajak teman

Pasang [cloudflared](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), lalu di terminal kedua:

```bash
cloudflared tunnel --url http://localhost:3000
```

Bagikan alamat `https://….trycloudflare.com` yang muncul. Tidak perlu akun. Alamatnya berganti setiap dijalankan, dan komputermu harus tetap menyala.

## Memasang di Vercel

Vercel tidak menyimpan data di memori, jadi butuh Redis. Paket gratisnya cukup, tetapi perlu akun.

1. Push folder ini ke GitHub, lalu Import di Vercel.
2. Di Vercel, buka Storage, tambah **Upstash Redis**, dan hubungkan ke project.
3. Redeploy.

`YOUTUBE_API_KEY` dari versi lama tidak dipakai lagi dan boleh dihapus.

Mode ini mengecek room tiap 5 detik supaya hemat kuota, jadi perubahan terasa sedikit lebih lambat.

## Perintah

Ketik di kotak chat, diawali `/` atau `!`.

| Perintah | Fungsi |
| --- | --- |
| `/play <judul atau link>` | Tambah lagu sebagai audio, dari Audius |
| `/yt <judul atau link>` | Tambah lagu dari YouTube. Link playlist menambahkan semua lagunya (hingga sekitar 100) |
| `/skip` | Lewati lagu. Jika room dikunci, menjadi voting |
| `/pause`, `/resume`, `/stop` | Jeda, lanjut, hentikan |
| `/lofi [stasiun]` | Radio 24/7: `lofi`, `chillhop`, `hunter`, `hotmix`, `klasik`, `jazzhop`, `jazz`, `tidur`, `vapor` |
| `/playlist` | Matikan radio, kembali ke posisi lagu terakhir |
| `/queue`, `/np` | Lihat antrean, lagu sekarang |
| `/loop off`, `/loop track`, `/loop queue` | Mode ulang |
| `/seek 1:30`, `/jump 3`, `/remove 3`, `/move 5 2` | Atur posisi dan urutan |
| `/shuffle`, `/clear` | Acak, kosongkan |
| `/volume 50`, `/join`, `/leave`, `/help` | Hanya berlaku untuk perangkatmu |

## DJ

Pembuat room otomatis menjadi DJ. DJ bisa mengunci room dan membagikan PIN DJ. PIN-nya sama untuk semua room: `123456`. Siapa pun yang tahu PIN ini bisa menjadi DJ. Untuk menggantinya, isi environment variable `DJ_PIN`.

## Sumber musik

| Sumber | Tampilan | Login |
| --- | --- | --- |
| Radio 24/7 (stasiun radio internet) | Audio saja | Tidak perlu |
| Audius (pencarian bawaan) | Audio saja, lagu penuh | Tidak perlu |
| YouTube (opsional, bawaan mati) | Video wajib tampil | YouTube bisa meminta login |

- Link dan playlist YouTube tetap bisa ditempel. Aplikasi mencari versi audionya di Audius; yang tidak ada ditandai dan dilewati.
- Katalog Audius tidak selengkap YouTube. Banyak lagu label besar tidak ada, atau hanya ada versi cover dan remix.
- Di Firefox, YouTube bisa tetap meminta login walau sudah login, karena Firefox memisahkan cookie tiap situs. Matikan Enhanced Tracking Protection untuk situs Jamroom lewat ikon perisai.
- YouTube tidak mengizinkan pemutarnya disembunyikan, dan bisa meminta login kapan saja. Keduanya di luar kendali aplikasi ini.
- Pencarian YouTube memakai endpoint internal situsnya, bukan API resmi, jadi bisa berubah. Kodenya di `lib/youtube.js`.
- Daftar stasiun ada di `lib/stations.js`. Stasiun yang terputus disambung ulang otomatis, lalu pindah ke stasiun berikutnya.

## Tes

```bash
npm test
```
