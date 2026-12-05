# Lyric Video Generator

Generator video lirik karaoke berbasis [Remotion](https://www.remotion.dev).
Timing tiap kata disamakan otomatis ke audio lagu memakai
[faster-whisper](https://github.com/SYSTRAN/faster-whisper), lalu dirender
jadi video MP4 1920×1080.

Dua gaya bawaan:

1. **Kinetic Typography** (`KineticExample`) — kata raksasa muncul (pop)
   satu per satu mengikuti vokal; kata yang sedang dinyanyikan menyala.
2. **Code Editor** (`CodeEditorExample`) — lirik tampil sebagai baris kode
   di jendela editor; highlight karaoke berjalan kata demi kata.

> Contoh bawaan memakai lirik fiktif buatan sendiri dan audio placeholder
> berupa nada sine sederhana (`public/audio/example-tone.mp3`) — itu hanya
> contoh teknis, bukan lagu. Pakai lagu dan lirikmu sendiri untuk hasil nyata.

## Syarat

- Node.js 18+ dan npm
- Python 3.9+ (untuk script alignment)
- ffmpeg di PATH (untuk membaca audio saat alignment)

## Pasang

```bash
npm install
pip install -r scripts/requirements.txt
```

Coba dulu contoh bawaan:

```bash
npm run dev          # buka Remotion Studio di browser
npm run render:kinetic
npm run render:code
```

Hasil render masuk ke folder `out/`.

## Pakai lagu sendiri

1. **Siapkan audio + lirik.** Salin file lagu ke `public/audio/`, dan tulis
   lirik di file teks — satu baris lirik per baris, label bagian dalam
   kurung siku (lihat `examples/lirik-contoh.txt`):

   ```text
   [verse]
   Baris lirik pertama
   Baris lirik kedua
   [chorus]
   Baris reff di sini
   ```

2. **Alignment** — buat JSON timing kata:

   Linux/macOS:

   ```bash
   python3 scripts/align.py public/audio/lagu-saya.mp3 lirik.txt \
     -o src/data/lagu-saya.json \
     --title "Judul Lagu" --artist "Nama Penyanyi" \
     --audio-name audio/lagu-saya.mp3 --language id
   ```

   Windows PowerShell:

   ```powershell
   python scripts/align.py public/audio/lagu-saya.mp3 lirik.txt `
     -o src/data/lagu-saya.json `
     --title "Judul Lagu" --artist "Nama Penyanyi" `
     --audio-name audio/lagu-saya.mp3 --language id
   ```

   Opsi lain: `--model medium` untuk akurasi lebih tinggi (lebih lambat),
   `--help` untuk daftar lengkap. Model diunduh otomatis saat pertama jalan.

3. **Arahkan komposisi ke JSON baru.** Di `src/Root.tsx`, ganti impor
   `./data/example.json` menjadi `./data/lagu-saya.json`. Durasi video
   mengikuti field `duration` di JSON.

4. **Render:**

   ```bash
   npm run render:kinetic   # atau render:code
   ```

   Untuk pratinjau satu frame: `npm run still:kinetic`.

## Format data

Satu file JSON per lagu (lihat `src/data/example.json` dan `src/types.ts`):

```json
{
  "title": "Judul Lagu",
  "artist": "Nama Penyanyi",
  "audio": "audio/lagu-saya.mp3",
  "duration": 180.5,
  "lines": [
    {
      "section": "verse",
      "words": [
        { "text": "Baris", "start": 5.12, "end": 5.48 },
        { "text": "pertama", "start": 5.52, "end": 6.01 }
      ]
    }
  ]
}
```

`audio` adalah path relatif terhadap folder `public/`; kosongkan (`null`)
untuk render tanpa suara. Timing boleh diedit manual kalau hasil alignment
kurang pas.

## Ganti gaya / warna

Warna diatur lewat props `accent` (highlight kata aktif) dan `background`
di `defaultProps` pada `src/Root.tsx`, contoh:

```tsx
defaultProps={{ data: example, accent: "#2dd4bf", background: "#071d24" }}
```

Ukuran huruf, animasi pop, dan tampilan editor ada di
`src/components/KineticTypography.tsx` dan `src/components/CodeEditor.tsx` —
silakan diubah. Font memakai font sistem; untuk font khusus, tambahkan
file font ke `public/fonts/` dan muat dengan `FontFace` + `staticFile`
dari Remotion.

## Catatan hak cipta

Gunakan lagu dan lirik yang kamu miliki haknya atau berlisensi bebas.
Repo ini tidak menyertakan lagu/lirik pihak ketiga apa pun.

## Lisensi

MIT — lihat [LICENSE](LICENSE).

---

## English summary

Karaoke lyric-video generator built with Remotion. Word timings are aligned
to your song automatically with faster-whisper (`scripts/align.py`), then
rendered as a 1920×1080 MP4 in one of two styles: **Kinetic Typography**
(giant words popping in sync with the vocal, active word highlighted) or
**Code Editor** (lyrics as lines of code with a karaoke highlight). Requires
Node 18+, Python 3.9+, and ffmpeg. Run `npm install`,
`pip install -r scripts/requirements.txt`, align your song + lyrics text
into a JSON file, point `src/Root.tsx` at it, and render with
`npm run render:kinetic` or `npm run render:code`. The bundled example uses
original fictional lyrics and a simple sine-tone placeholder audio — bring
your own song. MIT licensed.
