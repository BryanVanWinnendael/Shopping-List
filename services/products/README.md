# Shopping List - Products µS

- **Search**: searches the products of the store.
- **Weekly products**: adds them to the shopping list on a schedule. Also reminds everybody of products that stay on the list.
- **Categories**: predicts the category of a product with a model trained on known products.
- **Suggestions**: remembers on which days each user added which product, and suggests what they probably want to add today.

See the [README of the services](../README.md) for how to run and test it.

## Files

These aren't in the repository, so add them yourself:

- `data/products.csv`: the products that can be searched, with the columns `PID,Name,Brand,Category,Image`.
- `data/categories.csv`: known products with their category, with the columns `Item,Category`. The model is trained with it, and saved in `data/model.pkl`.
- `serviceAccountKey.json`: needed to add the weekly products to the list. Create it at Firebase Console → Project Settings → Service accounts → Firebase Admin SDK → Generate new private key.

## Settings

| Name | Default | |
| --- | --- | --- |
| `DATA_DIR` | `./data` | Folder of the data. |
| `PRODUCTS_FILE` | `products.csv` | File with the products. |
| `CATEGORIES_FILE` | `categories.csv` | File with the known categories. |
| `MODEL_FILE` | `model.pkl` | File of the trained model. |
| `DB` | `products.db` | File of the database. |
| `BUCKET` | `cron` | Bucket with the weekly products. |
| `FIREBASE_URL` | | Address of the database: Firebase Console → Project Settings → General → Your Apps. |
| `GOOGLE_APPLICATION_CREDENTIALS` | | Path of `serviceAccountKey.json`. |
| `CRON_TIME` | | When the weekly products are added, as a cron expression. |
| `CRON_TIME_REMINDER` | | When the reminder is sent, as a cron expression. |
| `NOTIFICATIONS_API_URL` | `http://shopping-list-notifications:3000/api/notifications` | |
