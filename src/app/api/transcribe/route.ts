import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, unlink } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const execAsync = promisify(exec);

// Path to the sibling project's venv. 
// In a real production app, we would bundle this or use a docker container.
// For this local tool, we assume the relative path.
const VENV_PYTHON = join(process.cwd(), '../video-generator/venv/bin/python');
const WHISPER_CMD = join(process.cwd(), '../video-generator/venv/bin/whisper');

export async function POST(req: NextRequest) {
    try {
        const { filename } = await req.json();
        if (!filename) {
            return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
        }

        const uploadsDir = join(process.cwd(), 'public', 'uploads');
        const audioPath = join(uploadsDir, filename);

        if (!existsSync(audioPath)) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        // Check if venv exists
        if (!existsSync(WHISPER_CMD)) {
            return NextResponse.json({ error: 'Whisper executable not found. Please ensure the python venv is set up in ../video-generator/venv' }, { status: 500 });
        }

        // Run Whisper
        // Output to uploads dir to keep it together
        const cmd = `"${WHISPER_CMD}" "${audioPath}" --model small --language Japanese --output_format vtt --output_dir "${uploadsDir}" --verbose False`;

        console.log(`Executing Whisper: ${cmd}`);
        await execAsync(cmd);

        // Read VTT file
        // Whisper appends .vtt to the filename (or replaces extension? depends on version. usually audio.mp3 -> audio.vtt or audio.mp3.vtt)
        // Actually standard whisper CLI: audio.wav -> audio.vtt if just filename is used as stem. 
        // Let's check the behavior. previous script assumed based on basename.
        // If input is "file.mp3", output is "file.vtt".
        const baseName = filename.substring(0, filename.lastIndexOf("."));
        const vttPath = join(uploadsDir, `${baseName}.vtt`);

        if (!existsSync(vttPath)) {
            // Fallback: try filename + .vtt
            if (existsSync(audioPath + '.vtt')) {
                // ...
            }
            return NextResponse.json({ error: 'VTT file was not generated' }, { status: 500 });
        }

        const vttContent = await readFile(vttPath, 'utf-8');
        const subtitles = parseVTT(vttContent);

        // Cleanup VTT file? keeping it might be useful for debug.

        return NextResponse.json({ subtitles });

    } catch (error: any) {
        console.error('Transcription error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// VTT Parsing Logic
function parseVTT(vttContent: string) {
    const lines = vttContent.split('\n');
    const subtitles = [];
    let currentSubtitle: any = null;
    const timeRegex = /(\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}\.\d{3})/;

    function timeToSeconds(timeStr: string) {
        const parts = timeStr.split(':');
        const seconds = parseFloat(parts.pop() || '0');
        const minutes = parseInt(parts.pop() || '0', 10);
        const hours = parseInt(parts.pop() || '0', 10);
        return hours * 3600 + minutes * 60 + seconds;
    }

    for (let line of lines) {
        line = line.trim();
        if (!line || line === 'WEBVTT') continue;

        const timeMatch = line.match(timeRegex);
        if (timeMatch) {
            if (currentSubtitle) {
                subtitles.push(currentSubtitle);
            }
            currentSubtitle = {
                startFrame: Math.round(timeToSeconds(timeMatch[1]) * 30),
                endFrame: Math.round(timeToSeconds(timeMatch[2]) * 30),
                text: ''
            };
        } else if (currentSubtitle && !line.match(/^\d+$/)) {
            currentSubtitle.text += (currentSubtitle.text ? ' ' : '') + line;
        }
    }
    if (currentSubtitle) {
        subtitles.push(currentSubtitle);
    }
    return subtitles;
}
