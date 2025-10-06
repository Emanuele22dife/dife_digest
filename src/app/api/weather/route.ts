import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const apiKey = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key mancante' },
        { status: 500 }
      );
    }

    // Coordinate per Serravalle Pistoiese
    const lat = 43.9167;
    const lon = 10.8333;
    
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=it`,
      { next: { revalidate: 300 } } // Cache per 5 minuti
    );

    if (!response.ok) {
      throw new Error('Errore nel recupero dati meteo');
    }

    const data = await response.json();
    
    return NextResponse.json({
      temperature: Math.round(data.main.temp),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      city: data.name
    });
  } catch (error) {
    console.error('Errore API meteo:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dati meteo' },
      { status: 500 }
    );
  }
}