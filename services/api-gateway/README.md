# Shopping List - API Gateway

The only service the app talks to. It checks the requests and sends them to the other services. All endpoints are in [routes.go](internal/gateway/routes.go).

See the [README of the services](../README.md) for how to run and test it.

## Settings

| Name | Default | |
| --- | --- | --- |
| `API_TOKEN` | | Token the app has to send. Generate one yourself. |
| `ADMIN_USER` | `admin` | User for the backups. |
| `ADMIN_PASS` | | Password for the backups. Without one, nobody can download them. |
| `BACKUP_DIR` | | Folder for a backup every night at 3 o'clock. Left out, none are made. |
| `BACKUPS_KEPT` | `7` | How many of those are kept. |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY` | | For the assistant. One is enough. With both, OpenRouter takes over when Groq can't answer. |
| `NOTIFICATIONS_API_URL` | `http://shopping-list-notifications:3000/api/notifications` | |
| `PRODUCTS_API_URL` | `http://shopping-list-products:3000/api/products` | |
| `RECIPES_API_URL` | `http://shopping-list-recipes:3000/api` | |
| `STORAGE_API_URL` | `http://shopping-list-storage:3000/api/storage` | |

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

Once everyone has updated, remove `internal/gateway/deprecated.go`, its test and the call to `RegisterDeprecated` in `cmd/main.go`. Search for `cron`, `products-search` or `category-model` on the logs page of the app to see if they are still used.
