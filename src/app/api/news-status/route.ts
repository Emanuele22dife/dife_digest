import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key-here';
const supabase = createClient(supabaseUrl, supabaseKey, {
  db: { schema: 'digest' }
});

export async function GET() {
  try {
    // Ottieni solo il conteggio e l'ultimo timestamp di modifica
    const { data, error } = await supabase
      .from('notizie')
      .select('id, created_at, updated_at')
      .order('updated_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Errore nel recupero status notizie:', error);
      return Response.json({ error: 'Errore nel recupero status notizie' }, { status: 500 });
    }

    // Ottieni il conteggio totale
    const { count, error: countError } = await supabase
      .from('notizie')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('Errore nel conteggio notizie:', countError);
      return Response.json({ error: 'Errore nel conteggio notizie' }, { status: 500 });
    }

    const lastModified = data && data.length > 0 ? data[0].updated_at || data[0].created_at : null;

    return Response.json({
      count: count || 0,
      lastModified,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Errore nel recupero status notizie:', error);
    return Response.json({ error: 'Errore interno del server' }, { status: 500 });
  }
}