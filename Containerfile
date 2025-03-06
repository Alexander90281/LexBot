FROM node:20-alpine AS base

ENV DIR /bot
WORKDIR $DIR

FROM base AS builder

# Folders for persistent data and configuration
RUN mkdir -p ./data ./config ./logs ./instances

# Copy the necessary files
COPY package*.json run-forever showdown-chatbot config-example.js ./
COPY /src ./src
COPY /static ./static

# Clean installation of dependencies
## Ref: https://docs.npmjs.com/cli/v9/commands/npm-ci
## Ref: https://docs.npmjs.com/cli/v9/commands/npm-prune
RUN npm ci
RUN npm prune --production

FROM base AS production

# Copy packages
COPY --from=builder $DIR .

# Container environment permissions
ENV NODE_ENV=production

# Expose ports
EXPOSE 8080
EXPOSE 443

# Run application
ENTRYPOINT ["node", "run-forever"]