'use client';

import { useState, useEffect } from 'react';
import VideoPlayer from './VideoPlayer';

interface Video {
  name: string;
  folder: string;
  manifestFile: string;
  url: string;
}

interface NewsVideoMapping {
  news: {
    id: string;
    title: string;
    body?: string;
    created_at: string;
    video_order?: number;
  };
  videoPath?: string;
  hasVideo: boolean;
}

interface AutoPlayVideoPlayerProps {
  videos: Video[];
  newsVideoMappings?: NewsVideoMapping[];
  onExit?: () => void;
  onVideoChange?: (video: Video, newsMapping?: NewsVideoMapping) => void;
}

export default function AutoPlayVideoPlayer({ videos, newsVideoMappings, onExit, onVideoChange }: AutoPlayVideoPlayerProps) {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);



  // Crea un array ordinato di video basato su video_order dal database
  const getOrderedVideos = () => {
    if (!newsVideoMappings || newsVideoMappings.length === 0) {
      return videos; // Fallback all'ordine originale se non ci sono mappings
    }
    
    // Crea una mappa dei video per folder/id
    const videoMap = new Map();
    videos.forEach(video => {
      videoMap.set(video.folder, video);
    });
    
    // Ordina le notizie per video_order e crea l'array di video ordinato
    const orderedMappings = newsVideoMappings
      .filter(mapping => mapping.hasVideo && mapping.news.video_order !== undefined)
      .sort((a, b) => (a.news.video_order || 0) - (b.news.video_order || 0));
    
    const orderedVideos = orderedMappings
      .map(mapping => {
        const videoKey = mapping.news.id;
        return videoMap.get(videoKey) || videoMap.get(`news_${videoKey}`);
      })
      .filter(video => video !== undefined);
    
    return orderedVideos.length > 0 ? orderedVideos : videos;
  };
  
  const orderedVideos = getOrderedVideos();

  // Reset dell'indice se è fuori range
  useEffect(() => {
    if (orderedVideos.length > 0 && currentVideoIndex >= orderedVideos.length) {
      setCurrentVideoIndex(0);
    }
  }, [orderedVideos.length, currentVideoIndex]);

  // Notifica il cambio di video al componente principale
  useEffect(() => {
    if (orderedVideos.length > 0 && onVideoChange) {
      const currentVideo = orderedVideos[currentVideoIndex];
      // Trova il mapping corrispondente al video corrente
      const newsMapping = newsVideoMappings?.find(mapping => {
        if (!mapping.hasVideo) return false;
        return currentVideo.folder === mapping.news.id || 
               currentVideo.folder === `news_${mapping.news.id}`;
      });
      
      onVideoChange(currentVideo, newsMapping);
    }
  }, [currentVideoIndex, orderedVideos, newsVideoMappings, onVideoChange]);



  const handleVideoEnd = () => {
    // Avanza automaticamente al video successivo
    if (orderedVideos.length > 0) {
      setCurrentVideoIndex(prev => (prev + 1) % orderedVideos.length);
    }
  };

  const handleFullscreenToggle = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreenActive(true);
      }).catch((error) => {
        console.warn('Fullscreen request failed:', error);
        // Fallback: use CSS fullscreen
        setIsFullscreenActive(true);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreenActive(false);
      }).catch(() => {
        setIsFullscreenActive(false);
      });
    }
  };

  const handleKeyPress = (event: KeyboardEvent) => {
    switch (event.key) {
      case 'Escape':
        if (document.fullscreenElement) {
          document.exitFullscreen();
          setIsFullscreenActive(false);
        }
        break;
      case 'ArrowRight':
        // Video successivo (circolare)
        if (orderedVideos.length > 0) {
          setCurrentVideoIndex(prev => (prev + 1) % orderedVideos.length);
        }
        break;
      case 'ArrowLeft':
        // Video precedente (circolare)
        if (orderedVideos.length > 0) {
          setCurrentVideoIndex(prev => prev === 0 ? orderedVideos.length - 1 : prev - 1);
        }
        break;
      case ' ':
        // Pausa/Play (gestito dal player video nativo)
        event.preventDefault();
        break;
      case 'f':
      case 'F':
        // Toggle fullscreen
        handleFullscreenToggle();
        break;
    }
  };

  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [currentVideoIndex, onExit]);

  if (orderedVideos.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-2xl mb-4">Nessun video disponibile</h2>
          <button 
            onClick={onExit}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Torna alla lista
          </button>
        </div>
      </div>
    );
  }

  const currentVideo = orderedVideos[currentVideoIndex];

  // Controllo aggiuntivo per assicurarsi che currentVideo esista
  if (!currentVideo) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-2xl mb-4">Video non trovato</h2>
          <button 
            onClick={onExit}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Torna alla lista
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Video Player con transizione fluida */}
      <div className="w-full h-full transition-opacity duration-500 ease-in-out">
        <VideoPlayer
          src={`/api/hls/${currentVideo.folder}/${currentVideo.manifestFile}`}
          onVideoEnd={handleVideoEnd}
          autoplay={true}
          fullscreen={false}
          className="w-full h-full"

        />
      </div>
    </div>
  );
}