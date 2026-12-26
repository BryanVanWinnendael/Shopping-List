# Shopping List - Logs µS

Keeps the last 1000 logs of all services in a text file, and shows them as traces: a request with the requests it led to.
A trace also has the user and the session of the app, when the app sent them (`X-User` and `X-Session-ID`, since 3.1.0).

See the [README of the services](../README.md) for how to run and test it.

## Settings

| Name | Default | |
| --- | --- | --- |
| `DATA_DIR` | `./data` | Folder of the data. |
| `LOGS_FILE` | `logs.txt` | File with the logs. |
