import React from "react";
import { AbsoluteFill } from "remotion";
import type { StyleProps } from "../types";
import {
  ProgressBar,
  SongAudio,
  activeLineIndex,
  clamp01,
  useTime,
  wordState,
} from "./shared";

/**
 * Gaya 1 — Kinetic Typography.
 * Kata raksasa muncul (pop) satu per satu mengikuti vokal;
 * kata yang sedang dinyanyikan menyala dengan warna aksen.
 */
export const KineticTypography: React.FC<StyleProps> = ({
  data,
  accent = "#ffb347",
  background = "#160a24",
}) => {
  const t = useTime();
  const lines = data.lines.filter((l) => l.words.length > 0);
  const idx = activeLineIndex(lines, t);
  const line = idx >= 0 ? lines[idx] : null;
  const firstStart = lines[0]?.words[0].start ?? 0;
  const lastEnd = lines[lines.length - 1]?.words.at(-1)?.end ?? data.duration;
  const introP = 1 - clamp01((t - (firstStart - 0.8)) / 0.8);
  const outroP = clamp01((t - (lastEnd + 0.8)) / 1.2);

  const chars = line ? line.words.map((w) => w.text).join(" ").length : 0;
  const fontSize = chars > 34 ? 108 * (34 / chars) : 108;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 90% at 50% 108%, #3a1230 0%, ${background} 55%, #07040f 100%)`,
        fontFamily: "Arial, Helvetica, sans-serif",
        overflow: "hidden",
      }}
    >
      <SongAudio data={data} />

      {line?.section && (
        <div
          style={{
            position: "absolute",
            top: 80,
            left: 0,
            right: 0,
            textAlign: "center",
            color: accent,
            fontSize: 27,
            fontWeight: 900,
            letterSpacing: 12,
            textTransform: "uppercase",
          }}
        >
          {line.section}
        </div>
      )}

      {line && outroP < 0.6 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 130px 60px",
          }}
        >
          <div
            style={{
              textAlign: "center",
              fontSize,
              lineHeight: 1.13,
              fontWeight: 900,
              letterSpacing: -1.5,
              maxWidth: 1620,
            }}
          >
            {line.words.map((w, wi) => {
              const st = wordState(line, wi, t);
              const scale = st.active ? 1.2 : st.started ? Math.max(0.55, st.pop) : 0.9;
              const lift = st.active ? -16 : st.started ? (1 - Math.min(1, st.pop)) * -34 : 24;
              return (
                <span key={wi}>
                  {wi > 0 ? " " : ""}
                  <span
                    style={{
                      display: "inline-block",
                      color: st.active
                        ? "#ffffff"
                        : st.sung
                          ? "rgba(255,248,235,0.97)"
                          : "rgba(255,214,190,0.16)",
                      transform: `translateY(${lift}px) scale(${scale}) rotate(${st.active ? (wi % 2 ? 2.2 : -2.2) : 0}deg)`,
                      textShadow: st.active
                        ? `0 0 18px ${accent}, 0 0 60px ${accent}, 0 6px 0 rgba(0,0,0,0.4)`
                        : "none",
                      margin: st.active ? "0 10px" : "0",
                    }}
                  >
                    {w.text}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {(introP > 0.01 || outroP > 0.01) && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: Math.max(introP, outroP),
            padding: "0 150px 60px",
            textAlign: "center",
          }}
        >
          <div style={{ color: "#fff", fontSize: 110, fontWeight: 900, lineHeight: 1.05 }}>
            {data.title}
          </div>
          {data.artist && (
            <div
              style={{
                color: accent,
                fontSize: 30,
                fontWeight: 800,
                letterSpacing: 8,
                marginTop: 26,
                textTransform: "uppercase",
              }}
            >
              {data.artist}
            </div>
          )}
        </div>
      )}

      <ProgressBar data={data} t={t} color={accent} />
    </AbsoluteFill>
  );
};
