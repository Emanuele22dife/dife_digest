#!/bin/bash

# Script per build Docker multi-architettura (x86_64 e ARM per Raspberry Pi)

echo "🐳 Building HLS Player Docker Image..."

# Nome dell'immagine
IMAGE_NAME="dife_digest_player"
TAG="latest"

# Build per architettura corrente
echo "📦 Building for current architecture..."
docker build -t $IMAGE_NAME:$TAG .

if [ $? -eq 0 ]; then
    echo "✅ Build completata con successo!"
    echo "📋 Immagine creata: $IMAGE_NAME:$TAG"
    
    echo ""
    echo "🚀 Per avviare il container:"
    echo "   docker-compose up -d"
    echo ""
    echo "🔍 Per vedere i logs:"
    echo "   docker logs -f hls-player"
    echo ""
    echo "📊 Per monitorare le risorse:"
    echo "   docker stats hls-player"
    echo ""
    echo "🌐 L'applicazione sarà disponibile su: http://localhost:8122"
else
    echo "❌ Errore durante la build!"
    exit 1
fi

# Opzionale: Build multi-architettura per Raspberry Pi
read -p "🍓 Vuoi creare anche la build per Raspberry Pi (ARM)? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🔧 Configurando buildx per multi-architettura..."
    
    # Crea builder multi-architettura se non esiste
    docker buildx create --name multiarch --use 2>/dev/null || docker buildx use multiarch
    
    echo "📦 Building per ARM64 (Raspberry Pi 4)..."
    docker buildx build --platform linux/arm64 -t $IMAGE_NAME:arm64 --load .
    
    if [ $? -eq 0 ]; then
        echo "✅ Build ARM64 completata!"
        echo "💾 Per salvare l'immagine ARM64:"
        echo "   docker save $IMAGE_NAME:arm64 | gzip > hls-player-arm64.tar.gz"
        echo "📤 Poi trasferisci il file sul Raspberry Pi e caricalo con:"
        echo "   gunzip -c hls-player-arm64.tar.gz | docker load"
    else
        echo "❌ Errore durante la build ARM64!"
    fi
fi

echo ""
echo "🎬 Setup Docker completato! Buon streaming! 🍿"