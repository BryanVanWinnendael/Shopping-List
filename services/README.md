# Shopping List - Services

One Go module with a folder for each service:

| Folder | What it does |
| --- | --- |
| [api-gateway](api-gateway/README.md) | What the app talks to, except for showing photos. Checks the requests and sends them to the other services. |
| [logs](logs/README.md) | Keeps the last requests of all services. |
| [notifications](notifications/README.md) | Sends push notifications. |
| [products](products/README.md) | Search, weekly products, categories and suggestions. |
| [recipes](recipes/README.md) | The recipes of the users, and recipes from a website. |
| [storage](storage/README.md) | The images of recipes and products. The app loads them straight from here. |
| [shared](shared/README.md) | Code that more than one service uses. |
| `tools` | Programs for development: generating the types of the app and checking the test coverage. |

## Structure

```
products/
  cmd/main.go            reads the settings and starts the service
  internal/
    suggestions/         one folder for each feature
      handler.go         the endpoints
      history.go         what the feature does
      suggestions_test.go
```

To add an endpoint, add it to `Register` in the `handler.go` of the feature, and to `api-gateway/internal/gateway/routes.go` so the app can use it. For a new feature, add a folder to `internal` and call its `Register` in `cmd/main.go`.

## Errors

Return an error from a handler and the server answers it. The ones in `shared/apierror`, like `apierror.NotFound("recipe not found")`, have their own status and code. Any other error becomes a 500. The answer always looks like this:

```json
{ "error": "recipe not found", "code": "not_found" }
```

The gateway passes on the errors of the other services. The app picks its text by the `code`, so after adding one to `shared/models/errors.go`, run `yarn generate` in the `app` folder and explain it in `app/src/lib/errors.ts`.

## Run locally

Copy `.env.example` to `.env` in the folder of each service. The README of the service explains the values. Then start all services with [Air](https://github.com/air-verse/air), which restarts a service when its code changes:

```bash
./run-air.bat # Windows
./run-air.sh  # Unix
```

Or start one of them from its folder:

```bash
air -c ../.air.toml
```

To run them with example data instead of your own, see the [README of the app](../app/README.md#example-data).

## Run with Docker

Create the networks once, then start a service from its folder. The API gateway and storage need a `DOMAIN` in their `.env`, for [Traefik](../README.md#traefik):

```bash
docker network create shopping-list-network
docker network create traefik
docker compose up -d
```

All services are built with the same [Dockerfile](Dockerfile):

```bash
docker build --build-arg SERVICE=products .
```

## Tests

The tests use [testify](https://github.com/stretchr/testify). Most of them send a request to the service and compare the answer. What they share is in `shared/testkit`.

```bash
go test ./...
```

Every package of a service should be tested for at least 80%. To check that for all services, or only for some:

```bash
go run ./tools/coverage
go run ./tools/coverage products recipes
```

## Settings of every service

| Name | Default | |
| --- | --- | --- |
| `PORT` | `3000` | Port of the service. |
| `LOGS_API_URL` | `http://shopping-list-logs:3000/api/logs` | Where the logs are sent to. Not used by the logs service. |

The settings with a default are only needed locally: `docker-compose.yml` sets them for production.

## Backups

Go to `/admin/backups` on the address of the API gateway for a zip with the data of all services. Sign in with `ADMIN_USER` and `ADMIN_PASS`.

On the server, the API gateway also saves one every Monday at 3 o'clock at night in `api-gateway/backups`. It replaces the one of the week before, but only when it is complete. It is on the same disk as the data, so now and then copy it to another computer.

To put a backup back:

1. Stop the service: `docker stop shopping-list-products`.
2. Unpack its zip over the `data` folder of the service. For `storage` that is the `storage` folder.
3. Start it again: `docker start shopping-list-products`.

The shopping list itself is in Firebase, and isn't part of the backup.
