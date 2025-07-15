# Specift node version
FROM node:20

# Go to app dir
WORKDIR /app

# Copy files from the local context into the image
COPY . .

# Install npm packages
RUN npm install

# Rebuild if something was pulled
RUN npm run build

# Start the preview server
CMD ["npm", "run", "start"]

# Expose the preview server port
EXPOSE 4173
