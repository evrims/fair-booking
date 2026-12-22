# Fair Booking

B2B application for booking meeting slots at a fair stand. Staff log in with Microsoft Entra ID; visitors register without login.

## Prerequisites

- Node.js 24 (see `.nvmrc`): `nvm install && nvm use`. To make it the default for new terminals: `nvm alias default 24`.
- pnpm through Corepack: `corepack enable` (the version is pinned in `package.json`)

## Getting started

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # optional, the defaults work without it
pnpm dev                                 # API on http://localhost:3000
curl localhost:3000/api/v1/health        # {"status":"ok"}
```

## Packages

| Package           | What it is                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/api`        | Express API, the program you start                                                                                                                                                                           |
| `packages/shared` | Library with Zod schemas and types. It is never started; apps import it. In development, apps read its TypeScript source directly (export condition `@fair-booking/source`), so it doesn't need to be built. |

## Commands

Run them from the repository root.

| Command                             | What it does                                                     |
| ----------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                          | Start all apps with hot reload                                   |
| `pnpm --filter api dev`             | Start only the API                                               |
| `pnpm test`                         | Run all tests                                                    |
| `pnpm test --project api`           | Run only the API tests (project names are in `vitest.config.ts`) |
| `pnpm test:watch`                   | Run tests again on every save                                    |
| `pnpm lint`                         | ESLint for the whole repository                                  |
| `pnpm typecheck`                    | TypeScript checks in every package                               |
| `pnpm format` / `pnpm format:check` | Format with Prettier / only check                                |
| `pnpm build`                        | Build every package into `dist/` (`shared` first, then `api`)    |
| `pnpm --filter api start`           | Run the built API with plain Node                                |

`--filter api` runs a command in one package only (`api` matches `@fair-booking/api`).

## Docker

The API has two images, both built from `apps/api/Dockerfile` (from the repository root):

- **Development** (`dev` target): `compose.yaml` plus `compose.override.yaml`, which Compose merges automatically. Compose Watch copies your changes into the container and `tsx watch` restarts the API. Settings come from `apps/api/.env` if it exists.
- **Production** (`prod` target): only `compose.yaml`, selected with `-f compose.yaml`. The same image runs on AWS.

| Command                                     | What it does                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| `docker compose up --watch`                 | Start the dev container on http://localhost:3000 with hot reload (Ctrl+C stops) |
| `docker compose run --rm api pnpm test`     | Run the tests in a one-off dev container                                        |
| `docker compose -f compose.yaml up --build` | Build and start the production image                                            |
| `docker compose ps`                         | Show running containers                                                         |
| `docker compose logs -f api`                | Follow the API logs                                                             |
| `docker compose exec api sh`                | Open a shell inside the running container                                       |
| `docker compose down`                       | Stop and remove the containers                                                  |

Changes to `pnpm-lock.yaml` or a `package.json` rebuild the dev image automatically while `--watch` runs. `pnpm dev` and the container both use port 3000: run only one at a time.

## Troubleshooting

- **`pnpm: command not found`:** the terminal uses another Node version. Run `nvm use` (or set the default, see Prerequisites).
- **VS Code shows ESLint errors that `pnpm lint` doesn't:** run "ESLint: Restart ESLint Server" after changes to `tsconfig*.json` or a package's `exports`.
- **Don't start `.ts` files with plain `node`:** use `pnpm dev`. Node doesn't resolve our `.js` import paths to `.ts` files or our export condition.

## Documentation

- [Domain model](docs/domain-model.md)
- [Architecture](docs/architecture.md)
- [Architecture decision records](docs/adr/README.md)
- [Security baseline](docs/security.md)
- [Deployment](docs/deployment/README.md)
