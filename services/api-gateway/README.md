# Shopping List - API Gateway

What the app talks to. It checks the requests and sends them to the other services. Only the photos come straight from [storage](../storage/README.md). All endpoints are in [routes.go](internal/gateway/routes.go).

See the [README of the services](../README.md) for how to run and test it.

## Settings

| Name | Default | |
| --- | --- | --- |
| `API_TOKEN` | | Token the app has to send. Generate one yourself. |
| `ADMIN_USER` | `admin` | User for the backups. |
| `ADMIN_PASS` | | Password for the backups. Without one, nobody can download them. |
| `DOMAIN` | | Domain of the API, for Traefik. Only needed on the server. |
| `BACKUP_DIR` | | Folder for a backup every Monday at 3 o'clock at night. Left out, none are made. |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY` | | For the assistant. One is enough. With both, OpenRouter takes over when Groq can't answer. |
| `NOTIFICATIONS_API_URL` | `http://shopping-list-notifications:3000/api/notifications` | |
| `PRODUCTS_API_URL` | `http://shopping-list-products:3000/api/products` | |
| `RECIPES_API_URL` | `http://shopping-list-recipes:3000/api` | |
| `STORAGE_API_URL` | `http://shopping-list-storage:3000/api/storage` | |
