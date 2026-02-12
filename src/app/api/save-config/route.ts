import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { join } from 'path';

export async function POST(req: NextRequest) {
    try {
        const config = await req.json();
        const configPath = join(process.cwd(), 'src', 'config.json');

        await writeFile(configPath, JSON.stringify(config, null, 2));

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Save config error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
