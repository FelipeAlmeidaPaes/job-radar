# Versão completa: node:22-slim muda de conteúdo sem aviso.
ARG NODE_VERSION=22.23.5

# Estágio 1: compila o TypeScript. Nada daqui vai para a imagem final sozinho.
FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

# Só os manifestos primeiro: mudar src/ não invalida o cache do npm ci.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Estágio 2: só o necessário para rodar.
FROM node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY seed ./seed

# Depois do npm ci, que precisa escrever em /app como root.
USER node
EXPOSE 3000

# node direto, sem npm start: o processo recebe os sinais sem intermediário.
CMD ["node", "dist/server.js"]
