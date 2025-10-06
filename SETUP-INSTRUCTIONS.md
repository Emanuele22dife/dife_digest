# 🐳 Setup Docker per HLS Player

## Prerequisiti

### Su Windows
1. **Installa Docker Desktop**: https://www.docker.com/products/docker-desktop/
2. **Avvia Docker Desktop** e attendi che sia completamente caricato
3. Verifica l'installazione: `docker --version`

### Su Raspberry Pi
```bash
# Installa Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Riavvia o fai logout/login
sudo reboot

# Verifica installazione
docker --version
```

## 🚀 Build e Deploy

### Metodo 1: Script Automatico (Windows)
```powershell
# Esegui lo script PowerShell
.\build-docker.ps1
```

### Metodo 2: Script Automatico (Linux/Mac/Raspberry Pi)
```bash
# Rendi eseguibile lo script
chmod +x build-docker.sh

# Esegui lo script
./build-docker.sh
```

### Metodo 3: Comandi Manuali

#### Build dell'immagine
```bash
docker build -t hls-player .
```

#### Avvio con Docker Compose
```bash
# IMPORTANTE: Prima modifica il docker-compose.yml
# Cambia il percorso del volume con quello corretto per il tuo sistema

docker-compose up -d
```

#### Avvio manuale
```bash
docker run -d \
  -p 3000:3000 \
  -v "/path/to/your/hls/videos:/app/hls_videos:ro" \
  -e HLS_DIRECTORY=/app/hls_videos \
  --name hls-player \
  hls-player
```

## 🔧 Configurazione Percorsi

### Windows
Modifica il `docker-compose.yml`:
```yaml
volumes:
  - "C:/Users/emanuele/Desktop/dife_digest_admin/public/hls:/app/hls_videos:ro"
```

### Linux/Raspberry Pi
Modifica il `docker-compose.yml`:
```yaml
volumes:
  - "/home/pi/videos/hls:/app/hls_videos:ro"
```

## 🍓 Deploy su Raspberry Pi

### 1. Trasferimento Files
```bash
# Da Windows/Mac verso Raspberry Pi
scp -r . pi@[IP_RASPBERRY]:/home/pi/hls-player/
```

### 2. Build su Raspberry Pi
```bash
# SSH sul Raspberry Pi
ssh pi@[IP_RASPBERRY]

# Naviga nella cartella
cd /home/pi/hls-player

# Modifica il percorso dei video nel docker-compose.yml
nano docker-compose.yml

# Build e avvio
docker-compose up -d
```

### 3. Verifica Funzionamento
```bash
# Controlla che il container sia in esecuzione
docker ps

# Verifica i logs
docker logs hls-player

# Testa l'API
curl http://localhost:3000/api/videos

# Accedi dall'esterno
# http://[IP_RASPBERRY]:3000
```

## 📊 Monitoraggio Performance

### Comandi Utili
```bash
# Statistiche in tempo reale
docker stats hls-player

# Logs in tempo reale
docker logs -f hls-player

# Informazioni container
docker inspect hls-player

# Uso risorse sistema (Raspberry Pi)
htop
vcgencmd measure_temp
vcgencmd get_mem arm && vcgencmd get_mem gpu
```

### Benchmark HLS vs MP4
Per confrontare le performance:

1. **Tempo di caricamento iniziale**
2. **Uso CPU durante riproduzione**
3. **Uso memoria RAM**
4. **Fluidità seek/navigazione**
5. **Temperatura sistema**

## 🔍 Troubleshooting

### Docker non si avvia
- **Windows**: Verifica che Docker Desktop sia avviato
- **Linux**: `sudo systemctl start docker`

### Container non trova i video
```bash
# Verifica il mount del volume
docker exec -it hls-player ls -la /app/hls_videos

# Controlla i permessi
ls -la /path/to/your/hls/videos
```

### Performance lente su Raspberry Pi
1. **Aumenta memoria GPU**: Aggiungi `gpu_mem=128` in `/boot/config.txt`
2. **Usa cavo Ethernet** invece di WiFi
3. **Verifica temperatura**: `vcgencmd measure_temp`
4. **Riduci qualità video** se necessario

## 🎯 Test di Performance

Una volta avviato, testa:

✅ **Avvio rapido**: Il primo video dovrebbe iniziare in 2-5 secondi  
✅ **Seek fluido**: Saltare avanti/indietro dovrebbe essere immediato  
✅ **Cambio video**: Passare da un video all'altro dovrebbe essere veloce  
✅ **Uso memoria**: Dovrebbe rimanere costante durante la riproduzione  
✅ **CPU bassa**: Meno del 50% su Raspberry Pi 4  

Confrontalo con il tuo player MP4 precedente! 🚀