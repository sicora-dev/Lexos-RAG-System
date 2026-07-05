FROM node:20-alpine

WORKDIR /app

# Instalar dependencias primero (caching de capas)
COPY package.json package-lock.json* ./
RUN npm install

# Copiar código fuente
COPY . .

EXPOSE 5173

# --host expone el servidor fuera del contenedor
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
