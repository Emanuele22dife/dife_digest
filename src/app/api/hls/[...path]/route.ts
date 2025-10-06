import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

const HLS_DIRECTORY = process.env.HLS_DIRECTORY || 'C:\\Users\\emanuele\\Desktop\\dife_digest_admin\\public\\hls';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params;
  try {
    const filePath = path.join(HLS_DIRECTORY, ...resolvedParams.path);
    
    // Verifica che il file esista e sia all'interno della directory HLS
    if (!existsSync(filePath) || !filePath.startsWith(HLS_DIRECTORY)) {
      return NextResponse.json(
        { error: 'File non trovato' },
        { status: 404 }
      );
    }
    
    const fileContent = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    
    // Imposta il content-type appropriato
    let contentType = 'application/octet-stream';
    if (ext === '.m3u8') {
      contentType = 'application/vnd.apple.mpegurl';
    } else if (ext === '.ts') {
      contentType = 'video/mp2t';
    } else if (ext === '.mp4') {
      contentType = 'video/mp4';
    }
    
    return new Response(new Uint8Array(fileContent), {
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
      console.error('Errore nel servire il file HLS:', error);
    }
    return NextResponse.json(
      { error: 'Errore nel caricamento del file' },
      { status: 500 }
    );
  }
}