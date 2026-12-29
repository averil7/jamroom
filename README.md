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
| `/play <judul atau link>` | Tambah lagu. Link playlist YouTube menambahkan semua lagunya (hingga sekitar 100) |
| `/skip` | Lewati lagu. Jika room dikunci, menjadi voting |
| `/pause`, `/resume`, `/stop` | Jeda, lanjut, hentikan |
| `/lofi [stasiun atau link]` | Radio 24/7: `lofi`, `sleep`, `jazz`, `hujan`, `asia`, `house`, `piano`, `ambient` |
| `/playlist` | Matikan radio, kembali ke posisi lagu terakhir |
| `/queue`, `/np` | Lihat antrean, lagu sekarang |
| `/loop off`, `/loop track`, `/loop queue` | Mode ulang |
| `/seek 1:30`, `/jump 3`, `/remove 3`, `/move 5 2` | Atur posisi dan urutan |
| `/shuffle`, `/clear` | Acak, kosongkan |
| `/volume 50`, `/join`, `/leave`, `/help` | Hanya berlaku untuk perangkatmu |

## DJ

Pembuat room otomatis menjadi DJ. DJ bisa mengunci room dan membagikan PIN DJ. Setiap room punya PIN acak sendiri.

## Yang perlu diketahui

- Lagu diputar lewat pemutar resmi YouTube, jadi iklan bisa muncul dan videonya terlihat.
- Beberapa video musik dilarang diputar di luar YouTube. Video seperti itu dilewati otomatis.
- Jika semua lagu dan radio gagal, YouTube mungkin menganggap browser itu bot. Login ke youtube.com di browser yang sama, lalu muat ulang Jamroom.
- Pencarian memakai endpoint internal situs YouTube, bukan API resmi. YouTube bisa mengubah atau membatasinya. Semua kodenya ada di `lib/youtube.js`. Menempel link video tetap jalan karena memakai oEmbed resmi.
- ID siaran lofi dicari otomatis saat dinyalakan. Daftar stasiun ada di `lib/stations.js`.

## Tes

```bash
npm test
```
