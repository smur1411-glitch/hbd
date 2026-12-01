# Scrapbook Ulang Tahun

Website kejutan ulang tahun romantis yang dibuat dengan Vite dan Supabase. Tampilan dirancang agar nyaman dibuka di laptop dan tetap responsif di ponsel.

Website disajikan dalam enam slide. Gunakan tombol panah di bawah atau tombol panah kiri/kanan pada keyboard untuk berpindah slide. Judul di bagian atas hanya menunjukkan slide yang sedang dibuka.

## Menjalankan secara lokal

```sh
npm install
npm run dev
```

Untuk menambahkan lagu ulang tahun, taruh file MP3 pilihanmu di folder `public/music/` dengan nama `ulang-tahun.mp3`. Lagu mulai diputar setelah pengunjung menekan tombol **Buka kejutan**, karena browser memblokir pemutaran otomatis tanpa interaksi.

## Menghubungkan Supabase

1. Buat proyek Supabase.
2. Buka SQL Editor di Supabase, lalu jalankan [`supabase/schema.sql`](./supabase/schema.sql).
3. Salin `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan URL proyek dan publishable/anon key milikmu.
4. Jalankan ulang server lokal. Wishlist dan foto scrapbook akan tersambung.

Aturan Row Level Security hanya mengizinkan pengunjung mengirim wishlist; mereka tidak bisa membaca atau mengubah daftar melalui website. Kamu bisa melihat kiriman di **Supabase → Table Editor → wishlists**. Karena formulir publik tidak memakai login, siapa pun yang memiliki URL situs dapat mencoba mengirim data.

## Foto Supabase

Foto disimpan di bucket publik `birthday-photos` sebagai JPEG dengan batas 5 MB per file. Metadata foto dan gaya bingkai ada di tabel `scrapbook_assets`. Foto yang sudah tersimpan lokal di IndexedDB akan diunggah otomatis saat Scrapbook dibuka setelah SQL di atas dan konfigurasi Supabase aktif. Foto photobooth, draft empat jepretan, dan strip final juga disinkronkan.

**Bucket ini publik:** siapa pun yang memiliki URL foto dapat melihatnya, dan pengunjung situs dapat mengunggah foto atau menambahkan versi baru pada slot bingkai. Situs tidak memberi izin penghapusan cloud kepada pengunjung anonim; hapus file dari **Supabase → Storage → birthday-photos** bila diperlukan. File lama yang diganti tetap berada di bucket sampai dihapus dari dashboard. Jika SQL atau koneksi Supabase belum siap, foto baru tetap disimpan di browser dan statusnya terlihat di Scrapbook.

Jika tabel tidak muncul di API setelah menjalankan SQL, pastikan `public` tercantum di **Project Settings → API → Exposed schemas** dan `anon` memiliki grant yang diberikan pada script. Refresh halaman Scrapbook setelah perubahan.

**Jangan pernah memasukkan Supabase `service_role` key ke aplikasi ini atau ke variabel `VITE_`.** Jangan unggah foto yang ingin dijaga privat.

## Deploy ke Vercel

Impor repositori ini ke Vercel. Vercel akan mendeteksi Vite secara otomatis. Gunakan `npm run build` sebagai perintah build dan `dist` sebagai direktori output. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` ke variabel lingkungan proyek Vercel, lalu deploy ulang.

## Personalisasi kejutan

- Ganti teks contoh di `index.html` dengan nama kalian, kenangan nyata, dan lelucon yang hanya kalian pahami.
- Ubah isi surat di variabel `letterMessage` pada `src/main.js` agar terdengar seperti suratmu sendiri. Kata-kata muncul satu per satu dengan jeda lembut.
- Tambahkan lagu pilihanmu sebagai `public/music/ulang-tahun.mp3`.
- Scrapbook menyediakan 16 bingkai foto individual dan satu lembar photobooth empat jepretan. Foto landscape bisa diambil dengan kamera atau dipilih dari perangkat.
- Fitur foto hanya meminta izin kamera setelah pengunjung menekan **Nyalakan kamera**. Foto dikompres dan disimpan di Supabase jika sudah dikonfigurasi, dengan cache lokal IndexedDB untuk fallback browser tersebut.
- Entri wishlist dikirim langsung ke Supabase tanpa login; daftar hanya bisa dibaca dari dashboard proyek Supabase.
