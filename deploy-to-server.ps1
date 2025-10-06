# Script PowerShell per il deployment completo su server Linux
# Uso: .\deploy-to-server.ps1 -Username "username" -ServerIP "server-ip"

param(
    [Parameter(Mandatory=$true)]
    [string]$Username,
    
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [string]$ProjectName = "video-app",
    [string]$LocalProjectPath = ".",
    [string]$LocalVideosPath = "..\dife_digest_admin"
)

Write-Host "🚀 Deployment su Server Linux" -ForegroundColor Green
Write-Host "Server: $Username@$ServerIP"
Write-Host "Progetto: $ProjectName"
Write-Host ""

# Verifica che scp e ssh siano disponibili
if (!(Get-Command ssh -ErrorAction SilentlyContinue)) {
    Write-Error "SSH non trovato. Installa OpenSSH o usa WSL."
    exit 1
}

if (!(Get-Command scp -ErrorAction SilentlyContinue)) {
    Write-Error "SCP non trovato. Installa OpenSSH o usa WSL."
    exit 1
}

try {
    # 1. Crea le directory sul server
    Write-Host "📁 Creazione directory sul server..." -ForegroundColor Yellow
    ssh "$Username@$ServerIP" "mkdir -p ~/$ProjectName && cd ~/$ProjectName"

    # 2. Trasferisce il progetto principale (escludendo node_modules e build)
    Write-Host "📦 Trasferimento progetto principale..." -ForegroundColor Yellow
    
    # Crea un file temporaneo per escludere cartelle
    $excludeFile = New-TemporaryFile
    @(
        "node_modules/"
        ".next/"
        "out/"
        "build/"
        "dist/"
        ".git/"
    ) | Out-File -FilePath $excludeFile.FullName -Encoding UTF8
    
    scp -r -o "UserKnownHostsFile=/dev/null" -o "StrictHostKeyChecking=no" `
        $LocalProjectPath "$Username@$ServerIP`:~/$ProjectName/dife_digest/"
    
    Remove-Item $excludeFile.FullName

    # 3. Trasferisce la cartella video (se esiste)
    if (Test-Path $LocalVideosPath) {
        Write-Host "🎥 Trasferimento cartella video..." -ForegroundColor Yellow
        scp -r -o "UserKnownHostsFile=/dev/null" -o "StrictHostKeyChecking=no" `
            $LocalVideosPath "$Username@$ServerIP`:~/$ProjectName/dife_digest_admin/"
    } else {
        Write-Warning "Cartella video non trovata: $LocalVideosPath"
        Write-Host "   Assicurati che il percorso sia corretto" -ForegroundColor Yellow
    }

    # 4. Copia la configurazione del server
    Write-Host "⚙️  Configurazione ambiente server..." -ForegroundColor Yellow
    ssh "$Username@$ServerIP" "cd ~/$ProjectName/dife_digest && cp .env.server .env.local"

    # 5. Aggiorna i percorsi nel file .env.local
    Write-Host "🔧 Aggiornamento percorsi..." -ForegroundColor Yellow
    ssh "$Username@$ServerIP" "cd ~/$ProjectName/dife_digest && sed -i 's|/home/username|/home/$Username|g' .env.local"

    # 6. Installa Docker se necessario
    Write-Host "🐳 Verifica installazione Docker..." -ForegroundColor Yellow
    ssh "$Username@$ServerIP" @"
        if ! command -v docker &> /dev/null; then
            echo 'Installazione Docker...'
            sudo apt update
            sudo apt install -y docker.io docker-compose
            sudo usermod -aG docker $Username
            echo 'Docker installato. Riavvia la sessione SSH per applicare i permessi.'
        else
            echo 'Docker già installato'
        fi
"@

    # 7. Deploy dell'applicazione
    Write-Host "🚀 Deploy dell'applicazione..." -ForegroundColor Yellow
    ssh "$Username@$ServerIP" @"
        cd ~/$ProjectName/dife_digest
        docker-compose -f docker-compose.server.yml down 2>/dev/null || true
        docker-compose -f docker-compose.server.yml up --build -d
"@

    # 8. Verifica del deployment
    Write-Host "✅ Verifica deployment..." -ForegroundColor Yellow
    Start-Sleep -Seconds 10
    ssh "$Username@$ServerIP" @"
        cd ~/$ProjectName/dife_digest
        echo 'Status container:'
        docker-compose -f docker-compose.server.yml ps
        echo ''
        echo 'Test API:'
        curl -s http://localhost:3001/api/videos | head -c 200
        echo ''
        echo ''
        echo 'Logs (ultime 10 righe):'
        docker-compose -f docker-compose.server.yml logs --tail=10
"@

    Write-Host ""
    Write-Host "🎉 Deployment completato!" -ForegroundColor Green
    Write-Host "🌐 Applicazione disponibile su: http://$ServerIP`:3001" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "📋 Comandi utili sul server:" -ForegroundColor Yellow
    Write-Host "   cd ~/$ProjectName/dife_digest"
    Write-Host "   docker-compose -f docker-compose.server.yml logs -f    # Visualizza logs"
    Write-Host "   docker-compose -f docker-compose.server.yml restart    # Riavvia"
    Write-Host "   docker-compose -f docker-compose.server.yml down       # Ferma"

} catch {
    Write-Error "Errore durante il deployment: $_"
    exit 1
}