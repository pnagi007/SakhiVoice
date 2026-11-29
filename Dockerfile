FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY server ./server
COPY client ./client
RUN npm install --prefix client --no-audit --no-fund
RUN npm run build --prefix client
EXPOSE 3000
CMD ["npm","start"]
