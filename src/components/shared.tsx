import React from "react";
import { Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { LyricLine, SongData, Word } from "../types";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const easeOutBack = (x: number) => {
  const c = clamp01(x);
  return 1 + 2.7 * Math.pow(c - 1, 3) + 1.7 * Math.pow(c - 1, 2);
};

export const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** Indeks baris yang sedang dinyanyikan pada waktu t (detik), -1 sebelum baris pertama. */
export function activeLineIndex(lines: LyricLine[], t: number): number {
  let idx = -1;
  lines.forEach((line, i) => {
    if (line.words.length > 0 && line.words[0].start - 0.25 <= t) idx = i;
  });
  return idx;
}

export type WordState = { active: boolean; sung: boolean; started: boolean; pop: number };

export function wordState(line: LyricLine, wi: number, t: number): WordState {
  const w: Word = line.words[wi];
  const next = line.words[wi + 1];
  let hlEnd = w.end + 0.1;
  if (next && next.start - w.end < 0.8) hlEnd = next.start;
  return {
    active: t >= w.start - 0.02 && t <= hlEnd,
    sung: t > hlEnd,
    started: t >= w.start - 0.02,
    pop: easeOutBack((t - w.start) / 0.26),
  };
}

export const SongAudio: React.FC<{ data: SongData }> = ({ data }) =>
  data.audio ? <Audio src={staticFile(data.audio)} /> : null;

export const ProgressBar: React.FC<{ data: SongData; t: number; color: string }> = ({
  data,
  t,
  color,
}) => (
  <div
    style={{
      position: "absolute",
      left: 90,
      right: 90,
      bottom: 44,
      height: 6,
      borderRadius: 3,
      background: "rgba(255,255,255,0.16)",
    }}
  >
    <div
      style={{
        width: `${clamp01(t / Math.max(0.1, data.duration)) * 100}%`,
        height: "100%",
        borderRadius: 3,
        background: color,
      }}
    />
  </div>
);
