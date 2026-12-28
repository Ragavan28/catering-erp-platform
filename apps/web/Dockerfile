FROM node:20-alpine AS builder
WORKDIR /app
COPY tsconfig.base.json ./
COPY packages/contracts ./packages/contracts
COPY apps/web ./apps/web
RUN npm install --prefix packages/contracts && npm run build --prefix packages/contracts
RUN npm install --prefix apps/web && npm run build --prefix apps/web

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
