# Script PowerShell per build Docker HLS Player

Write-Host "🐳 Building HLS Player Docker Image..." -ForegroundColor Cyan

# Nome dell'immagine
$ImageName = "hls-player"
$Tag = "latest"

# Build per architettura corrente
Write-Host "📦 Building for current architecture..." -ForegroundColor Yellow
docker build -t "${ImageName}:${Tag}" .

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Build completata con successo!" -ForegroundColor Green
    Write-Host "📋 Immagine creata: ${ImageName}:${Tag}" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "🚀 Per avviare il container:" -ForegroundColor Cyan
    Write-Host "   docker-compose up -d" -ForegroundColor White
    Write-Host ""
    Write-Host "🔍 Per vedere i logs:" -ForegroundColor Cyan
    Write-Host "   docker logs -f hls-player" -ForegroundColor White
    Write-Host ""
    Write-Host "📊 Per monitorare le risorse:" -ForegroundColor Cyan
    Write-Host "   docker stats hls-player" -ForegroundColor White
    Write-Host ""
    Write-Host "🌐 L'applicazione sarà disponibile su: http://localhost:3000" -ForegroundColor Cyan
} else {
    Write-Host "❌ Errore durante la build!" -ForegroundColor Red
    exit 1
}

# Opzionale: Build multi-architettura per Raspberry Pi
$response = Read-Host "🍓 Vuoi creare anche la build per Raspberry Pi (ARM)? (y/n)"
if ($response -match '^[Yy]$') {
    Write-Host "🔧 Configurando buildx per multi-architettura..." -ForegroundColor Yellow
    
    # Crea builder multi-architettura se non esiste
    docker buildx create --name multiarch --use 2>$null
    if ($LASTEXITCODE -ne 0) {
        docker buildx use multiarch
    }
    
    Write-Host "📦 Building per ARM64 (Raspberry Pi 4)..." -ForegroundColor Yellow
    docker buildx build --platform linux/arm64 -t "${ImageName}:arm64" --load .
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Build ARM64 completata!" -ForegroundColor Green
        Write-Host "💾 Per salvare l'immagine ARM64:" -ForegroundColor Cyan
        Write-Host "   docker save ${ImageName}:arm64 | gzip > hls-player-arm64.tar.gz" -ForegroundColor White
        Write-Host "📤 Poi trasferisci il file sul Raspberry Pi e caricalo con:" -ForegroundColor Cyan
        Write-Host "   gunzip -c hls-player-arm64.tar.gz | docker load" -ForegroundColor White
    } else {
        Write-Host "❌ Errore durante la build ARM64!" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "🎬 Setup Docker completato! Buon streaming! 🍿" -ForegroundColor Green

# Pausa per leggere l'output
Read-Host "Premi Enter per continuare..."