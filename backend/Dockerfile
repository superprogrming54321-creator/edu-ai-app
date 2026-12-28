FROM node:22-alpine
WORKDIR /index
COPY package*.json ./
RUN npm install
COPY . .
CMD ["node", "index.js"]
