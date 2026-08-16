# Stage 1: Build React application
FROM node:20-alpine AS builder

WORKDIR /app

# Build arguments for environment variables
ARG REACT_APP_API_URL
ENV REACT_APP_API_URL=${REACT_APP_API_URL}
ENV DISABLE_ESLINT_PLUGIN=true
ENV CI=false
ENV GENERATE_SOURCEMAP=false

# Copy package definitions
COPY package*.json ./

# Install dependencies
RUN npm ci --legacy-peer-deps

# Copy source code and public assets
COPY public ./public
COPY src ./src
COPY tailwind.config.js postcss.config.js ./

# Build production bundle
RUN npm run build

# Stage 2: Serve with Nginx Alpine
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/build /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
