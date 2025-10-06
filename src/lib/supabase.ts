import { createClient } from '@supabase/supabase-js';
import type { CompanyNews } from '@/types/news';

// Sostituisci con i tuoi dati di connessione al database locale
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key-here';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  db: { schema: 'digest' }
});

// Interfaccia per la tabella notizie del database
export interface DatabaseNews {
  id: number;
  titolo: string;
  corpo_notizia?: string;
  video_order: number;
  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
}

// Funzione per recuperare tutte le notizie ordinate per video_order
export async function fetchNewsFromDatabase(): Promise<DatabaseNews[]> {
  try {
    const { data, error } = await supabase
      .from('notizie')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
        console.error('Errore nel recupero notizie dal database:', error);
      }
      return [];
    }

    return data || [];
  } catch (error) {
    if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
      console.error('Errore nel recupero notizie dal database:', error);
    }
    return [];
  }
}

// Funzione per recuperare una notizia specifica per ID
export async function fetchNewsByID(id: number): Promise<DatabaseNews | null> {
  try {
    const { data, error } = await supabase
      .from('notizie')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
        console.error(`Errore nel recupero notizia ID ${id}:`, error);
      }
      return null;
    }

    return data;
  } catch (error) {
    if (error && (error instanceof Error || typeof error === 'string' || (typeof error === 'object' && Object.keys(error).length > 0))) {
      console.error(`Errore nel recupero notizia ID ${id}:`, error);
    }
    return null;
  }
}

// Funzione per convertire DatabaseNews in CompanyNews
export function convertDatabaseNewsToCompanyNews(dbNews: DatabaseNews): CompanyNews {
  return {
    id: dbNews.id.toString(),
    title: dbNews.titolo || '',
    body: dbNews.corpo_notizia || '',
    created_at: dbNews.created_at || new Date().toISOString(),
    video_order: dbNews.video_order || 0
  };
}

export default supabase;