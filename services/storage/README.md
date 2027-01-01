# Shopping List - Storage µS

Saves the images of recipes and products, in a small and a large size. Anybody with the address of an image can see it. Adding and deleting goes through the API gateway.

See the [README of the services](../README.md) for how to run and test it.

## Settings

| Name | Default | |
| --- | --- | --- |
| `STORAGE_DIR` | `./storage` | Folder of the images. |
| `API_TOKEN` | | The same token as the API gateway. |
| `HOST` | | Public address of this service, used in the URLs of the images. Should end with `/storage`. |
| `DOMAIN` | | Domain of the images, for Traefik. Only needed on the server. |
