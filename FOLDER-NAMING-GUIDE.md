# Guida al Naming delle Cartelle Video

## Nuova Logica Basata su ID Notizie

A partire da questa versione, il sistema utilizza gli **ID delle notizie** dal database per mappare i video alle notizie, invece dei titoli.

### Schema Database

La tabella `notizie` deve avere la seguente struttura:

```sql
CREATE TABLE notizie (
  id SERIAL PRIMARY KEY,
  titolo VARCHAR(255) NOT NULL,
  corpo_notizia TEXT,
  video_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);
```

### Naming delle Cartelle Video

Le cartelle contenenti i file video HLS devono essere nominate secondo una delle seguenti convenzioni:

#### Opzione 1: ID Diretto (Raccomandato)
```
public/videos/
├── 1/           # ID notizia = 1
│   ├── playlist.m3u8
│   └── segments/
├── 2/           # ID notizia = 2
│   ├── playlist.m3u8
│   └── segments/
└── 15/          # ID notizia = 15
    ├── playlist.m3u8
    └── segments/
```

#### Opzione 2: Con Prefisso
```
public/videos/
├── news_1/      # ID notizia = 1
│   ├── playlist.m3u8
│   └── segments/
├── news_2/      # ID notizia = 2
│   ├── playlist.m3u8
│   └── segments/
└── news_15/     # ID notizia = 15
    ├── playlist.m3u8
    └── segments/
```

#### Fallback: Nome Titolo (Compatibilità)
```
public/videos/
├── breaking-news/     # Titolo notizia (fallback)
│   ├── playlist.m3u8
│   └── segments/
```

### Logica di Matching

Il sistema cerca i video in questo ordine di priorità:

1. **Exact Match ID**: `video.folder === newsItem.id`
2. **Prefixed ID**: `video.folder === 'news_' + newsItem.id`
3. **Fallback Titolo**: `video.name.toLowerCase() === newsItem.title.toLowerCase()`

### Ordinamento Video

I video vengono ordinati secondo il campo `video_order` del database:

- **Notizie dal Database**: Ordinate per `video_order` (ASC)
- **Notizie Esterne**: Ordinate per `created_at` (DESC)
- **Priorità**: Notizie DB sempre prima di quelle esterne

### Esempio Pratico

**Database:**
```sql
INSERT INTO notizie (id, titolo, corpo_notizia, video_order) VALUES
(1, 'Lancio Nuovo Prodotto', 'Dettagli del lancio...', 1),
(2, 'Risultati Trimestrali', 'I risultati del Q3...', 2),
(3, 'Nuova Partnership', 'Annuncio partnership...', 3);
```

**Struttura Cartelle:**
```
public/videos/
├── 1/                    # Lancio Nuovo Prodotto (video_order: 1)
│   └── playlist.m3u8
├── 2/                    # Risultati Trimestrali (video_order: 2)
│   └── playlist.m3u8
└── 3/                    # Nuova Partnership (video_order: 3)
    └── playlist.m3u8
```

### Vantaggi della Nuova Logica

1. **Univocità**: Gli ID sono sempre unici, evitando conflitti
2. **Semplicità**: Mapping diretto ID → Cartella
3. **Ordinamento**: Controllo preciso dell'ordine di riproduzione
4. **Scalabilità**: Facile aggiunta di nuove notizie
5. **Manutenibilità**: Nomi cartelle stabili anche se cambia il titolo

### Migrazione da Titoli a ID

Per migrare cartelle esistenti:

1. Identifica l'ID della notizia nel database
2. Rinomina la cartella dal titolo all'ID
3. Verifica che il mapping funzioni correttamente

**Esempio:**
```bash
# Prima (titolo)
mv "public/videos/lancio-nuovo-prodotto" "public/videos/1"

# Dopo (ID)
# La cartella "1" corrisponde alla notizia con ID=1
```