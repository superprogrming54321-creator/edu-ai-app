FROM node:22-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm install
COPY . .
WORKDIR /app/backend
CMD ["node", "index.js"]
