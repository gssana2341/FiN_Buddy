# Use Node.js LTS version as the base image
FROM node:20-slim

# Install system dependencies for any native modules if needed
# and clean up to keep the image small
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory
WORKDIR /usr/src/app

# Copy package files first for better layer caching
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

# Use non-root user for security
USER node

# Start the worker
CMD ["node", "index.js"]
