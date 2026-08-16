# Stage 1: Build NestJS application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency definitions
COPY package*.json tsconfig*.json nest-cli.json ./

# Install all dependencies including devDependencies for building
RUN npm ci --legacy-peer-deps

# Copy source code
COPY src ./src

# Build production bundle
RUN npm run build

# Stage 2: Production runner
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Copy package definitions
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev --legacy-peer-deps && npm cache clean --force

# Copy built application from builder
COPY --from=builder /app/dist ./dist

# Create uploads directory structure
RUN mkdir -p uploads/questions uploads/videos uploads/books uploads/courses uploads/teachers uploads/birth_certificates uploads/invoices uploads/centers

# Expose port
EXPOSE 8080

# Start NestJS backend
CMD ["node", "dist/main.js"]
