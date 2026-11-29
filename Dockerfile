FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY server ./server
COPY client ./client
RUN npm install --prefix client
RUN npm run build --prefix client
EXPOSE 3000
CMD ["npm","start"]
