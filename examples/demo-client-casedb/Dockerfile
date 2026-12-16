FROM node:24-alpine

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    HOST=0.0.0.0 \
    DEMO_HTTPS=false \
    DEMO_OPEN_BROWSER=false \
    DEMO_PROJECT_ROOT=/workspace \
    CHOKIDAR_USEPOLLING=true

WORKDIR /workspace

RUN corepack enable

COPY . .

RUN pnpm install --frozen-lockfile

WORKDIR /workspace/examples/demo-client-casedb

EXPOSE 5010

CMD ["pnpm", "start"]
