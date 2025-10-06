'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { CompanyNews } from '@/types/news';
import { fetchNewsFromDatabase, convertDatabaseNewsToCompanyNews, DatabaseNews } from '../lib/supabase';

// Tipi per la comunicazione via postMessage rimossi - utilizzare quelli esportati alla fine del file

interface NewsContextType {
  news: CompanyNews[];
  setNews: (news: CompanyNews[]) => void;
  addNews: (news: CompanyNews) => void;
  updateNews: (id: string, updates: Partial<CompanyNews>) => void;
  removeNews: (id: string) => void;
  isLoading: boolean;
  error: string | null;
  loadNewsFromDatabase: () => Promise<void>;
  currentVideoId: string | null;
  setCurrentVideoId: (id: string | null) => void;
}

const NewsContext = createContext<NewsContextType | undefined>(undefined);

interface NewsProviderProps {
  children: ReactNode;
  initialNews?: CompanyNews[];
  externalNewsSource?: () => Promise<CompanyNews[]>;
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

export function NewsProvider({ 
  children, 
  initialNews = [], 
  externalNewsSource,
  autoRefresh = false,
  refreshInterval = 30000 // 30 secondi default
}: NewsProviderProps) {
  const [news, setNewsState] = useState<CompanyNews[]>(initialNews);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);

  // Funzione per caricare notizie da fonte esterna
  const loadExternalNews = useCallback(async () => {
    if (!externalNewsSource) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const externalNews = await externalNewsSource();
      setNewsState(externalNews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nel caricamento delle notizie');
      if (err && (err instanceof Error || typeof err === 'string' || (typeof err === 'object' && Object.keys(err).length > 0))) {
        console.error('Errore nel caricamento notizie esterne:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [externalNewsSource]);

  // Caricamento iniziale
  useEffect(() => {
    if (externalNewsSource) {
      loadExternalNews();
    }
  }, [externalNewsSource, loadExternalNews]);

  // Auto-refresh se abilitato
  useEffect(() => {
    if (!autoRefresh || !externalNewsSource) return;
    
    const interval = setInterval(loadExternalNews, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, externalNewsSource, loadExternalNews]);

  // Funzioni per gestire le notizie
  const setNews = (newNews: CompanyNews[]) => {
    setNewsState(newNews);
  };

  const addNews = (newNews: CompanyNews) => {
    setNewsState(prev => {
      // Evita duplicati basati sull'ID
      const exists = prev.some(n => n.id === newNews.id);
      if (exists) {
        return prev.map(n => n.id === newNews.id ? newNews : n);
      }
      return [...prev, newNews];
    });
  };

  const updateNews = (id: string, updates: Partial<CompanyNews>) => {
    setNewsState(prev => 
      prev.map(n => 
        n.id === id ? { ...n, ...updates } : n
      )
    );
  };

  const removeNews = (id: string) => {
    setNewsState(prev => prev.filter(n => n.id !== id));
  };

  const loadNewsFromDatabase = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const dbNews = await fetchNewsFromDatabase();
      const convertedNews = dbNews.map(convertDatabaseNewsToCompanyNews);
      
      setNewsState(convertedNews);
      console.log(`Caricate ${convertedNews.length} notizie dal database`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Errore nel caricamento notizie';
      setError(errorMessage);
      if (err && (err instanceof Error || typeof err === 'string' || (typeof err === 'object' && Object.keys(err).length > 0))) {
        console.error('Errore nel caricamento notizie dal database:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const contextValue: NewsContextType = {
    news,
    setNews,
    addNews,
    updateNews,
    removeNews,
    isLoading,
    error,
    loadNewsFromDatabase,
    currentVideoId,
    setCurrentVideoId
  };

  return (
    <NewsContext.Provider value={contextValue}>
      {children}
    </NewsContext.Provider>
  );
}

// Hook per utilizzare il context
export function useNews() {
  const context = useContext(NewsContext);
  if (context === undefined) {
    throw new Error('useNews deve essere utilizzato all\'interno di un NewsProvider');
  }
  return context;
}

// Hook per ricevere notizie tramite props (alternativa al context)
export function useExternalNews(newsData?: CompanyNews[]) {
  const [news, setNews] = useState<CompanyNews[]>(newsData || []);
  
  useEffect(() => {
    if (newsData) {
      setNews(newsData);
    }
  }, [newsData]);
  
  return { news, setNews };
}

// Componente per ricevere notizie tramite postMessage (per comunicazione tra progetti)
export function usePostMessageNews() {
  const [news, setNews] = useState<CompanyNews[]>([]);
  const [isListening, setIsListening] = useState(false);
  
  const startListening = () => {
    if (isListening) return;
    
    const handleMessage = (event: MessageEvent) => {
      // Verifica l'origine del messaggio per sicurezza
      // In produzione, sostituire con l'origine effettiva del progetto esterno
      if (event.origin !== window.location.origin && 
          !event.origin.includes('localhost')) {
        return;
      }
      
      if (event.data.type === 'COMPANY_NEWS_UPDATE') {
        const newsData = event.data.payload as CompanyNews[];
        setNews(newsData);
      } else if (event.data.type === 'COMPANY_NEWS_ADD') {
        const newNews = event.data.payload as CompanyNews;
        setNews(prev => {
          const exists = prev.some(n => n.id === newNews.id);
          if (exists) {
            return prev.map(n => n.id === newNews.id ? newNews : n);
          }
          return [...prev, newNews];
        });
      }
    };
    
    window.addEventListener('message', handleMessage);
    setIsListening(true);
    
    // Cleanup function
    return () => {
      window.removeEventListener('message', handleMessage);
      setIsListening(false);
    };
  };
  
  const stopListening = () => {
    setIsListening(false);
  };
  
  return {
    news,
    startListening,
    stopListening,
    isListening
  };
}

// Tipi per la comunicazione postMessage
export interface NewsMessage {
  type: 'COMPANY_NEWS_UPDATE' | 'COMPANY_NEWS_ADD' | 'COMPANY_NEWS_REMOVE';
  payload: CompanyNews[] | CompanyNews | string; // string per l'ID nel caso di rimozione
}

// Funzione helper per inviare notizie via postMessage (da utilizzare nel progetto esterno)
export function sendNewsToPlayer(news: CompanyNews[], targetOrigin: string = '*') {
  const message: NewsMessage = {
    type: 'COMPANY_NEWS_UPDATE',
    payload: news
  };
  
  window.postMessage(message, targetOrigin);
}

export function addNewsToPlayer(news: CompanyNews, targetOrigin: string = '*') {
  const message: NewsMessage = {
    type: 'COMPANY_NEWS_ADD',
    payload: news
  };
  
  window.postMessage(message, targetOrigin);
}