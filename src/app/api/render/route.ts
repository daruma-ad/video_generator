import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
    try {
        const { videoFile, audioFile, subtitles, mode, images } = await req.json();

        // Determine input props for the render
        // We need to pass these props to the CLI command via --props
        // The props must be JSON stringified.

        const inputProps = {
            mode,
            audioFileName: audioFile,
            videoFileName: videoFile,
            images: images,
            subtitles: subtitles
        };

        // Escape props for command line. safest way is to write to a temp file and use --props=file.json
        // But for now let's try inline JSON.
        const propsJson = JSON.stringify(inputProps);
        // Escaping for shell is tricky.
        // Better approach: Write props to a file `render-props.json` and pass that.

        // NOT IMPLEMENTED: Writing props file for safety.
        const fs = require('fs');
        const propsPath = join(process.cwd(), 'render-props.json');
        fs.writeFileSync(propsPath, propsJson);

        // Output file
        const outputFilename = `video-${Date.now()}.mp4`;
        const outputPath = join(process.cwd(), 'public', 'uploads', outputFilename);

        // Command
        // We need to point to the composition. 
        // In this app structure, we need to register the composition in a generic Root or similar.
        // Wait, `npx remotion render` needs a entry point.
        // The standard Next.js template doesn't always have a `src/index.ts` for CLI rendering.
        // We usually need a `remotion/index.ts` or similar that calls `registerRoot`.

        // I haven't created `src/remotion/index.ts` yet!
        // I need to create it to support CLI rendering.

        const entryPoint = join(process.cwd(), 'src/remotion/index.ts');

        const cmd = `npx remotion render "${entryPoint}" MyComp "${outputPath}" --props="${propsPath}" --concurrency=100%`;

        console.log(`Executing Render: ${cmd}`);
        await execAsync(cmd);

        // Clean up props file
        fs.unlinkSync(propsPath);

        return NextResponse.json({
            success: true,
            videoUrl: `/uploads/${outputFilename}`
        });

    } catch (error: any) {
        console.error('Render error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
