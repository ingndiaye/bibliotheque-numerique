FROM node:18-alpine AS base
WORKDIR /app

FROM base AS dev
# Copier node_modules depuis l'hôte (s'ils existent)
COPY node_modules ./node_modules
COPY package*.json ./
COPY . .
EXPOSE 3000
CMD ["npm", "start"]

FROM base AS builder
# Utiliser les node_modules locaux pour le build
COPY node_modules ./node_modules
COPY package*.json ./
COPY . .
RUN npm run build

FROM nginx:alpine AS prod
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]