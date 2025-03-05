FROM node:20-alpine AS base

ENV DIR /bot
WORKDIR $DIR

FROM base AS builder

# Folders for persistent data and configuration
RUN mkdir ./data
RUN mkdir ./config
RUN mkdir ./logs
RUN mkdir ./instances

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
COPY --from=builder $DIR/node_modules ./node_modules
COPY --from=builder $DIR/package.json ./package.json
# Copy data
COPY --from=builder $DIR/config ./config
COPY --from=builder $DIR/data ./data
COPY --from=builder $DIR/logs ./logs
COPY --from=builder $DIR/instances ./instances
# Copy source files
COPY --from=builder $DIR/src ./src
COPY --from=builder $DIR/static ./static
# Copy scripts
COPY --from=builder $DIR/run-forever ./run-forever
COPY --from=builder $DIR/showdown-chatbot ./showdown-chatbot
COPY --from=builder $DIR/config-example.js ./config-example.js

# Container environment permissions
ENV USER node
ENV NODE_ENV=production
USER $USER

# Expose ports
EXPOSE 8080
EXPOSE 443

# Run application
ENTRYPOINT ["node", "run-forever"]