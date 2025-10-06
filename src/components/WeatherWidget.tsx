'use client';

import React, { useState, useEffect } from 'react';

interface WeatherData {
  temperature: number;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
  city: string;
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async () => {
    let retries = 3;
    setLoading(true);
    
    while (retries > 0) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 secondi timeout per API esterna
        
        const response = await fetch('/api/weather', {
          signal: controller.signal,
          headers: {
            'Cache-Control': 'no-cache'
          }
        });
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        setWeather(data);
        setError(null);
        setLoading(false);
        return; // Successo, esci dalla funzione
      } catch (err) {
        retries--;
        if (retries === 0) {
          setError('Errore meteo');
          console.error('Errore nel caricamento meteo dopo 3 tentativi:', err);
          setLoading(false);
        } else {
          console.warn(`Tentativo meteo fallito, riprovo tra 3 secondi (${retries} tentativi rimasti):`, err);
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    }
  };

  useEffect(() => {
    fetchWeather();
    
    // Aggiorna ogni 5 minuti
    const interval = setInterval(fetchWeather, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-xl p-5 transition-all duration-300" 
           style={{
             background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.15) 0%, rgba(31, 41, 55, 0.95) 50%, rgba(17, 24, 39, 0.98) 100%)',
             border: '2px solid #317E2A',
             boxShadow: '0 8px 32px rgba(49, 126, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
           }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
        <div className="relative flex items-center justify-center h-20">
          <div className="text-white/80 text-sm animate-pulse">Caricamento meteo...</div>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="relative overflow-hidden rounded-xl p-5 transition-all duration-300" 
           style={{
             background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.15) 0%, rgba(31, 41, 55, 0.95) 50%, rgba(17, 24, 39, 0.98) 100%)',
             border: '2px solid #317E2A',
             boxShadow: '0 8px 32px rgba(49, 126, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
           }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
        <div className="relative flex items-center justify-center h-20">
          <div className="text-red-400 text-sm text-shadow">{error || 'Dati meteo non disponibili'}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl" 
         style={{
           background: 'linear-gradient(135deg, rgba(49, 126, 42, 0.15) 0%, rgba(31, 41, 55, 0.95) 50%, rgba(17, 24, 39, 0.98) 100%)',
           border: '2px solid #317E2A',
           boxShadow: '0 8px 32px rgba(49, 126, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
         }}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
      <h3 className="relative text-sm font-bold text-green-300 mb-4 uppercase tracking-wider flex items-center">
        <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
        Meteo - {weather.city}
      </h3>
      
      <div className="relative flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <img 
              src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
              alt={weather.description}
              className="w-14 h-14 drop-shadow-lg transition-transform duration-200 hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-full pointer-events-none"></div>
          </div>
          <div>
            <div className="text-3xl font-bold text-white text-shadow">
              {weather.temperature}°C
            </div>
            <div className="text-sm text-white/80 capitalize font-medium">
              {weather.description}
            </div>
          </div>
        </div>
      </div>
      
      <div className="relative mt-4 grid grid-cols-2 gap-3 text-xs text-white/80">
        <div className="flex justify-between items-center p-2 rounded-lg" style={{background: 'rgba(255, 255, 255, 0.05)'}}>
          <span className="font-medium">💧 Umidità:</span>
          <span className="font-bold text-blue-300">{weather.humidity}%</span>
        </div>
        <div className="flex justify-between items-center p-2 rounded-lg" style={{background: 'rgba(255, 255, 255, 0.05)'}}>
          <span className="font-medium">💨 Vento:</span>
          <span className="font-bold text-cyan-300">{weather.windSpeed} m/s</span>
        </div>
      </div>
    </div>
  );
}