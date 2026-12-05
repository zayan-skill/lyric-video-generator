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
 * Gaya 2 — Code Editor.
 * Lirik tampil sebagai baris kode di jendela editor; kata yang sedang
 * dinyanyikan ter-highlight karaoke, editor bergeser mengikuti baris aktif.
 */
const LINE_H = 64;
const FONT_SIZE = 34;

export const CodeEditor: React.FC<StyleProps> = ({
  data,
  accent = "#b8f26d",
  background = "#070a08",
}) => {
  const t = useTime();
  const lines = data.lines.filter((l) => l.words.length > 0);
  const idx = Math.max(0, activeLineIndex(lines, t));
  const cursorBlink = t % 1.06 < 0.62 ? 1 : 0.12;
  // geser daftar baris supaya baris aktif berada di tengah jendela
  const shift = -idx * LINE_H;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 90% at 50% 42%, #0c130e 0%, ${background} 60%, #040605 100%)`,
        fontFamily: "'Courier New', Courier, monospace",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SongAudio data={data} />

      <div
        style={{
          width: 1500,
          height: 820,
          background: "linear-gradient(165deg, #121a15 0%, #0e140f 60%, #0c110d 100%)",
          border: "1px solid #26362c",
          borderRadius: 18,
          boxShadow: "0 60px 140px rgba(0,0,0,0.75)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* chrome jendela */}
        <div
          style={{
            height: 62,
            display: "flex",
            alignItems: "center",
            background: "#0b100d",
            borderBottom: "1px solid #1e2b22",
            paddingLeft: 26,
            gap: 12,
            flexShrink: 0,
          }}
        >
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 19, height: 19, borderRadius: "50%", background: c }} />
          ))}
          <span style={{ color: "#e9e7da", fontSize: 25, marginLeft: 30 }}>lirik.js</span>
          <span style={{ color: "#71816f", fontSize: 22, marginLeft: 14 }}>{data.title}</span>
        </div>

        {/* baris kode */}
        <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: "50%",
              transform: `translateY(${shift - LINE_H / 2}px)`,
            }}
          >
            {lines.map((line, i) => {
              const isActive = i === idx;
              const dist = Math.abs(i - idx);
              return (
                <div
                  key={i}
                  style={{
                    height: LINE_H,
                    display: "flex",
                    alignItems: "center",
                    background: isActive
                      ? "linear-gradient(90deg, rgba(184,242,109,0.10), transparent 75%)"
                      : "transparent",
                    opacity: dist > 5 ? 0.35 : dist > 2 ? 0.65 : 1,
                    fontSize: FONT_SIZE,
                    whiteSpace: "pre",
                  }}
                >
                  <div
                    style={{
                      width: 92,
                      textAlign: "right",
                      paddingRight: 26,
                      color: isActive ? "#a9c79b" : "#4d5d50",
                      fontSize: FONT_SIZE * 0.82,
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </div>
                  <span style={{ color: "#c4a7e8" }}>sing</span>
                  <span style={{ color: "#8a978d" }}>(</span>
                  <span style={{ color: "#9fe8bb" }}>"</span>
                  {line.words.map((w, wi) => {
                    const st = wordState(line, wi, t);
                    const reveal = clamp01((t - (w.start - 0.04)) / 0.16);
                    const chars = Math.floor(reveal * w.text.length);
                    return (
                      <span key={wi}>
                        {wi > 0 ? " " : ""}
                        <span
                          style={{
                            color: st.active ? "#16210f" : st.started ? "#9fe8bb" : "rgba(159,232,187,0.28)",
                            backgroundColor: st.active ? accent : "transparent",
                            borderRadius: 5,
                            padding: "1px 4px",
                            margin: "0 -4px",
                            fontWeight: st.active ? 700 : 400,
                          }}
                        >
                          {chars > 0 ? w.text.slice(0, chars) : w.text}
                        </span>
                      </span>
                    );
                  })}
                  <span style={{ color: "#9fe8bb" }}>"</span>
                  <span style={{ color: "#8a978d" }}>);</span>
                  {line.section && (
                    <span style={{ color: "#71816f", fontStyle: "italic", fontSize: 24 }}>
                      {"  // "}
                      {line.section}
                    </span>
                  )}
                  {isActive && (
                    <span
                      style={{
                        display: "inline-block",
                        width: FONT_SIZE * 0.55,
                        height: FONT_SIZE * 1.08,
                        marginLeft: 10,
                        verticalAlign: "-0.18em",
                        backgroundColor: accent,
                        opacity: cursorBlink,
                        borderRadius: 2,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* status bar */}
        <div
          style={{
            height: 46,
            background: "#0d2b26",
            color: "#9fd8cb",
            display: "flex",
            alignItems: "center",
            padding: "0 24px",
            fontSize: 21,
            gap: 30,
            flexShrink: 0,
          }}
        >
          <span>main</span>
          <span style={{ color: "#6fae9f" }}>lirik.js</span>
          <span style={{ marginLeft: "auto" }}>
            Ln {idx + 1}, Col {lines[idx]?.words.filter((w) => w.start <= t).length ?? 0}
          </span>
          <span>UTF-8</span>
          <span>JavaScript</span>
        </div>
      </div>

      <ProgressBar data={data} t={t} color={accent} />
    </AbsoluteFill>
  );
};
