# Shopping List - API Gateway

## Requirements

#### .env

```
LOGS_API_URL=http://shopping-list-logs:3000/api/logs
PRODUCTS_API_URL=http://shopping-list-products:3000/api/products
RECIPES_API_URL=http://shopping-list-recipes:3000/api/recipes
STORAGE_API_URL=http://shopping-list-storage:3000/api/storage
NOTIFICATIONS_API_URL="http://shopping-list-notifications:3000/api/notifications
API_TOKEN=***
PORT=3001
ADMIN_USER=test
ADMIN_PASS=***
```

\*\*\*\_API_URL:
Intended for local environments only. Base URL of the microservice within the Docker network. Defaults to given url if not specified.

API_TOKEN:
Generated API token.

PORT:
Intended for local environments only. Port to run microservice on. Defaults to given port if not specified.

ADMIN_USER:
Name of the user used for creating backups.

ADMIN_PASS:
Password of the user used for creating backups.

## Setup

### Run locally

For Unix:
```bash
air -c .air.unix.toml
```

For Windows:
```bash
air -c .air.windows.toml
```

### Build

```bash
docker compose up -d
```

## Deprecated endpoints

App versions before 3.1.0 still use these. They answer the same as the new ones, with a `Deprecation` header and a `Link` to what replaces them.

| Deprecated | Use |
| --- | --- |
| `GET /api/products-search/search` | `GET /api/products/search` |
| `GET /api/products-search/search/fuzzy` | `GET /api/products/search/fuzzy` |
| `GET, POST /api/cron` | `GET, POST /api/products/weekly` |
| `GET /api/cron/users/:user` | `GET /api/products/weekly/users/:user` |
| `PUT /api/cron/:id` | `PUT /api/products/weekly/:id/category` |
| `DELETE /api/cron/:id` | `DELETE /api/products/weekly/:id` |
| `GET /api/category-model/category` | `GET /api/products/categories/predict` |
| `POST /api/category-model/category` | `POST /api/products/categories` |
| `POST /api/category-model/train` | `POST /api/products/categories/train` |

Once everyone has updated, remove `handlers/deprecated-routes.go`, its test and the call to `SetupDeprecatedRoutes` in `cmd/main.go`. Search for `cron`, `products-search` or `category-model` on the logs page of the app to see if they are still used.

## Creating backups
For creating backups for all data (db's, storage, csv's, ...), you can navigate to https://base_url/admin/backups. 