# Build the SPA, then serve it from nginx, which also proxies /api (and the notification stream) to the API
# container. Serving both from one origin keeps the refresh cookie first-party.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_API_BASE_URL=/api
ARG VITE_NOTIFICATIONS_STREAM_URL=/api/notifications/stream
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_NOTIFICATIONS_STREAM_URL=$VITE_NOTIFICATIONS_STREAM_URL
RUN npm run build

FROM nginx:1.27-alpine AS final
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
