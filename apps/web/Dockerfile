FROM node:20-alpine

WORKDIR /app

COPY apps/web/package.json ./package.json
COPY apps/web/package-lock.json ./package-lock.json
RUN npm install

COPY apps/web .

EXPOSE 3200

CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "3200"]
