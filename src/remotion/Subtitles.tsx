import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/NotoSansJP";

const font = loadFont();

export type SubtitleItem = {
    startFrame: number;
    endFrame: number;
    text: string;
};

export const Subtitles: React.FC<{ subtitles: SubtitleItem[] }> = ({ subtitles }) => {
    const frame = useCurrentFrame();
    const { fontFamily } = font;

    const currentSubtitle = subtitles.find(
        (sub) => frame >= sub.startFrame && frame <= sub.endFrame
    );

    if (!currentSubtitle) return null;

    return (
        <AbsoluteFill
            style={{
                justifyContent: "flex-end",
                alignItems: "center",
                paddingBottom: 100,
                fontFamily,
            }}
        >
            <div
                style={{
                    fontSize: 80,
                    color: "white",
                    textShadow: "4px 4px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000",
                    fontWeight: "bold",
                    textAlign: "center",
                    maxWidth: "80%",
                    lineHeight: 1.2,
                    padding: "20px 40px",
                    background: "rgba(0,0,0,0.4)",
                    borderRadius: "20px",
                }}
            >
                {currentSubtitle.text}
            </div>
        </AbsoluteFill>
    );
};
