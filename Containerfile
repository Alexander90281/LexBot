FROM node:20-alpine AS base

ENV DIR /bot
WORKDIR $DIR

FROM base AS build

# Persistent data and configuration
RUN mkdir $DIR/data
RUN mkdir $DIR/config
RUN mkdir $DIR/logs
RUN mkdir $DIR/instances

COPY package*.json run-forever showdown-chatbot config-example.js ./

COPY /src ./src
COPY /static ./static

# Deps
RUN npm ci
RUN npm prune --production

FROM base AS production

# Copy modules
COPY --from=build $DIR/node_modules ./node_modules
COPY --from=build $DIR/package.json ./package.json
# Copy data
COPY --from=build $DIR/config ./config
COPY --from=build $DIR/data ./data
COPY --from=build $DIR/logs ./logs
COPY --from=build $DIR/instances ./instances
# Copy source
COPY --from=build $DIR/src ./src
COPY --from=build $DIR/static ./static
# Copy scripts
COPY --from=build $DIR/run-forever ./run-forever
COPY --from=build $DIR/showdown-chatbot ./showdown-chatbot
COPY --from=build $DIR/config-example.js ./config-example.js

# Permissions
ENV USER node
ENV NODE_ENV=production

USER $USER

ENTRYPOINT ["node", "run-forever"]