# Development

| Path | What it is |
| --- | --- |
| `backend/` | Node.js (ESM) Express API. Knex for the database (SQLite, MySQL/MariaDB, PostgreSQL). |
| `backend/internal/` | Business logic per entity (proxy host, certificate, user, ...) |
| `backend/schema/` | OpenAPI schema; requests and responses are validated against it |
| `backend/templates/` | Liquid templates that render the Angie configuration |
| `backend/migrations/` | Knex migrations |
| `frontend/` | React + TypeScript + Vite interface (Tabler, TanStack Query, react-intl) |
| `docker/` | Dockerfile, container filesystem (`rootfs`), dev and CI compose files |
| `test/` | Cypress API tests |

## Dev stack

```bash
./scripts/start-dev      # builds and starts the stack, the backend and frontend reload on change
./scripts/stop-dev
./scripts/destroy-dev    # also removes the volumes
```

| URL | |
| --- | --- |
| http://127.0.0.1:3081 | Admin interface |
| http://127.0.0.1:3080 | Angie (HTTP) |
| http://127.0.0.1:3082 | Swagger UI for the API schema |

The stack includes step-ca as the ACME server and CoreDNS. CoreDNS sends `_acme-challenge` lookups
for `website1-4.example.com` to Angie's DNS server, so HTTP-01, DNS-01 and wildcard certificates for
those names can be issued offline.

## Checks

```bash
cd backend && yarn lint && yarn validate-schema && yarn test
cd frontend && yarn lint && yarn test --run && yarn build
./scripts/cypress-dev                       # Cypress against the running dev stack
./scripts/ci/fulltest-cypress sqlite cleanup  # full stack test of a built image
```

Without Node.js on the host, run them in a container, e.g.
`docker run --rm -v "$PWD":/app -w /app/backend node:22-alpine yarn test`.

## Building the image

```bash
./scripts/ci/frontend-build
docker build -f docker/Dockerfile \
  --build-arg BUILD_VERSION=1.0.0 \
  --build-arg BUILD_COMMIT=$(git rev-parse --short HEAD) \
  -t angie-proxy-manager:1.0.0 .
```

`BUILD_VERSION` is the version shown in the interface and returned by the API.

## Publishing multi-arch images

```bash
docker login ghcr.io -u <github-user>          # token with the write:packages scope
docker run --privileged --rm tonistiigi/binfmt --install arm64   # once, to build arm64 on amd64
./scripts/ci/frontend-build
BUILD_VERSION=1.0.0 ./scripts/buildx --push \
  -t ghcr.io/allastornin/angie-proxy-manager:1.0.0 \
  -t ghcr.io/allastornin/angie-proxy-manager:latest
```

## Translations

Interface strings live in `frontend/src/locale/src/<lang>.json`, help texts in
`frontend/src/locale/src/HelpDoc/<lang>/`. See [the locale README](../frontend/src/locale/README.md).
