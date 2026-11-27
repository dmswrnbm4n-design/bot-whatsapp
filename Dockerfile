# Dockerfile optimisé pour Railway
FROM node:20-alpine

# Installer yt-dlp + ffmpeg (pour musique/vidéos)
RUN apk add --no-cache python3 py3-pip ffmpeg \
    && pip3 install --no-cache-dir --break-system-packages yt-dlp

# Dossier de travail
WORKDIR /app

# Copier package.json + lock en premier (cache Docker)
COPY package*.json ./

# Installer dépendances production
RUN npm ci --only=production

# Copier le code source
COPY src/ ./src/
COPY .env.example .env

# Créer dossiers pour persistance (session + data)
RUN mkdir -p /app/session_auth /app/bot_data

# Exposer le port dashboard (Railway injecte $PORT)
EXPOSE 3000

# Variables d'env par défaut
ENV NODE_ENV=production
ENV SESSION_DIR=/app/session_auth

# Healthcheck pour Railway
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-3000}/health || exit 1

# Démarrage
CMD ["node", "src/index.js"]