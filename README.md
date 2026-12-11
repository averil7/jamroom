# Jamroom

Next.js + Upstash Redis. Deploy ke Vercel:

1. Push folder ini ke GitHub, lalu Import di Vercel.
2. Di Vercel: Storage / Marketplace → tambah **Upstash Redis** dan hubungkan ke project (env otomatis terisi).
3. Tambah env `YOUTUBE_API_KEY` (Google Cloud Console → aktifkan YouTube Data API v3 → buat API key).
4. Redeploy.

Lokal: `npm i`, salin `.env.example` ke `.env.local`, isi, lalu `npm run dev`.
