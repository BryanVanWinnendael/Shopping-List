# Shopping List - Products µS

Everything about products:

- **Search**: searches the products of the store.
- **Weekly products**: adds them to the shopping list on a schedule and sends a reminder.
- **Categories**: predicts the category of a product with a model trained on known products.
- **Suggestions**: remembers on which days each user added which product, and suggests what they probably want to add today.

## Requirements

- `data/products.csv`: the products that can be searched.
- `data/categories.csv`: known products with their category, used to train the model. `data/model.pkl` is created from it when it does not exist.
- `serviceAccountKey.json`: needed to add the weekly products to the list.

#### .env

```
DATA_DIR=./data
PRODUCTS_FILE=products.csv
CATEGORIES_FILE=categories.csv
MODEL_FILE=model.pkl
BUCKET=cron
DB=products.db
FIREBASE_URL=***
NOTIFICATIONS_API_URL=http://shopping-list-notifications:3000/api/notifications
CRON_TIME="0 0 * * 5"
CRON_TIME_REMINDER="0 0 * * 0"
GOOGLE_APPLICATION_CREDENTIALS=***
PORT=3000
LOGS_API_URL=http://shopping-list-logs:3000/api/logs
```

DATA_DIR:
Intended for local environments only. Directory used to store the generated data. Defaults to './data' if not specified.

PRODUCTS_FILE:
Intended for local environments only. File name of the products csv. Defaults to 'products.csv' if not specified.

CATEGORIES_FILE:
Intended for local environments only. File name used to store the categories. Defaults to 'categories.csv' if not specified.

MODEL_FILE:
Intended for local environments only. File name used to store the trained model. Defaults to 'model.pkl' if not specified.

BUCKET:
Intended for local environments only. Bucket used for the db with the weekly products. Defaults to 'cron' if not specified.

DB:
Intended for local environments only. File name of the db with the weekly products. Defaults to 'products.db' if not specified.

FIREBASE_URL:
Firebase Console → Project Settings → General → Your Apps
and copy value.

NOTIFICATIONS_API_URL:
Intended for local environments only. Base URL of the Notifications microservice within the Docker network. Defaults to given url if not specified.

CRON_TIME:
Cron expression that determines when weekly products are added to the list.

CRON_TIME_REMINDER:
Cron expression that determines when the reminder about products still on the list is sent.

GOOGLE_APPLICATION_CREDENTIALS:
Path of the serviceAccountKey.json. Can be found at:
Firebase Console → Project Settings → Service accounts → Firebase Admin SDK → Generate new private key.

PORT:
Intended for local environments only. Port to run microservice on. Defaults to given port if not specified.

LOGS_API_URL:
Intended for local environments only. Base URL of the logs microservice within the Docker network. Defaults to given url if not specified.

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
