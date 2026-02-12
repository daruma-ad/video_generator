import { AbsoluteFill, Img, staticFile, Audio, Video, useVideoConfig, Sequence } from "remotion";
import React from "react";
import { Subtitles, SubtitleItem } from "./Subtitles";

export type MyCompositionProps = {
    mode: 'video' | 'slideshow';
    audioFileName?: string | null;
    videoFileName?: string | null;
    images?: string[];
    subtitles?: SubtitleItem[];
};

export const MyComposition: React.FC<MyCompositionProps> = ({
    mode,
    audioFileName,
    videoFileName,
    images = [],
    subtitles = []
}) => {
    const { durationInFrames } = useVideoConfig();

    // Mode: Video
    if (mode === "video" && videoFileName) {
        return (
            <AbsoluteFill style={{ backgroundColor: "black" }}>
                <Video src={staticFile(`/uploads/${videoFileName}`)} />
                <Subtitles subtitles={subtitles} />
            </AbsoluteFill>
        );
    }

    // Mode: Slideshow
    const audioSrc = audioFileName ? staticFile(`/uploads/${audioFileName}`) : null;
    const slideDuration = images.length > 0 ? durationInFrames / images.length : durationInFrames;

    return (
        <AbsoluteFill style={{ backgroundColor: "black" }}>
            {images.map((fileName: string, index: number) => {
                const from = Math.floor(index * slideDuration);
                const duration = index === images.length - 1 ? durationInFrames - from : Math.ceil(slideDuration);

                return (
                    <Sequence key={index} from={from} durationInFrames={duration}>
                        <Img
                            src={staticFile(`/uploads/${fileName}`)}
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "contain"
                            }}
                        />
                    </Sequence>
                );
            })}

            {audioSrc && <Audio src={audioSrc} />}
            <Subtitles subtitles={subtitles} />
        </AbsoluteFill>
    );
};
