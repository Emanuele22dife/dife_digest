'use client';

import React, { useState, useEffect } from 'react';
import { CompanyNews } from '@/types/news';
import Image from 'next/image';
import WeatherWidget from './WeatherWidget';

interface NewsSidebarProps {
  news: CompanyNews;
  isVisible: boolean;
  onClose: () => void;
  position?: 'left' | 'right';
}

export default function NewsSidebar({ news, isVisible, onClose, position = 'right' }: NewsSidebarProps) {
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  // Aggiorna data e ora ogni secondo
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!isVisible) return null;

  const positionClasses = position === 'left' 
    ? 'border-r border-gray-600' 
    : 'border-l border-gray-600';

  const animationClasses = position === 'left'
    ? 'animate-slide-in-left'
    : 'animate-slide-in-right';

  const formatDateTime = (date: Date) => {
    return {
      date: date.toLocaleDateString('it-IT', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      time: date.toLocaleTimeString('it-IT', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    };
  };

  const { date, time } = formatDateTime(currentDateTime);

  return (
      <div className={`h-full text-white p-6 overflow-y-auto flex flex-col ${positionClasses}`} 
           style={{
             transform: isVisible ? 'translateX(0)' : 'translateX(100%)', 
             transition: 'transform 0.2s ease-out',
             background: 'rgba(0, 0, 0, 0.7)',
             backdropFilter: 'blur(10px)',
             WebkitBackdropFilter: 'blur(10px)',
             borderLeft: position === 'right' ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
             borderRight: position === 'left' ? '1px solid rgba(255, 255, 255, 0.1)' : 'none'
           }}>
        {/* Header con logo */}
        <div className="flex justify-end mb-6 pr-2">
          <div className="flex items-center">
            <Image
              src="/logo.png"
              alt="D Logo"
              width={32}
              height={32}
              priority
            />
          </div>
        </div>

        {/* Data e ora corrente */}
        <div className="mb-6 text-center">
          <div className="text-sm text-white/80 font-medium">
            {date}
          </div>
          <div className="text-2xl font-bold text-white font-mono tracking-wider">
            {time}
          </div>
        </div>

        {/* Titolo della notizia */}
        <div className="mb-6">
          <h2 className="text-3xl font-black text-white leading-tight tracking-tight" style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
            {news.title}
          </h2>
        </div>
      
      {/* Contenuto principale */}
      <div className="space-y-4">
        {/* Corpo della notizia */}
        {news.body && (
          <div className="relative overflow-hidden rounded-xl p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl" 
               style={{
                 background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.15) 0%, rgba(31, 41, 55, 0.95) 50%, rgba(17, 24, 39, 0.98) 100%)',
                 border: '2px solid #317E2A',
                 boxShadow: '0 8px 32px rgba(49, 126, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
            <h3 className="relative text-sm font-bold text-green-300 mb-3 uppercase tracking-wider flex items-center">
               <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
               News
             </h3>
            <div className="relative text-sm leading-relaxed text-white/95 backdrop-blur-sm">
              {news.body.split('\n').map((paragraph, index) => (
                <p key={index} className="mb-3 last:mb-0 text-shadow">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        )}
        

        
        {/* Tags se presenti */}
        {news.tags && news.tags.length > 0 && (
          <div className="relative overflow-hidden rounded-xl p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl" 
               style={{
                 background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.15) 0%, rgba(31, 41, 55, 0.95) 50%, rgba(17, 24, 39, 0.98) 100%)',
                 border: '2px solid #317E2A',
                 boxShadow: '0 8px 32px rgba(49, 126, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
            <h3 className="relative text-sm font-bold text-green-300 mb-4 uppercase tracking-wider flex items-center">
              <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
              Tags
            </h3>
            <div className="relative flex flex-wrap gap-3">
              {news.tags.map((tag, index) => (
                <span
                  key={index}
                  className="relative px-4 py-2 rounded-full text-xs font-semibold text-white transition-all duration-200 hover:scale-110 hover:shadow-lg cursor-default"
                  style={{
                    background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.8) 0%, rgba(34, 197, 94, 0.6) 100%)',
                    boxShadow: '0 4px 15px rgba(49, 126, 42, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  }}
                >
                  <span className="relative z-10">#{tag}</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent rounded-full"></div>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      
      {/* Widget Meteo fisso in basso */}
      <div className="mt-auto pt-6">
        <WeatherWidget />
      </div>
    </div>
  );
}

// Hook per gestire la chiusura con ESC
export function useNewsSidebarKeyboard(onClose: () => void, isVisible: boolean) {
  React.useEffect(() => {
    if (!isVisible) return;
    
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isVisible]);
}