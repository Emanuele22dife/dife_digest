'use client';

import { useEffect, useRef } from 'react';
import Hls from 'hls.js';

interface VideoPlayerProps {
  src: string;
  title?: string;
  className?: string;
  onVideoEnd?: () => void;
  autoplay?: boolean;
  fullscreen?: boolean;
}

export default function VideoPlayer({ 
  src, 
  title, 
  className = '', 
  onVideoEnd, 
  autoplay = false, 
  fullscreen = false
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Cleanup previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Add event listeners
    const handleVideoEnd = () => {
      if (onVideoEnd) {
        onVideoEnd();
      }
    };

    video.addEventListener('ended', handleVideoEnd);

    if (Hls.isSupported()) {
      // Configurazione HLS ottimizzata per Raspberry Pi 5
      const hls = new Hls({
        // Buffer configuration aumentato per compensare hardware più lento
        maxBufferLength: 60, // Buffer massimo aumentato a 60 secondi
        maxMaxBufferLength: 120, // Buffer massimo assoluto aumentato
        maxBufferSize: 120 * 1000 * 1000, // 120MB buffer size per maggiore stabilità
        maxBufferHole: 1.0, // Tolleranza maggiore per buchi nel buffer
        
        // Configurazioni conservative per qualità adattiva su hardware lento
        abrEwmaFastLive: 5.0, // Meno reattivo per evitare cambi frequenti
        abrEwmaSlowLive: 15.0,
        abrEwmaFastVoD: 5.0, // Meno reattivo per video on demand
        abrEwmaSlowVoD: 15.0,
        abrEwmaDefaultEstimate: 300000, // Stima iniziale più conservativa (300kbps)
        abrBandWidthFactor: 0.7, // Fattore conservativo per selezione qualità
        abrBandWidthUpFactor: 0.6, // Più conservativo nell'aumentare qualità
        
        // Ottimizzazioni per startup su hardware lento
         startLevel: 0, // Inizia sempre dalla qualità più bassa
         capLevelToPlayerSize: true, // Limita qualità alla dimensione player
        
        // Configurazioni di rete con timeout più lunghi
        manifestLoadingTimeOut: 15000, // Timeout aumentato
        manifestLoadingMaxRetry: 5,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: 6,
        fragLoadingTimeOut: 30000, // Timeout frammenti aumentato
        fragLoadingMaxRetry: 8,
        
        // Ottimizzazioni specifiche per performance su ARM
        enableWorker: true, // Usa Web Workers se disponibili
        lowLatencyMode: false, // Disabilita per VoD per migliore buffering
        backBufferLength: 30, // Mantieni 30s di buffer precedente
        
        // Configurazioni aggiuntive per stabilità
         nudgeOffset: 0.1, // Offset per correzioni temporali
         nudgeMaxRetry: 5, // Tentativi massimi per correzioni
      });
      
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      
      // Event listeners ottimizzati con logging per Raspberry Pi
      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        console.log('HLS Manifest parsed - Levels:', data.levels.length, 'Qualities:', data.levels.map(l => `${l.height}p@${Math.round(l.bitrate/1000)}kbps`));
        // Gestione dell'autoplay - ora gestito dagli attributi HTML
        if (autoplay) {
          // Tentativo aggiuntivo di play per sicurezza
          setTimeout(() => {
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise.then(() => {
                console.log('Video autoplay started successfully');
              }).catch(error => {
                console.log('Autoplay handled by HTML attributes:', error);
              });
            }
          }, 100);
        }
      });
      
      // Monitoring del buffer per debug su Raspberry Pi
      hls.on(Hls.Events.BUFFER_APPENDED, (event, data) => {
        if (video.buffered.length > 0) {
          const bufferEnd = video.buffered.end(video.buffered.length - 1);
          const currentTime = video.currentTime;
          const bufferAhead = bufferEnd - currentTime;
          console.log(`Buffer status: ${bufferAhead.toFixed(1)}s ahead, Quality: Level ${hls.currentLevel}`);
        }
      });
      
      // Gestione errori migliorata con recovery
      hls.on(Hls.Events.ERROR, (event, data) => {
        // Log solo errori fatali che richiedono attenzione
        if (data && data.fatal) {
          console.error('HLS Fatal Error:', {
            type: data.type,
            details: data.details,
            reason: data.reason,
            fatal: data.fatal
          });
        }
        
        if (data && data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log('Tentativo di recovery da errore di rete...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log('Tentativo di recovery da errore media...');
              hls.recoverMediaError();
              break;
            default:
              console.log('Errore fatale, ricarico HLS...');
              hls.destroy();
              // Ricrea istanza HLS dopo errore fatale con configurazioni ottimizzate
              setTimeout(() => {
                if (videoRef.current) {
                  const newHls = new Hls({
                    // Stesse configurazioni ottimizzate per il recovery
                    maxBufferLength: 60,
                    maxMaxBufferLength: 120,
                    maxBufferSize: 120 * 1000 * 1000,
                    maxBufferHole: 1.0,
                    abrEwmaDefaultEstimate: 300000,
                    startLevel: 0,
                    fragLoadingTimeOut: 30000,
                    fragLoadingMaxRetry: 8,
                    enableWorker: true,
                    lowLatencyMode: false
                  });
                  hlsRef.current = newHls;
                  newHls.loadSource(src);
                  newHls.attachMedia(videoRef.current);
                }
              }, 2000); // Timeout aumentato per Raspberry Pi
              break;
          }
        }
      });
      
      // Monitoring della qualità per debug
      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
        console.log('Quality switched to level:', data.level);
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      video.src = src;
    } else {
      console.error('HLS not supported in this browser');
    }

    return () => {
      video.removeEventListener('ended', handleVideoEnd);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, onVideoEnd, autoplay]);



  // Handle fullscreen
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (fullscreen) {
      // Only request fullscreen if not already in fullscreen and user has interacted
      if (container.requestFullscreen && !document.fullscreenElement) {
        container.requestFullscreen().catch((error) => {
          console.warn('Fullscreen request failed:', error);
          // Fallback: just use CSS fullscreen styling
        });
      }
    }
  }, [fullscreen]);

  return (
    <div 
      ref={containerRef}
      className={`video-player ${className} ${fullscreen ? 'fixed inset-0 z-50 bg-black flex items-center justify-center' : ''}`}
      style={{
        // Transizione fluida per evitare residui visivi
        transition: 'all 0.3s ease-in-out',
        backgroundColor: '#000'
      }}
    >
      <video
        ref={videoRef}
        className={fullscreen ? 'w-full h-full object-contain' : 'w-full h-full object-cover'}
        preload="metadata" // Cambiato da 'auto' per ridurre carico iniziale
        playsInline
        crossOrigin="anonymous"
        autoPlay={autoplay}
        muted={autoplay}
        // Configurazioni ottimizzate per Raspberry Pi
        controls={false} // Disabilita controlli nativi per performance
        disablePictureInPicture={true} // Disabilita PiP per performance
        style={{
          // Ottimizzazioni CSS per performance su ARM
          willChange: 'auto', // Meno aggressivo per hardware lento
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
          // Hardware acceleration ottimizzata
          WebkitTransform: 'translateZ(0)',
          WebkitBackfaceVisibility: 'hidden',
          // Previene ridimensionamenti durante transizioni
          minHeight: '100%',
          maxHeight: '100%',
          // Ottimizzazioni rendering per ARM
           imageRendering: 'auto'
        }}
      >
        Il tuo browser non supporta la riproduzione video.
      </video>
    </div>
  );
}