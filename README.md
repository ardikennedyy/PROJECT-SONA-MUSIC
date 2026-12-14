<div align="center">

# 🎧 sona

**Aplikasi Web Streaming Musik Mobile-First Modern**  
*Pemutaran lagu penuh YouTube Music & Audius • Lirik berjalan real-time • 5-Band Web Audio EQ • Mode Offline IndexedDB • Supabase Cloud Sync*

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwind-css&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-120Hz-FF6B35?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-Cloud_Sync-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

</div>

---

## ✨ Fitur Utama

### 🎵 Katalog Lagu Penuh (Full-Length Streaming)
- **YouTube Music Live Integration**: Pencarian penuh ke katalog YouTube Music (dengan tombol *Muat lebih banyak* / pagination), pemutaran penuh dari `0:00` sampai habis lewat YouTube IFrame Player API resmi, serta Chart Live **Indonesia**, **Global**, dan **K-Pop**.
- **Audius Open Catalog**: Streaming lagu penuh 3–6+ menit gratis dan legal untuk *Trending Full Songs*, *Chill & Lo-Fi*, dan *Electronic*.
- **Direct Link Paste**: Tempel langsung link YouTube / YouTube Music di kolom pencarian untuk langsung memutar lagunya secara penuh.

### 🎤 Lirik Berjalan Real-Time & Kartu Lirik PNG
- **LRCLIB Synced Lyrics**: Lirik otomatis tersinkronisasi per detik dan menggulir halus mengikuti durasi lagu; klik baris lirik mana pun untuk langsung melompat ke detik tersebut.
- **Share Lyrics Card Studio**: Pilih 1–4 baris lirik favorit, pilih 4 tema warna (*Album, Dark, Sunset, Slate*), lalu unduh sebagai gambar **PNG resolusi tinggi** lengkap dengan cover album dan watermark **sona**.

### 🎛️ Mesin Audio & Efek Profesional (Web Audio API)
- **5-Band Equalizer Interaktif** (`60Hz`, `230Hz`, `910Hz`, `3.6kHz`, `14kHz`) lengkap dengan kurva grafik respons frekuensi live dan preset (*Flat, Bass Booster, Pop, Acoustic, Vocal Booster*).
- **Crossfade (0–12 detik)**, **Gapless Playback**, dan **Audio Normalization** (Dynamics Compressor).
- **Ambient Soundscapes Mixer**: Lapisan suara latar prosedural (*Rain on Window*, *Vinyl Crackle*, *Night Breeze*) + **Sleep Timer** dengan *smooth fade-out*.
- **Vibe Tuner**: Pembangun radio mood interaktif berbasis 2 slider (*Energy* & *Texture*).

### 📥 Mode Offline Permanen (IndexedDB) & PWA
- **Unduh Offline Asli**: Simpan lagu *Audius Full Songs* langsung ke **IndexedDB** perangkat (`⋮ → Unduh untuk Offline`) untuk diputar tanpa koneksi internet.
- **Import File Lokal Permanen**: Import file `.mp3`, `.wav`, `.flac`, `.m4a` yang langsung tersimpan permanen di IndexedDB dan melewati 5-Band EQ.
- **PWA & Media Session API**: Siap dipasang ke layar utama (*Add to Home Screen*) dengan kontrol pemutar di layar kunci dan headset Bluetooth.

### 👤 Profil, Cloud Sync & UX 120Hz
- **Edit Profil Lengkap**: Ubah foto profil (upload dengan kompresi otomatis atau pilih 6 avatar preset), nama tampilan, username, dan bio singkat.
- **Supabase Cloud Sync**: Login/daftar email untuk menyinkronkan *Liked Songs*, playlist kustom, artis diikuti, dan riwayat putar secara aman dengan **Row Level Security (RLS)**.
- **Desain Gelap Kohesif 120Hz**: Warna gelap `#08080B` / `#1C1C1E` dengan 1 aksen oranye `#FF6B35`, warna latar adaptif mengikuti cover lagu, gestur *Swipe-to-Queue*, *Mini-Player Swipe*, dan animasi *spring* terakselerasi GPU.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite 6
- **Styling & Animasi**: Tailwind CSS, Framer Motion, Lucide React
- **Audio & Storage**: Web Audio API, YouTube IFrame Player API, IndexedDB, LocalStorage, PWA Service Worker
- **API & Backend**: YouTube Data API v3, Audius REST API v1, LRCLIB API, Supabase (Auth + PostgreSQL + RLS)

---

## 🚀 Cara Menjalankan Secara Lokal

### 1. Clone Repository
```bash
git clone https://github.com/ardikennedyy/PROJECT-SONA-MUSIC.git
cd PROJECT-SONA-MUSIC
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env.local` lalu isi dengan kunci API milikmu:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
VITE_YOUTUBE_API_KEY=AIzaSy_your_youtube_data_api_v3_key_here
```

### 4. Jalankan Development Server
```bash
npm run dev
```
Aplikasi akan berjalan di `http://localhost:5173/`.

### 5. Build Produksi
```bash
npm run build
```

---

## 📁 Struktur Proyek

```text
├── public/                 # Manifest PWA, Service Worker, & ikon sona
├── src/
│   ├── components/         # MiniPlayer, BottomNav, ProfileDrawer, AudioEffects, LyricsCard, dll.
│   ├── context/            # Global PlayerContext (playback, queue, offline DB, Supabase sync)
│   ├── data/               # Konstanta EQ, perangkat audio, & konfigurasi dasar
│   ├── hooks/              # useAudioEngine (Web Audio API + YouTube IFrame + Ambient Mixer)
│   ├── lib/                # Klien Supabase
│   ├── screens/            # HomeScreen, SearchScreen, LibraryScreen, PlaylistDetail, ArtistProfile, NowPlaying
│   ├── types/              # Tipe TypeScript untuk Track, Playlist, AudioEffects, dll.
│   └── utils/              # musicApi (YouTube + Audius), lyricsApi (LRCLIB), offlineStorage, colorExtractor
├── .env.example            # Template environment variables (aman tanpa secret)
└── package.json
```

---

<div align="center">
  Dibuat dengan semangat musik oleh <strong>Ardi</strong> • <strong>sona Music</strong> 🎧
</div>
