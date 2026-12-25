# Shopping List - Shared

Code that more than one service uses.

| Folder | |
| --- | --- |
| `contracts` | The requests and answers of the endpoints. |
| `models` | What the services save and return, such as a recipe. |
| `server` | Starts a service, reads requests, answers errors, checks the token and logs the requests. |
| `apierror` | The errors that the services answer with. |
| `httpclient` | Sends requests to other services. |
| `database` | Saves values in a bbolt database. |
| `logger` | Sends logs to the logs service. |
| `trace` | Follows a request through the services. |
| `backup` | Answers with a zip of a folder. |
| `env`, `optional`, `paging` | Small helpers for settings, optional values and pages. |
| `testkit` | Helpers for the tests. |

## Types of the app

The TypeScript types of the app are made from `contracts` and `models`. After changing one of them, run this in the `app` folder:

```bash
yarn generate
```
