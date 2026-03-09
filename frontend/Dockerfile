# 🏙️ Frontend Layer - Next.js
FROM node:20-alpine

WORKDIR /app

# 📦 Cache dependencies
COPY package*.json ./
RUN npm install

# 📂 Copy source code
COPY . .

# 🌐 Environment variables (Optional for build time)
# NEXT_PUBLIC_API_URL can be set here or in docker-compose

EXPOSE 3000

# 🚀 Launch development server
CMD ["npm", "run", "dev"]
