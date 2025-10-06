'use client';

import { useState, useEffect, useCallback } from 'react';
import VideoPlayer from '@/components/VideoPlayer';
import AutoPlayVideoPlayer from '@/components/AutoPlayVideoPlayer';
import NewsSidebar, { useNewsSidebarKeyboard } from '@/components/NewsSidebar';
import { usePostMessageNews } from '@/components/NewsProvider';
import { CompanyNews, NewsVideoMapping } from '@/types/news';
import { fetchNewsFromDatabase, convertDatabaseNewsToCompanyNews } from '@/lib/supabase';

interface Video {
  name: string;
  folder: string;
  manifestFile: string;
  url: string;
}

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  
  // State per le notizie aziendali
  const { news, startListening} = usePostMessageNews();
  const [currentNews, setCurrentNews] = useState<CompanyNews | null>(null);
  const [showNewsSidebar, setShowNewsSidebar] = useState(false);
  const [newsVideoMappings, setNewsVideoMappings] = useState<NewsVideoMapping[]>([]);
  const [dbNews, setDbNews] = useState<CompanyNews[]>([]);
  const [lastNewsStatus, setLastNewsStatus] = useState<{count: number, lastModified: string | null}>({count: 0, lastModified: null});

  const loadDatabaseNews = useCallback(async () => {
    try {
      const newsFromDb = await fetchNewsFromDatabase();
      const convertedNews = newsFromDb.map(convertDatabaseNewsToCompanyNews);
      
      setDbNews(prevDbNews => {
        // Confronta con le notizie esistenti per rilevare nuove aggiunte
        const existingIds = new Set(prevDbNews.map(n => n.id));
        const newNews = convertedNews.filter(n => !existingIds.has(n.id));
        
        if (newNews.length > 0) {
          console.log(`🆕 ${newNews.length} nuove notizie aggiunte:`, newNews.map(n => n.title));
          // Mostra notifica visiva per nuove notizie
          if (prevDbNews.length > 0) { // Solo se non è il caricamento iniziale
            console.log('✨ Nuove notizie disponibili! L\'interfaccia si aggiornerà automaticamente.');
          }
        }
        
        if (prevDbNews.length === 0) {
          console.log(`Caricate ${convertedNews.length} notizie dal database`);
        }
        
        return convertedNews;
      });
    } catch (error) {
      if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
        console.error('Errore nel caricamento notizie dal database:', error);
      }
    }
  }, []);

  useEffect(() => {
    const initializeApp = async () => {
      await fetchVideos();
      await loadDatabaseNews();
      // Inizializza lo status delle notizie
      try {
        const response = await fetch('/api/news-status');
        const status = await response.json();
        if (response.ok) {
          setLastNewsStatus({count: status.count, lastModified: status.lastModified});
        }
      } catch (error) {
        console.error('Errore nell\'inizializzazione status notizie:', error);
      }
      // Forza l'autoplay automatico al caricamento
      setTimeout(() => {
        console.log('Avvio forzato autoplay al caricamento della pagina');
        setIsAutoPlaying(true);
      }, 500);
    };
    
    initializeApp();
    // Avvia l'ascolto per le notizie dal progetto esterno
    const cleanup = startListening();
    return cleanup;
  }, []);

  // Controlla cambiamenti nel database ogni 5 secondi
  useEffect(() => {
    const checkForChanges = async () => {
      let retries = 3;
      while (retries > 0) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 secondi timeout
          
          const response = await fetch('/api/news-status', {
            signal: controller.signal,
            headers: {
              'Cache-Control': 'no-cache'
            }
          });
          clearTimeout(timeoutId);
          
          if (response.ok) {
            const status = await response.json();
            // Controlla se ci sono stati cambiamenti
            if (status.count !== lastNewsStatus.count || 
                status.lastModified !== lastNewsStatus.lastModified) {
              console.log(`🔄 Rilevati cambiamenti nel database: ${status.count} notizie (era ${lastNewsStatus.count})`);
              setLastNewsStatus({count: status.count, lastModified: status.lastModified});
              // Solo ora carica le notizie complete
              await loadDatabaseNews();
            }
            break; // Successo, esci dal loop
          } else {
            throw new Error(`HTTP ${response.status}`);
          }
        } catch (error) {
          retries--;
          if (retries === 0) {
            console.error('Errore nel controllo cambiamenti database dopo 3 tentativi:', error);
          } else {
            console.warn(`Tentativo fallito, riprovo tra 2 secondi (${retries} tentativi rimasti):`, error);
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
    };

    const interval = setInterval(checkForChanges, 5000); // 5 secondi
    return () => clearInterval(interval);
  }, [lastNewsStatus, loadDatabaseNews]);

  // Controlla cambiamenti nei video ogni 10 secondi
  useEffect(() => {
    const checkForVideoChanges = async () => {
      let retries = 3;
      while (retries > 0) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 secondi timeout
          
          const response = await fetch('/api/videos', {
            signal: controller.signal,
            headers: {
              'Cache-Control': 'no-cache'
            }
          });
          clearTimeout(timeoutId);
          
          if (response.ok) {
            const data = await response.json();
            // Controlla se il numero di video è cambiato
            if (data.videos.length !== videos.length) {
              console.log(`🎥 Rilevati cambiamenti nei video: ${data.videos.length} video (erano ${videos.length})`);
              setVideos(data.videos);
              
              // Se non c'è un video selezionato e ci sono video disponibili, seleziona il primo
              if (!selectedVideo && data.videos.length > 0) {
                setSelectedVideo(data.videos[0]);
              }
            }
            break; // Successo, esci dal loop
          } else {
            throw new Error(`HTTP ${response.status}`);
          }
        } catch (error) {
          retries--;
          if (retries === 0) {
            console.error('Errore nel controllo cambiamenti video dopo 3 tentativi:', error);
          } else {
            console.warn(`Tentativo fallito, riprovo tra 2 secondi (${retries} tentativi rimasti):`, error);
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
    };

    const videoInterval = setInterval(checkForVideoChanges, 10000); // 10 secondi
    return () => clearInterval(videoInterval);
  }, [videos.length, selectedVideo]);

  // Rimosso useEffect per autoplay - ora gestito nel caricamento iniziale

  const fetchVideos = async () => {
    try {
      const response = await fetch('/api/videos');
      const data = await response.json();
      
      if (response.ok) {
        setVideos(data.videos);
        if (data.videos.length > 0) {
          setSelectedVideo(data.videos[0]);
        }
      } else {
        setError(data.error || 'Errore nel caricamento dei video');
      }
    } catch (err) {
      setError('Errore di connessione');
      if (err && (err instanceof Error || typeof err === 'string' || (typeof err === 'object' && Object.keys(err).length > 0))) {
        console.error('Errore nel fetch dei video:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const startAutoPlay = () => {
    setIsAutoPlaying(true);
  };

  const stopAutoPlay = () => {
    setIsAutoPlaying(false);
  };

  // Funzione per creare il mapping notizie-video basato rigorosamente su ID
  const createNewsVideoMappings = (newsArray: CompanyNews[], videosArray: Video[]): NewsVideoMapping[] => {
    return newsArray.map(newsItem => {
      // Cerca SOLO video con cartella che corrisponde esattamente all'ID della notizia
      // Rimuovo i fallback per garantire mapping rigoroso ID → Cartella
      const matchingVideo = videosArray.find(video => 
        video.folder === newsItem.id || // Exact match con ID
        video.folder === `news_${newsItem.id}` // Con prefisso news_
      );
      
      return {
        news: newsItem,
        videoPath: matchingVideo ? `/api/hls/${matchingVideo.folder}/${matchingVideo.manifestFile}` : undefined,
        hasVideo: !!matchingVideo
      };
    });
  };

  // Funzione per gestire la selezione di una notizia
  const handleNewsSelect = (newsItem: CompanyNews) => {
    setCurrentNews(newsItem);
    
    // Mostra automaticamente la sidebar se la notizia ha un corpo
    setShowNewsSidebar(!!newsItem.body);
    
    // Trova il video associato alla notizia usando rigorosamente l'ID
    const mapping = newsVideoMappings.find(m => m.news.id === newsItem.id);
    if (mapping && mapping.hasVideo) {
      // Filtra i video per trovare solo quelli che corrispondono alle notizie disponibili
      const allNews = [...dbNews, ...news];
      const filteredVideos = videos.filter(video => {
        return allNews.some(newsItem => 
          video.folder === newsItem.id || // Exact match con ID
          video.folder === `news_${newsItem.id}` // Con prefisso news_
        );
      });
      
      const matchingVideo = filteredVideos.find(video => 
        video.folder === newsItem.id || // Exact match con ID
        video.folder === `news_${newsItem.id}` // Con prefisso news_
      );
      if (matchingVideo) {
        setSelectedVideo(matchingVideo);
      }
    }
  };

  // Effetto per aggiornare i mapping quando cambiano notizie o video
  useEffect(() => {
    // Combina notizie dal database e notizie esterne
    const allNews = [...dbNews, ...news];
    
    // Filtra i video per mostrare SOLO quelli che corrispondono agli ID delle notizie
    const filteredVideos = videos.filter(video => {
      return allNews.some(newsItem => 
        video.folder === newsItem.id || // Exact match con ID
        video.folder === `news_${newsItem.id}` // Con prefisso news_
      );
    });
    
    console.log(`Video filtrati: ${filteredVideos.length}/${videos.length}`);
    filteredVideos.forEach(video => {
      console.log(`- Video mantenuto: ${video.folder} (${video.name})`);
    });
    
    // Ordina le notizie: prima quelle dal DB per video_order, poi quelle esterne
    const sortedNews = allNews.sort((a, b) => {
      // Se entrambe hanno video_order, ordina per quello
      if (a.video_order !== undefined && b.video_order !== undefined) {
        return a.video_order - b.video_order;
      }
      // Le notizie dal DB (con video_order) vengono prima
      if (a.video_order !== undefined && b.video_order === undefined) {
        return -1;
      }
      if (a.video_order === undefined && b.video_order !== undefined) {
        return 1;
      }
      // Per le notizie esterne, ordina per data di creazione
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    
    // Usa i video filtrati per creare i mapping
    const mappings = createNewsVideoMappings(sortedNews, filteredVideos);
    setNewsVideoMappings(mappings);
    
    // Se non c'è una notizia corrente e ci sono notizie disponibili, seleziona la prima
    if (!currentNews && mappings.length > 0) {
      const firstNewsWithVideo = mappings.find(m => m.hasVideo);
      if (firstNewsWithVideo) {
        handleNewsSelect(firstNewsWithVideo.news);
      }
    }
    
    console.log(`Creati ${mappings.length} mapping notizia-video:`);
    mappings.forEach(mapping => {
      console.log(`- ${mapping.news.title}: ${mapping.hasVideo ? `Video trovato in ${mapping.videoPath}` : 'Nessun video'}`);
    });
  }, [dbNews, news, videos]);

  // Hook per gestire la chiusura della sidebar con ESC
  useNewsSidebarKeyboard(() => setShowNewsSidebar(false), showNewsSidebar);

  // Gestisce il cambio di video durante l'autoplay
  const handleAutoplayVideoChange = async (video: Video, newsMapping?: NewsVideoMapping) => {
    console.log(`Video cambiato: ${video.name} (cartella: ${video.folder})`);
    
    if (newsMapping) {
      setCurrentNews(newsMapping.news);
      console.log(`Notizia trovata: ${newsMapping.news.title}, ha corpo: ${!!newsMapping.news.body}`);
      
      // Apri la sidebar con animazione se la notizia ha un corpo
      if (newsMapping.news.body) {
        setShowNewsSidebar(true);
      } else {
        setShowNewsSidebar(false);
      }
    } else {
      // Se non c'è mapping, prova a cercare la notizia nel database usando il nome della cartella
      console.log(`Nessun mapping trovato per il video ${video.folder}, cerco nel database...`);
      
      const allNews = [...dbNews, ...news];
      const foundNews = allNews.find(newsItem => 
        newsItem.id === video.folder || 
        newsItem.id === video.folder.replace('news_', '')
      );
      
      if (foundNews) {
        console.log(`Notizia trovata nel database: ${foundNews.title}, ha corpo: ${!!foundNews.body}`);
        setCurrentNews(foundNews);
        setShowNewsSidebar(!!foundNews.body);
      } else {
        console.log(`Nessuna notizia trovata per la cartella ${video.folder}`);
        setShowNewsSidebar(false);
      }
    }
  };

  // Se è in modalità autoplay, mostra il player automatico con video filtrati
  if (isAutoPlaying) {
    // Filtra i video per l'autoplay per mostrare solo quelli che corrispondono alle notizie
    const allNews = [...dbNews, ...news];
    const filteredVideosForAutoplay = videos.filter(video => {
      return allNews.some(newsItem => 
        video.folder === newsItem.id || // Exact match con ID
        video.folder === `news_${newsItem.id}` // Con prefisso news_
      );
    });
    
    return (
      <div className="fixed inset-0 w-full h-screen overflow-hidden bg-black z-40">
        {/* Video Player con larghezza adattiva e responsive */}
        <div className={`transition-all duration-300 ease-in-out h-full ${
          showNewsSidebar && currentNews && currentNews.body 
            ? 'w-full lg:w-2/3' 
            : 'w-full'
        }`}>
          <AutoPlayVideoPlayer 
            videos={filteredVideosForAutoplay} 
            newsVideoMappings={newsVideoMappings}
            onExit={stopAutoPlay}
            onVideoChange={handleAutoplayVideoChange}
          />
        </div>
        
        {/* Sidebar durante l'autoplay - responsive */}
        {showNewsSidebar && currentNews && currentNews.body && (
          <div className="fixed top-0 right-0 w-full lg:w-1/3 lg:min-w-96 lg:max-w-lg h-full z-50 bg-black/20 backdrop-blur-md shadow-2xl lg:border-l-4 border-white/30 transform transition-transform duration-300 ease-in-out">
            <NewsSidebar
              news={currentNews}
              isVisible={showNewsSidebar}
              onClose={() => setShowNewsSidebar(false)}
              position="right"
            />
          </div>
        )}
        
        {/* Lista notizie in basso - overlay trasparente */}
        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-60 text-white p-4 z-10">
          <div className="flex gap-4 overflow-x-auto">
            {newsVideoMappings.length > 0 ? (
              newsVideoMappings.map((mapping) => (
                <button
                  key={mapping.news.id}
                  onClick={() => handleNewsSelect(mapping.news)}
                  className={`flex-shrink-0 p-3 rounded-lg transition-colors min-w-48 text-left ${
                    currentNews?.id === mapping.news.id
                      ? 'bg-blue-600'
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <div className="font-medium text-sm">{mapping.news.title}</div>
                  <div className="text-xs opacity-75 mt-1">
                    {mapping.hasVideo ? '🎥 Video disponibile' : '📄 Solo testo'}
                  </div>
                  {mapping.news.body && (
                    <div className="text-xs text-blue-300 mt-1">📋 Dettagli disponibili</div>
                  )}
                </button>
              ))
            ) : (
              <div className="text-gray-400 text-sm">
                Nessuna notizia caricata. Le notizie verranno fornite dal progetto esterno.
              </div>
            )}
          </div>
        </div>
        
        </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Caricamento video...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-600">Errore: {error}</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white flex overflow-hidden">
      {/* Player video a schermo intero */}
      <div className="flex-1 relative">
        {selectedVideo ? (
          <VideoPlayer
            src={`/api/hls/${selectedVideo.folder}/${selectedVideo.manifestFile}`}
            title={selectedVideo.name}
            className="w-full h-full"
          />
        ) : (
          <div className="w-full h-full bg-black flex items-center justify-center">
            <div className="text-white text-xl">
              {videos.length === 0
                ? 'Nessun video disponibile'
                : 'Seleziona una notizia per visualizzare il video associato'}
            </div>
          </div>
        )}
        
        {/* Lista notizie in basso - overlay trasparente */}
        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-60 text-white p-4 z-10">
          <div className="flex gap-4 overflow-x-auto">
            {newsVideoMappings.length > 0 ? (
              newsVideoMappings.map((mapping) => (
                <button
                  key={mapping.news.id}
                  onClick={() => handleNewsSelect(mapping.news)}
                  className={`flex-shrink-0 p-3 rounded-lg transition-colors min-w-48 text-left ${
                    currentNews?.id === mapping.news.id
                      ? 'bg-blue-600'
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <div className="font-medium text-sm">{mapping.news.title}</div>
                  <div className="text-xs opacity-75 mt-1">
                    {mapping.hasVideo ? '🎥 Video disponibile' : '📄 Solo testo'}
                  </div>
                  {mapping.news.body && (
                    <div className="text-xs text-blue-300 mt-1">📋 Dettagli disponibili</div>
                  )}
                </button>
              ))
            ) : (
              <div className="text-gray-400 text-sm">
                Nessuna notizia caricata. Le notizie verranno fornite dal progetto esterno.
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Sidebar notizie trasparente al 20% della larghezza */}
      {currentNews && (
        <div className={`w-1/5 bg-black bg-opacity-80 transition-transform duration-300 ${
          showNewsSidebar ? 'translate-x-0' : 'translate-x-full'
        }`}>
          <NewsSidebar
            news={currentNews}
            isVisible={showNewsSidebar}
            onClose={() => setShowNewsSidebar(false)}
          />
        </div>
      )}
    </div>
  );
}
