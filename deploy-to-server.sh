#!/bin/bash

# Script per il deployment completo su server Linux
# Uso: ./deploy-to-server.sh username server-ip

set -e  # Esci se qualsiasi comando fallisce

# Parametri
USERNAME=${1:-"username"}
SERVER_IP=${2:-"your-server-ip"}
PROJECT_NAME="video-app"
LOCAL_PROJECT_PATH="."
LOCAL_VIDEOS_PATH="../dife_digest_admin"

echo "🚀 Deployment su Server Linux"
echo "Server: $USERNAME@$SERVER_IP"
echo "Progetto: $PROJECT_NAME"
echo ""

# 1. Crea le directory sul server
echo "📁 Creazione directory sul server..."
ssh $USERNAME@$SERVER_IP "mkdir -p ~/$PROJECT_NAME && cd ~/$PROJECT_NAME"

# 2. Trasferisce il progetto principale
echo "📦 Trasferimento progetto principale..."
rsync -avz --exclude 'node_modules' --exclude '.next' --exclude 'out' \
      $LOCAL_PROJECT_PATH/ $USERNAME@$SERVER_IP:~/$PROJECT_NAME/dife_digest/

# 3. Trasferisce la cartella video (se esiste)
if [ -d "$LOCAL_VIDEOS_PATH" ]; then
    echo "🎥 Trasferimento cartella video..."
    rsync -avz $LOCAL_VIDEOS_PATH/ $USERNAME@$SERVER_IP:~/$PROJECT_NAME/dife_digest_admin/
else
    echo "⚠️  Cartella video non trovata: $LOCAL_VIDEOS_PATH"
    echo "   Assicurati che il percorso sia corretto"
fi

# 4. Copia la configurazione del server
echo "⚙️  Configurazione ambiente server..."
ssh $USERNAME@$SERVER_IP "cd ~/$PROJECT_NAME/dife_digest && cp .env.server .env.local"

# 5. Aggiorna i percorsi nel file .env.local
echo "🔧 Aggiornamento percorsi..."
ssh $USERNAME@$SERVER_IP "cd ~/$PROJECT_NAME/dife_digest && sed -i 's|/home/username|/home/$USERNAME|g' .env.local"

# 6. Installa Docker se necessario
echo "🐳 Verifica installazione Docker..."
ssh $USERNAME@$SERVER_IP "
    if ! command -v docker &> /dev/null; then
        echo 'Installazione Docker...'
        sudo apt update
        sudo apt install -y docker.io docker-compose
        sudo usermod -aG docker $USERNAME
        echo 'Docker installato. Riavvia la sessione SSH per applicare i permessi.'
    else
        echo 'Docker già installato'
    fi
"

# 7. Deploy dell'applicazione
echo "🚀 Deploy dell'applicazione..."
ssh $USERNAME@$SERVER_IP "
    cd ~/$PROJECT_NAME/dife_digest
    docker-compose -f docker-compose.server.yml down 2>/dev/null || true
    docker-compose -f docker-compose.server.yml up --build -d
"

# 8. Verifica del deployment
echo "✅ Verifica deployment..."
sleep 10
ssh $USERNAME@$SERVER_IP "
    cd ~/$PROJECT_NAME/dife_digest
    echo 'Status container:'
    docker-compose -f docker-compose.server.yml ps
    echo ''
    echo 'Test API:'
    curl -s http://localhost:3001/api/videos | head -c 200
    echo ''
    echo ''
    echo 'Logs (ultime 10 righe):'
    docker-compose -f docker-compose.server.yml logs --tail=10
"

echo ""
echo "🎉 Deployment completato!"
echo "🌐 Applicazione disponibile su: http://$SERVER_IP:3001"
echo ""
echo "📋 Comandi utili sul server:"
echo "   cd ~/$PROJECT_NAME/dife_digest"
echo "   docker-compose -f docker-compose.server.yml logs -f    # Visualizza logs"
echo "   docker-compose -f docker-compose.server.yml restart    # Riavvia"
echo "   docker-compose -f docker-compose.server.yml down       # Ferma"