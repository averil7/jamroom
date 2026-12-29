<div align="center">

<img src="app/icon.png" width="96" alt="Logo Jamroom">

# Jamroom

[English](README.md) · **Bahasa Indonesia**

**Satu room, satu playlist. Semua orang mendengar lagu yang sama di detik yang sama.**

Putar musik bareng di browser dengan cara pakai seperti bot musik Discord.<br>
Gratis dan tanpa API key.

[![Coba langsung](https://img.shields.io/badge/Coba_langsung-1ED760?style=for-the-badge&logo=vercel&logoColor=black)](https://jamroom-mit.vercel.app)
[![Pasang di Vercel](https://img.shields.io/badge/Pasang_di_Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faveril7%2Fjamroom)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Node.js 20.9+](https://img.shields.io/badge/Node.js-20.9+-339933?logo=nodedotjs&logoColor=white)
![Tanpa API key](https://img.shields.io/badge/API_key-tidak_perlu-1ED760)

<br>

<img src="docs/room.png" alt="Tampilan room Jamroom: radio di kiri, equalizer dan antrean di tengah, chat di kanan">

<sub>Judul lagu, artis, dan sampul pada semua gambar di halaman ini hanya contoh. Tampilannya memakai bahasa Inggris, bahasa bawaan aplikasi.</sub>

</div>

## Fitur

<table>
<tr>
<td width="50%" valign="top">

### Equalizer yang mengikuti lagu

<img src="docs/equalizer.gif" alt="Equalizer bergerak mengikuti lagu">

Batangnya membaca frekuensi lagu yang sedang diputar, dari bass sampai treble. Untuk YouTube, animasinya buatan karena data audionya tertutup.

</td>
<td width="50%" valign="top">

### Radio lofi 24/7

<img src="docs/radio.png" alt="Radio Chillhop sedang menyala">

Bosan dengan playlist? Pilih satu dari 9 stasiun. Antrean tetap tersimpan dan lanjut dari detik terakhir.

</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">

### Perintah ala bot musik

<img src="docs/commands.png" width="300" alt="Daftar pilihan perintah muncul saat mengetik garis miring">

Ketik `/` di chat, pilihannya langsung muncul.

</td>
<td width="50%" valign="top" align="center">

### Nyaman di HP

<img src="docs/mobile.png" width="260" alt="Tampilan Jamroom di layar HP">

Musik, radio, dan chat dalam satu layar.

</td>
</tr>
</table>

- **Sinkron untuk semua.** Jeda, geser, atau ganti lagu berlaku untuk seluruh room.
- **Ganti lagu nyaris tanpa jeda.** Lagu berikutnya sudah dimuat sebelum gilirannya tiba.
- **Tempel link langsung.** Bisa lagu atau playlist YouTube, lagu Spotify, dan Audius.
- **Mode DJ.** Kunci room supaya hanya DJ yang mengatur musik. Yang lain bisa voting untuk melewati lagu.
- **Lofi otomatis.** Radio menyala sendiri saat antrean habis.
- **Dua bahasa.** Ganti Inggris atau Indonesia lewat tombol **EN / ID**. Pesan bot tampil dalam bahasa pilihan tiap orang.

## Mulai cepat

Butuh [Node.js](https://nodejs.org) 20.9 atau lebih baru.

```bash
git clone https://github.com/averil7/jamroom.git
cd jamroom
npm install
npm run build
npm start
```

Buka <http://localhost:3000>, buat room, lalu ketik `/lofi`.

Room tersimpan di folder `.data`, jadi tetap ada setelah server dimatikan. Room yang tidak dipakai 7 hari dihapus.

<details>
<summary><b>Mengajak teman dari komputer sendiri</b></summary>

<br>

Pasang [cloudflared](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), lalu jalankan di terminal kedua:

```bash
cloudflared tunnel --url http://localhost:3000
```

Bagikan alamat `https://….trycloudflare.com` yang muncul. Tidak perlu akun. Alamatnya berganti setiap dijalankan, dan komputermu harus tetap menyala.

</details>

<details>
<summary><b>Memasang di Vercel</b></summary>

<br>

Vercel tidak menyimpan data di memori, jadi butuh Redis. Ada paket gratisnya, tetapi perlu akun.

1. Klik tombol **Pasang di Vercel** di atas, atau push repo ini ke GitHub lalu Import di Vercel.
2. Di Vercel, buka **Storage**, tambah **Upstash Redis**, dan hubungkan ke project.
3. Redeploy.

Room dicek tiap 2 detik saat ada orang lain, dan tiap 6 detik saat kamu sendirian, supaya hemat kuota.

</details>

## Perintah

Ketik di kotak chat, diawali `/` atau `!`.

| Perintah | Fungsi |
| --- | --- |
| `/play <judul atau link>` | Tambah lagu. Tulis artis dulu, baru judul |
| `/skip` | Lewati lagu, atau voting jika room dikunci |
| `/pause` `/resume` `/stop` | Jeda, lanjut, hentikan |
| `/lofi [stasiun]` | Nyalakan radio 24/7 |
| `/playlist` | Matikan radio, kembali ke lagu terakhir |

<details>
<summary><b>Semua perintah</b></summary>

<br>

| Perintah | Fungsi |
| --- | --- |
| `/yt <judul atau link>` | Tambah lagu dari YouTube. Centang **Izinkan YouTube** dulu |
| `/queue` `/np` | Lihat antrean, lagu sekarang |
| `/loop off` `/loop track` `/loop queue` | Mode ulang |
| `/seek 1:30` | Lompat ke waktu tertentu |
| `/jump 3` `/remove 3` `/move 5 2` | Putar, hapus, atau pindahkan lagu |
| `/shuffle` `/clear` | Acak, kosongkan antrean |
| `/volume 50` `/join` `/leave` `/help` | Hanya berlaku untuk perangkatmu |

Stasiun radio: `lofi`, `chillhop`, `hunter`, `hotmix`, `classic`, `jazzhop`, `cafe`, `sleep`, `vapor`. Nama lama seperti `klasik` dan `tidur` tetap bisa dipakai.

</details>

## Sumber musik

| Sumber | Video | Login |
| --- | :---: | --- |
| Radio 24/7 | Tidak | Tidak perlu |
| [Audius](https://audius.co) (pencarian bawaan) | Tidak | Tidak perlu |
| YouTube (opsional, bawaan mati) | Tampil kecil | YouTube bisa meminta login |

Lagu YouTube di antrean otomatis diganti ke versi audionya. Kalau tidak ada yang cocok, lagunya dilewati, kecuali **Izinkan YouTube** dicentang.

<details>
<summary><b>Tanya jawab</b></summary>

<br>

**Kenapa lagu yang saya cari tidak ada?**<br>
Katalog Audius tidak selengkap YouTube. Banyak lagu label besar tidak ada, atau hanya ada versi remix dan cover.

**Kenapa video YouTube tidak disembunyikan saja?**<br>
YouTube mewajibkan pemutarnya terlihat, minimal 200 x 200 piksel.

**Sudah login YouTube, kenapa masih diminta login?**<br>
Firefox memisahkan cookie tiap situs. Klik ikon perisai di kiri alamat, lalu matikan Enhanced Tracking Protection untuk situs Jamroom. Di browser lain, izinkan cookie pihak ketiga.

**Kenapa pencarian YouTube tiba-tiba gagal?**<br>
Pencariannya memakai endpoint internal situs YouTube, bukan API resmi, jadi bisa berubah. Kodenya ada di `lib/youtube.js`.

</details>

## Pengaturan

Semuanya opsional. Contohnya ada di [`.env.example`](.env.example).

| Variabel | Kegunaan |
| --- | --- |
| `DJ_PIN` | PIN DJ untuk semua room. Bawaannya `123456`, jadi sebaiknya diganti |
| `ADMIN_PASSWORD` | Kata sandi DJ cadangan |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Penyimpanan Redis, wajib di Vercel |
| `DATA_DIR` | Folder penyimpanan room. Bawaannya `.data` |

Pembuat room otomatis menjadi DJ. Orang lain bisa masuk lewat tombol **Jadi DJ** dengan PIN tersebut.

## Pengembangan

```bash
npm run dev   # server pengembangan
npm test      # tes aturan room, perintah, dan pencocokan lagu
```

| Lokasi | Isi |
| --- | --- |
| `lib/room.js` | Aturan room, dipakai server dan browser |
| `lib/i18n.js` | Semua teks dalam dua bahasa |
| `lib/stations.js` | Daftar stasiun radio |
| `lib/match.js` | Pencocokan lagu YouTube ke versi audio |
| `components/usePlayer.js` | Pemutar audio dan YouTube |
| `components/Equalizer.js` | Animasi equalizer |

**Menambah bahasa:** buka `lib/i18n.js`, tambah satu entri di `LANGS` dan satu daftar teks di `MSG`. Tombolnya muncul sendiri.

<div align="center">
<br>

Dibuat oleh [Rayhan (@rayhnr_)](https://www.instagram.com/rayhnr_)

</div>
