# Scrapbook Ulang Tahun

Website kejutan ulang tahun romantis yang dibuat dengan Vite dan Supabase. Tampilan dirancang agar nyaman dibuka di laptop dan tetap responsif di ponsel.

Website disajikan dalam enam slide. Gunakan tombol panah di bawah atau tombol panah kiri/kanan pada keyboard untuk berpindah slide. Judul di bagian atas hanya menunjukkan slide yang sedang dibuka.

## Menjalankan secara lokal

```sh
npm install
npm run dev
```

Untuk menambahkan lagu ulang tahun, taruh file MP3 pilihanmu di folder `public/music/` dengan nama `ulang-tahun.mp3`. Lagu mulai diputar setelah pengunjung menekan tombol **Buka kejutan**, karena browser memblokir pemutaran otomatis tanpa interaksi.

## Menghubungkan wishlist ke Supabase

1. Buat proyek Supabase.
2. Buka SQL Editor di Supabase, lalu jalankan [`supabase/schema.sql`](./supabase/schema.sql).
3. Salin `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan URL proyek dan publishable/anon key milikmu.
4. Jalankan ulang server lokal. Wishlist bisa dikirim langsung tanpa masuk atau mengisi email.

Aturan Row Level Security hanya mengizinkan pengunjung mengirim wishlist; mereka tidak bisa membaca atau mengubah daftar melalui website. Kamu bisa melihat kiriman di **Supabase → Table Editor → wishlists**. Karena formulir publik tidak memakai login, siapa pun yang memiliki URL situs dapat mencoba mengirim data. **Jangan pernah memasukkan Supabase `service_role` key ke aplikasi ini atau ke variabel `VITE_`.**

## Deploy ke Vercel

Impor repositori ini ke Vercel. Vercel akan mendeteksi Vite secara otomatis. Gunakan `npm run build` sebagai perintah build dan `dist` sebagai direktori output. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` ke variabel lingkungan proyek Vercel, lalu deploy ulang.

## Personalisasi kejutan

- Ganti teks contoh di `index.html` dengan nama kalian, kenangan nyata, dan lelucon yang hanya kalian pahami.
- Ubah isi surat di variabel `letterMessage` pada `src/main.js` agar terdengar seperti suratmu sendiri. Kata-kata muncul satu per satu dengan jeda lembut.
- Tambahkan lagu pilihanmu sebagai `public/music/ulang-tahun.mp3`.
- Scrapbook menyediakan delapan bingkai: empat untuk foto dia sendiri dan empat untuk foto kalian berdua. Pilih bingkai untuk melihat tantangan gayanya. Foto bisa diambil dengan kamera atau dipilih dari perangkat.
- Fitur foto hanya meminta izin kamera setelah pengunjung menekan **Nyalakan kamera**. Foto akan dikecilkan ukurannya dan disimpan di IndexedDB pada browser tersebut saja; foto tidak dikirim ke Supabase atau diunggah ke server.
- Entri wishlist dikirim langsung ke Supabase tanpa login; daftar hanya bisa dibaca dari dashboard proyek Supabase.
