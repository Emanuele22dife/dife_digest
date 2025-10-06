# HLS Player - Deployment Docker

Questo progetto include la configurazione Docker per deployare il lettore HLS su qualsiasi sistema, incluso Raspberry Pi.

## 🚀 Quick Start

### Opzione 1: Docker Compose (Raccomandato)

```bash
# Clona o copia il progetto sul tuo Raspberry Pi
# Assicurati che la cartella dei video HLS sia accessibile

# Avvia l'applicazione
docker-compose up -d
```

### Opzione 2: Docker Build Manuale

```bash
# Build dell'immagine
docker build -t hls-player .

# Run del container
docker run -d \
  -p 3000:3000 \
  -v "/path/to/your/hls/videos:/app/hls_videos:ro" \
  -e HLS_DIRECTORY=/app/hls_videos \
  --name hls-player \
  hls-player
```

## 🔧 Configurazione

### Variabili d'Ambiente

- `HLS_DIRECTORY`: Percorso alla cartella contenente i video HLS (default: percorso Windows originale)
- `NODE_ENV`: Ambiente di esecuzione (production/development)

### Volumi

Il container monta la cartella dei video HLS come volume read-only per sicurezza:

```yaml
volumes:
  - "/path/to/your/hls/videos:/app/hls_videos:ro"
```

## 🍓 Raspberry Pi - Istruzioni Specifiche

### Prerequisiti

```bash
# Installa Docker su Raspberry Pi
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Installa Docker Compose
sudo apt-get install docker-compose-plugin
```

### Ottimizzazioni per Raspberry Pi

Il `docker-compose.yml` include già ottimizzazioni per Raspberry Pi:

- Limiti di memoria: 512MB max, 256MB riservati
- Immagine Node.js Alpine (più leggera)
- Restart automatico

### Performance Testing

Per confrontare le performance con il player MP4 precedente:

1. **Tempo di avvio**: Misura quanto tempo impiega il primo video a iniziare
2. **Uso CPU**: Monitora con `htop` durante la riproduzione
3. **Uso memoria**: Controlla il consumo RAM
4. **Fluidità**: Testa seek, pause/play, cambio video

```bash
# Monitora le risorse del container
docker stats hls-player

# Logs del container
docker logs -f hls-player
```

## 🌐 Accesso

Dopo l'avvio, l'applicazione sarà disponibile su:

- **Locale**: http://localhost:3000
- **Rete**: http://[IP_RASPBERRY]:3000

## 🔍 Troubleshooting

### Container non si avvia

```bash
# Controlla i logs
docker logs hls-player

# Verifica che la cartella HLS sia montata correttamente
docker exec -it hls-player ls -la /app/hls_videos
```

### Video non vengono caricati

1. Verifica che i file .m3u8 siano nella cartella montata
2. Controlla i permessi della cartella (deve essere leggibile)
3. Verifica i logs dell'API: `docker logs hls-player | grep "API"`

### Performance su Raspberry Pi

Se le performance sono lente:

1. **Riduci la qualità HLS**: Usa segmenti più piccoli o bitrate più bassi
2. **Ottimizza la rete**: Usa cavo Ethernet invece di WiFi
3. **Monitora la temperatura**: `vcgencmd measure_temp`
4. **Aumenta la memoria GPU**: Aggiungi `gpu_mem=128` in `/boot/config.txt`

## 📊 Vantaggi HLS vs MP4 su Raspberry Pi

### HLS (Questo progetto)
- ✅ Avvio immediato (2-5 secondi)
- ✅ Uso memoria costante
- ✅ Seek veloce
- ✅ Adattamento automatico qualità
- ✅ Meno stress su CPU/GPU

### MP4 Tradizionale
- ❌ Tempo di caricamento lungo
- ❌ Uso memoria crescente
- ❌ Seek lento su file grandi
- ❌ Qualità fissa
- ❌ Maggiore carico sistema

## 🚀 Deploy su Raspberry Pi

```bash
# 1. Copia i file sul Raspberry Pi
scp -r hls-player/ pi@raspberry-ip:/home/pi/

# 2. SSH sul Raspberry Pi
ssh pi@raspberry-ip

# 3. Naviga nella cartella
cd /home/pi/hls-player

# 4. Modifica il docker-compose.yml con il percorso corretto dei video
nano docker-compose.yml

# 5. Avvia l'applicazione
docker-compose up -d

# 6. Verifica che funzioni
curl http://localhost:3000/api/videos
```

Ora puoi confrontare direttamente le performance del lettore HLS con il tuo player MP4 precedente! 🎬