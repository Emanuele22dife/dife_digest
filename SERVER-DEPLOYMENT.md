# Guida al Deployment su Server

## Configurazione Percorsi Assoluti

Il sistema utilizza la variabile d'ambiente `HLS_DIRECTORY` per definire il percorso assoluto dei file video HLS.

### 1. Configurazione Locale (.env.local)

```bash
# Percorso per sviluppo locale
HLS_DIRECTORY=C:\Users\emanuele\Desktop\dife_digest_admin\public\hls
```

### 2. Configurazione Server (.env.local)

Modifica semplicemente il file `.env.local` esistente per il deployment:

```bash
# Per server Linux
HLS_DIRECTORY=/var/www/video-app/hls

# Per server Windows
HLS_DIRECTORY=D:\VideoApp\hls
```

## Struttura Directory Server

### Opzione 1: Server Linux
```
/var/www/video-app/
├── hls/                    # Directory video HLS
│   ├── 1/                  # Video per notizia ID 1
│   │   ├── playlist.m3u8
│   │   └── segments/
│   ├── 2/                  # Video per notizia ID 2
│   │   ├── playlist.m3u8
│   │   └── segments/
│   └── news_3/             # Video per notizia ID 3 (con prefisso)
│       ├── playlist.m3u8
│       └── segments/
└── app/                    # Applicazione Next.js
    ├── .env.production
    ├── package.json
    └── ...
```

### Opzione 2: Server Windows
```
D:\VideoApp\
├── hls\                    # Directory video HLS
│   ├── 1\                  # Video per notizia ID 1
│   │   ├── playlist.m3u8
│   │   └── segments\
│   ├── 2\                  # Video per notizia ID 2
│   │   ├── playlist.m3u8
│   │   └── segments\
│   └── news_3\             # Video per notizia ID 3 (con prefisso)
│       ├── playlist.m3u8
│       └── segments\
└── app\                    # Applicazione Next.js
    ├── .env.production
    ├── package.json
    └── ...
```

## Passi per il Deployment

### 1. Preparazione Server

```bash
# Linux
sudo mkdir -p /var/www/video-app/hls
sudo chown -R www-data:www-data /var/www/video-app/
sudo chmod -R 755 /var/www/video-app/

# Windows (PowerShell come Amministratore)
New-Item -ItemType Directory -Path "D:\VideoApp\hls" -Force
```

### 2. Trasferimento File Video

```bash
# Da locale a server Linux (via SCP)
scp -r C:\Users\emanuele\Desktop\dife_digest_admin\public\hls\* user@server:/var/www/video-app/hls/

# Da locale a server Windows (via RDP o condivisione di rete)
# Copia manualmente i file nella directory D:\VideoApp\hls\
```

### 3. Configurazione Applicazione

1. **Modifica il file .env.local sul server**:
```bash
# Aggiorna solo la variabile HLS_DIRECTORY nel file esistente
# Per Linux
HLS_DIRECTORY=/var/www/video-app/hls

# Per Windows
HLS_DIRECTORY=D:\VideoApp\hls
```

### 4. Docker Deployment

Modifica il `docker-compose.yml` per il server:

```yaml
version: '3.8'

services:
  hls-player:
    build: .
    ports:
      - "3001:3001"
    volumes:
      # Linux
      - "/var/www/video-app/hls:/app/hls_videos:ro"
      # Windows (decommentare se necessario)
      # - "D:/VideoApp/hls:/app/hls_videos:ro"
    env_file:
      - .env.local
    environment:
      - NODE_ENV=production
      - HLS_DIRECTORY=/app/hls_videos
    restart: unless-stopped
```

### 5. Verifica Configurazione

```bash
# Test API video
curl http://your-server-ip:3001/api/videos

# Verifica percorsi
docker exec -it hls-player ls -la /app/hls_videos

# Test singolo video
curl http://your-server-ip:3001/api/hls/1/playlist.m3u8
```

## Vantaggi dei Percorsi Assoluti

1. **Flessibilità**: Facile cambio di directory senza modificare codice
2. **Portabilità**: Stesso codice funziona su diversi server
3. **Sicurezza**: Controllo preciso sui percorsi accessibili
4. **Manutenzione**: Configurazione centralizzata

## Troubleshooting

### Errore "File non trovato"
```bash
# Verifica che la directory esista
ls -la /var/www/video-app/hls/

# Controlla i permessi
ls -la /var/www/video-app/

# Verifica la variabile d'ambiente
docker exec -it hls-player env | grep HLS_DIRECTORY
```

### Errore di permessi
```bash
# Linux - correggi i permessi
sudo chown -R www-data:www-data /var/www/video-app/
sudo chmod -R 755 /var/www/video-app/

# Verifica che l'utente Docker possa accedere
docker exec -it hls-player ls -la /app/hls_videos/
```

### Video non si caricano
1. Verifica che i file .m3u8 siano presenti
2. Controlla che la struttura delle cartelle sia corretta (ID notizie)
3. Testa l'API `/api/videos` per vedere se i video vengono rilevati
4. Verifica i logs Docker: `docker logs hls-player`

## Migrazione da Sviluppo a Produzione

1. **Backup dei video locali**
2. **Trasferimento su server** (SCP, FTP, etc.)
3. **Aggiornamento .env.production** con percorsi server
4. **Deploy applicazione** con Docker
5. **Test funzionalità** video
6. **Monitoraggio performance**

Questa configurazione garantisce che l'applicazione funzioni correttamente sia in locale che su server, utilizzando percorsi assoluti configurabili tramite variabili d'ambiente.