import { NextResponse } from 'next/server';
import { readdir, stat } from 'fs/promises';
import path from 'path';

// Percorso HLS: usa la variabile d'ambiente (impostata da Docker)
// In Docker: /app/hls_videos
// In sviluppo locale senza Docker: usa il path di default
const getHlsDirectory = () => {
  if (process.env.HLS_DIRECTORY) {
    return process.env.HLS_DIRECTORY;
  }
  // Fallback per sviluppo locale senza Docker
  if (process.platform === 'win32') {
    return 'C:\\Users\\emanuele\\Desktop\\dife_digest_admin\\public\\hls';
  }
  return '/app/hls_videos';
};

const HLS_DIRECTORY = getHlsDirectory();

export async function GET() {
  try {
    // Leggi il contenuto della directory HLS
    const files = await readdir(HLS_DIRECTORY);
    
    // Filtra solo le cartelle (ogni video HLS dovrebbe essere in una sua cartella)
    const videoFolders = [];
    
    for (const file of files) {
      const fullPath = path.join(HLS_DIRECTORY, file);
      const stats = await stat(fullPath);
      
      if (stats.isDirectory()) {
        // Controlla se la cartella contiene un file .m3u8
        try {
          const folderFiles = await readdir(fullPath);
          const m3u8File = folderFiles.find(f => f.endsWith('.m3u8'));
          
          if (m3u8File) {
            videoFolders.push({
              name: file,
              folder: file,
              manifestFile: m3u8File,
              // URL relativo per servire il file
              url: `/hls/${file}/${m3u8File}`
            });
          }
        } catch (error) {
          if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
            console.error(`Errore nella lettura della cartella ${file}:`, error);
          }
        }
      }
    }
    
    return NextResponse.json({ videos: videoFolders });
  } catch (error) {
    if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
      console.error('Errore nella lettura della directory HLS:', error);
    }
    return NextResponse.json(
      { error: 'Errore nella lettura dei video' },
      { status: 500 }
    );
  }
}