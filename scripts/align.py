#!/usr/bin/env python3
"""Samakan timing kata lirik ke audio lagu memakai faster-whisper.

Cara kerja:
  1. Audio ditranskripsi dengan word_timestamps (faster-whisper).
  2. Urutan kata lirik yang kamu berikan dicocokkan berurutan (fuzzy)
     ke kata hasil transkripsi.
  3. Kata yang tidak ketemu diinterpolasi dari tetangganya.
  4. Hasilnya JSON sesuai format komponen Remotion (src/types.ts).

Contoh:
  python scripts/align.py lagu.mp3 lirik.txt -o src/data/lagu-saya.json \\
      --title "Judul Lagu" --audio-name audio/lagu-saya.mp3

Format file lirik: satu baris lirik per baris teks. Baris kosong diabaikan.
Label bagian ditulis dalam kurung siku, mis. [chorus], dan berlaku untuk
baris-baris sesudahnya. Lihat examples/lirik-contoh.txt.
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower()).strip("'")


def parse_lyrics(path: Path):
    """Kembalikan daftar (section, [token kata]) per baris lirik."""
    lines = []
    section = None
    for raw in path.read_text(encoding="utf-8").splitlines():
        text = raw.strip()
        if not text:
            continue
        m = re.fullmatch(r"\[(.+)\]", text)
        if m:
            section = m.group(1).strip().lower()
            continue
        tokens = [tok for tok in text.split() if norm(tok)]
        if tokens:
            lines.append((section, tokens))
    if not lines:
        raise SystemExit(f"Tidak ada baris lirik di {path}")
    return lines


def load_audio_16k(path: Path):
    """Decode audio apa pun jadi mono 16 kHz float32 lewat ffmpeg."""
    import numpy as np

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000",
         "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def transcribe(audio, lyric_lines, model_name: str, language: str | None):
    from faster_whisper import WhisperModel

    prompt = " ".join(" ".join(tokens) for _, tokens in lyric_lines)
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        audio,
        language=language,
        word_timestamps=True,
        vad_filter=False,
        initial_prompt=prompt,
        beam_size=5,
    )
    heard = []
    for seg in segments:
        for w in seg.words or []:
            if norm(w.word):
                heard.append((norm(w.word), w.start, w.end))
    print(f"Terdengar {len(heard)} kata "
          f"(bahasa={info.language}, p={info.language_probability:.2f})")
    return heard


def align_times(lyric_norm, heard):
    """Cocokkan urutan kata lirik ke kata transkripsi; interpolasi celahnya."""
    heard_norm = [h[0] for h in heard]
    sm = difflib.SequenceMatcher(a=lyric_norm, b=heard_norm, autojunk=False)
    starts = [None] * len(lyric_norm)
    ends = [None] * len(lyric_norm)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal" or (tag == "replace" and (i2 - i1) == (j2 - j1)):
            for k in range(i2 - i1):
                starts[i1 + k] = heard[j1 + k][1]
                ends[i1 + k] = heard[j1 + k][2]
    matched = sum(1 for s in starts if s is not None)
    print(f"Cocok langsung {matched}/{len(lyric_norm)} kata")
    if matched == 0:
        raise SystemExit("Tidak ada kata yang cocok — cek audio, bahasa, dan lirik.")

    known = [i for i, s in enumerate(starts) if s is not None]
    for i in range(len(starts)):
        if starts[i] is not None:
            continue
        prev = max([j for j in known if j < i], default=None)
        nxt = min([j for j in known if j > i], default=None)
        if prev is not None and nxt is not None:
            starts[i] = starts[prev] + (starts[nxt] - starts[prev]) * (i - prev) / (nxt - prev)
        elif prev is not None:
            starts[i] = starts[prev] + 0.35 * (i - prev)
        else:
            starts[i] = max(0.0, starts[nxt] - 0.35 * (nxt - i))
    # paksa monoton naik dengan jarak minimum
    for i in range(1, len(starts)):
        if starts[i] < starts[i - 1] + 0.06:
            starts[i] = starts[i - 1] + 0.06
    # akhir kata: dari transkripsi kalau ada, selain itu sebelum kata berikutnya
    for i in range(len(starts)):
        if ends[i] is None or ends[i] <= starts[i]:
            nxt_start = starts[i + 1] if i + 1 < len(starts) else starts[i] + 0.5
            ends[i] = min(starts[i] + 0.5, max(starts[i] + 0.15, nxt_start - 0.03))
    return starts, ends


def main() -> None:
    ap = argparse.ArgumentParser(
        description="Buat JSON timing kata dari audio lagu + file lirik teks "
                    "(faster-whisper).")
    ap.add_argument("audio", help="file audio lagu (mp3/wav/dll, perlu ffmpeg di PATH)")
    ap.add_argument("lyrics", help="file lirik .txt, satu baris lirik per baris")
    ap.add_argument("-o", "--output", default="song.json",
                    help="file JSON hasil (default: song.json)")
    ap.add_argument("--title", default="Judul Lagu", help="judul untuk intro video")
    ap.add_argument("--artist", default=None, help="nama penyanyi (opsional)")
    ap.add_argument("--audio-name", default=None,
                    help='path audio di dalam public/, mis. "audio/lagu-saya.mp3" '
                         "(default: audio/<nama file audio>)")
    ap.add_argument("--model", default="small",
                    help="ukuran model whisper: tiny/base/small/medium/large-v3 "
                         "(default: small; makin besar makin akurat dan lambat)")
    ap.add_argument("--language", default=None,
                    help='kode bahasa, mis. "id" atau "en" (default: deteksi otomatis)')
    ap.add_argument("--tail", type=float, default=2.0,
                    help="detik tambahan setelah kata terakhir (default: 2.0)")
    args = ap.parse_args()

    lyric_lines = parse_lyrics(Path(args.lyrics))
    flat = [(li, tok) for li, (_, tokens) in enumerate(lyric_lines) for tok in tokens]
    audio = load_audio_16k(Path(args.audio))
    heard = transcribe(audio, lyric_lines, args.model, args.language)
    starts, ends = align_times([norm(tok) for _, tok in flat], heard)

    lines = []
    pos = 0
    for section, tokens in lyric_lines:
        words = []
        for tok in tokens:
            words.append({"text": tok,
                          "start": round(starts[pos], 3),
                          "end": round(ends[pos], 3)})
            pos += 1
        line = {"words": words}
        if section:
            line = {"section": section, **line}
        lines.append(line)

    data = {
        "title": args.title,
        **({"artist": args.artist} if args.artist else {}),
        "audio": args.audio_name or f"audio/{Path(args.audio).name}",
        "duration": round(ends[-1] + args.tail, 3),
        "lines": lines,
    }
    Path(args.output).write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Ditulis ke {args.output} "
          f"({len(lines)} baris, durasi {data['duration']} detik)")
    for line in lines:
        w = line["words"]
        print(f"{w[0]['start']:7.2f}  {' '.join(x['text'] for x in w)}")


if __name__ == "__main__":
    sys.exit(main())
