/** Format data satu lagu. Dihasilkan oleh scripts/align.py atau ditulis manual. */
export type Word = {
  text: string;
  /** detik mulai kata dinyanyikan */
  start: number;
  /** detik kata selesai */
  end: number;
};

export type LyricLine = {
  /** label bagian, mis. "verse" | "chorus" | "bridge" | "outro" (opsional) */
  section?: string;
  words: Word[];
};

export type SongData = {
  title: string;
  artist?: string;
  /**
   * Path audio relatif terhadap folder public/, mis. "audio/lagu-saya.mp3".
   * Kosongkan / null untuk render tanpa audio.
   */
  audio?: string | null;
  /** durasi total video dalam detik */
  duration: number;
  lines: LyricLine[];
};

export type StyleProps = {
  data: SongData;
  /** warna aksen utama (highlight kata aktif) */
  accent?: string;
  /** warna latar */
  background?: string;
};
