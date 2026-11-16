# Aguerri : jeu + serveur. Non essayé sur un vrai hébergeur (voir README, « Mettre en ligne »).
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY img ./img
COPY outils ./outils
COPY serveur ./serveur
RUN node outils/construire.js
ENV PORT=8080 AG_HOTE=0.0.0.0 AG_BASE=/app/donnees/aguerri.sqlite NODE_ENV=production
VOLUME /app/donnees
EXPOSE 8080
USER node
CMD ["node", "--disable-warning=ExperimentalWarning", "serveur/index.js"]
