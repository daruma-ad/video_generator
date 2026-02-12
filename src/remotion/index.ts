import { registerRoot } from "remotion";
import { MyComposition } from "./Composition";
import { Composition } from "remotion";
import "./style.css";
import { loadFont } from "@remotion/google-fonts/NotoSansJP";

const { fontFamily } = loadFont();

export const RemotionRoot: React.FC = () => {
    return (
        <>
        <Composition
        id= "MyComp"
    component = { MyComposition }
    durationInFrames = { 300}
    fps = { 30}
    width = { 1920}
    height = { 1080}
    defaultProps = {{
        mode: 'slideshow',
            images: [],
                subtitles: []
    }
}
calculateMetadata = { async({ props }) => {
    // @ts-ignore
    const duration = props.durationInFrames || 300;
    return {
        durationInFrames: duration,
        props
    };
}}
      />
    </>
  );
};

registerRoot(RemotionRoot);
