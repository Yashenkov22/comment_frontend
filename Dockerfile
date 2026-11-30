# ---------- базовый слой с зависимостями ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# ---------- dev: vite dev server с HMR ----------
FROM node:22-alpine AS dev
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]

# ---------- сборка статики ----------
FROM node:22-alpine AS build
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- prod: раздача через nginx ----------
FROM nginx:1.27-alpine AS prod
# Шаблон, а не готовый конфиг: адрес бэкенда подставляется при старте
# из API_UPSTREAM. Фильтр не даёт envsubst съесть переменные самого nginx.
ENV NGINX_ENVSUBST_FILTER='^API_'
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
