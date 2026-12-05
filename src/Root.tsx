import React from "react";
import { Composition } from "remotion";
import { CodeEditor } from "./components/CodeEditor";
import { KineticTypography } from "./components/KineticTypography";
import exampleData from "./data/example.json";
import type { SongData, StyleProps } from "./types";

const FPS = 30;
const example = exampleData as SongData;
const durationInFrames = Math.ceil(example.duration * FPS);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="KineticExample"
      component={KineticTypography}
      durationInFrames={durationInFrames}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{ data: example } satisfies StyleProps}
    />
    <Composition
      id="CodeEditorExample"
      component={CodeEditor}
      durationInFrames={durationInFrames}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{ data: example } satisfies StyleProps}
    />
  </>
);
