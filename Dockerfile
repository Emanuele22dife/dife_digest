# Usa un'immagine Node.js ottimizzata per multi-architettura (supporta ARM per Raspberry Pi)
FROM node:18-alpine

# Imposta la directory di lavoro
WORKDIR /app

# Copia i file di configurazione delle dipendenze
COPY package*.json ./

# Installa tutte le dipendenze (incluse devDependencies per il build)
RUN npm ci

# Copia il codice sorgente
COPY . .

# Build dell'applicazione Next.js
RUN npm run build

# Esponi la porta 3001
EXPOSE 8122

# Crea un utente non-root per sicurezza
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Cambia ownership dei file
RUN chown -R nextjs:nodejs /app
USER nextjs

# Comando per avviare l'applicazione
CMD ["npm", "start", "--", "-p", "8122"]
