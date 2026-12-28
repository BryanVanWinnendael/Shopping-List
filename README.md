# <img src="./assets/icon.png" width="40"> Shopping List

An iPhone app for the shopping list and recipes of a family.

It is made for **private use by a small group**. There are no accounts or passwords: everybody picks their name. So it is **not
meant for the App Store**. It is only tested on iOS.

<table>
  <tr>
    <td align="center"><img src="./assets/app/list.webp" width="200" alt="Shopping list"><br>Shopping list</td>
    <td align="center"><img src="./assets/app/recipes.webp" width="200" alt="My recipes"><br>My recipes</td>
    <td align="center"><img src="./assets/app/recipe.webp" width="200" alt="A recipe"><br>A recipe</td>
    <td align="center"><img src="./assets/app/online-recipes.webp" width="200" alt="Online recipes"><br>Online recipes</td>
  </tr>
  <tr>
    <td align="center"><img src="./assets/app/weekly.webp" width="200" alt="Weekly list"><br>Weekly list</td>
    <td align="center"><img src="./assets/app/assistant.webp" width="200" alt="Assistant"><br>Assistant</td>
    <td align="center"><img src="./assets/app/list-dark.webp" width="200" alt="Dark theme"><br>Dark theme</td>
    <td align="center"><img src="./assets/app/logs-dark.webp" width="200" alt="Logs, for admins"><br>Logs, for admins</td>
  </tr>
</table>

## Features

**Shopping list**

- Shared with everybody, and updated on all phones right away
- Add products as text or as a photo. The category is predicted for you
- Suggestions of what you usually add around this day
- Works without internet, and catches up later
- Undo when you removed something by accident

**Weekly list**

- Products that are added to the shopping list every week

**Recipes**

- Add your own recipes, save the ones you like, and search and filter them
- Find recipes online, and save them
- Put one ingredient or all of them on the shopping list
- Cooking mode: one big step at a time, with timers that ring on the lock screen

**Search products**

- Search the products of a store, and add them to the list or to a recipe

**Assistant**

- Ask it to change your list, weekly list, recipes or settings, and undo what it did

**Your own style**

- Light, dark and true dark, or your own theme. You can also ask the assistant for one
- Your own accent color, text size and colors for each person

**Notifications**

- When somebody adds or removes a product, and when the weekly list is added
- A reminder when products stay on the list

**For admins**

- Logs of all requests, with errors and slow ones
- Correct the predicted categories, and train the model with them

## Architecture

The app talks to one **API gateway**, which sends each request to the right service. Only the shopping list goes to Firebase
directly, so all phones see a change right away.

```mermaid
flowchart LR
    App(["App"]) --> Nginx --> Gateway["API gateway"]
    App <-->|shopping list| Firebase[("Firebase")]
    App -->|assistant| AI["Groq or OpenRouter"]

    subgraph Services
        Gateway --> Products
        Gateway --> Recipes
        Gateway --> Storage
        Gateway --> Notifications
        Gateway --> Logs
        Products -->|weekly list, reminder| Notifications
    end

    Products -->|weekly list| Firebase
    Recipes -->|online recipes| Website["Recipe website"]
    Notifications --> Expo["Expo push"]
```

All services also send their logs to the logs service.

| Part | What it does |
| --- | --- |
| [App](app/README.md) | The iPhone app, made with Expo and React Native. |
| [Services](services/README.md) | The API gateway and the services behind it, made with Go. |
| [Nginx](nginx) | The entry from the internet: HTTPS, the domain and a limit on the number of requests. |
| Firebase Realtime Database | Keeps the shopping list. |
| bbolt | A database in a file. The products, recipes and notifications services each have their own. |

The requests, answers and models are written once, in [services/shared](services/shared/README.md). The TypeScript types of the
app are made from them with `yarn generate`.

## CI/CD

GitHub Actions builds and deploys everything.

### App

The app is built with **EAS Build** and sent to **TestFlight**. There are three ways to start that:

| Workflow           | Starts when                              | Builds              | Tag and release |
| ------------------ | ---------------------------------------- | ------------------- | --------------- |
| **Release App**    | you create a branch like `release/3.1.0` | that branch         | yes, `v3.1.0`   |
| **Deploy App Dev** | you click _Run workflow_                 | the branch you pick | no              |
| **Refresh App**    | the last build is two months old         | the latest release  | no              |

```mermaid
flowchart LR

    A(["Create branch<br/>release/3.1.0"]) --> B{"Release notes<br/>of 3.1.0?"}
    B -->|No| X["Stop"]
    B -->|Yes| C["Start the build<br/>at Expo"]
    C --> D(["Tag v3.1.0 and<br/>GitHub release"])

    E(["Deploy App Dev"]) --> F["Start the build<br/>at Expo"]
    G(["Last build is<br/>2 months old"]) --> H["Take the latest<br/>release"] --> F
```

#### Who gets a build

TestFlight has two internal groups:

- **PRD** (the family) has automatic distribution off. Releases and refreshes are added to it, with `groups` in `app/eas.json`.
- The developer's own group has automatic distribution on, so it gets every build.

Apple only lets you choose automatic distribution while creating a group.

#### To release a version

1. Merge to `main`, and wait until the services that changed are deployed.
2. Add the notes of the new version at the top of `app/assets/updates.json`. The app takes its version from there, and the
   GitHub release shows the same notes.
3. Create the branch `release/x.y.z` from `main`.

The workflows don't wait for the build. Expo sends it to TestFlight by itself, and a failed build shows on
[expo.dev](https://expo.dev).

#### To fix a released version

When only the code of the app changes, it doesn't need a new build:

1. Push the fix to the branch of the release.
2. Run **Update App** on that branch.

Phones get it the next time the app opens, and use it the time after that. The workflow stops when something native changed,
like a package or a permission: then release a new version. A build from before version 3.1.0 can't get updates.

After the release, a commit on the branch does nothing by itself. When the build of a release fails, remove the release with its tag,
and then push the fix to the same branch:

```bash
gh release delete v3.1.0 --cleanup-tag
```

Expo counts the build numbers, so the workflows don't commit anything. The refresh is there because a TestFlight build stops
working after 90 days. It looks every week how old the last build of the family is, so a release starts the count again, and a
refresh that failed gets another try a week later. _Run workflow_ always builds.

### Services

| Workflow | Starts when | What it does |
| --- | --- | --- |
| **Services Tests** | you push a change in `services` | tests all services, and on `main` deploys the ones that changed |
| **Deploy Microservice** | you click _Run workflow_ | tests and deploys one service, with a version you choose |

A push to `main` deploys every service that changed since its last deploy, once all tests pass. Each gets a new patch version,
and the API gateway goes last. With **Deploy Microservice** you pick the service yourself, and how its version goes up: patch,
minor, major or a version of your own.

```mermaid
flowchart LR
    A(["Deploy<br/>Microservice"]) --> B{"Tests pass?"}
    B -->|No| X["Stop"]
    B -->|Yes| C["Raise the<br/>version"]
    C --> D["Build the image and<br/>push it to GHCR"]
    D --> E["Start it on<br/>the server"]
    E --> F(["Commit<br/>.version"])
```

A deploy waits until the service answers. When it doesn't within 90 seconds, the previous version comes back and the workflow
fails. To go back yourself, deploy with a version of your own that exists already: that image isn't built again. The images are
made for ARM servers (`linux/arm64`).

A changed `docker-compose.yml` isn't copied to the server. Do that yourself, before you push.

### Checks

**App Checks** runs for every push that changes the app: types, mistakes, formatting, tests, and whether the types of the
services are up to date. The builds of the app also wait for it. **Dependabot** opens a pull request every month for newer Go
packages, images and actions.

## Installation

### What you need

For development:

- [Node.js 22](https://nodejs.org/en) or newer and [Yarn](https://classic.yarnpkg.com/lang/en/docs/install/)
- [Go 1.26](https://go.dev/doc/install) or newer and [Air](https://github.com/air-verse/air)
- [Expo Go](https://expo.dev/go) on your phone
- A [Firebase](https://console.firebase.google.com) project

To put it on your phones and your server:

- An [Expo](https://expo.dev) account and an Apple Developer account
- A server with [Docker](https://docs.docker.com/) and Docker Compose

### Run it locally

```bash
git clone https://github.com/BryanVanWinnendael/shopping-list
```

1. Start the [services](services/README.md#run-locally).
2. Start the [app](app/README.md), and open it with Expo Go.

### Prepare the server

1. Create the network once: `docker network create shopping-list-network`.
2. For each service, put its `docker-compose.yml` and `.env` in `~/projects/shopping-list/services/<service>`. The rest of the
   repository isn't needed.
3. Put the files that the [products service](services/products/README.md#files) needs in its folder.
4. Set up Nginx, see below.
5. Deploy each service with **Deploy Microservice**.

### Firebase

Only the app may read and change the list. Copy [firebase/database.rules.json](firebase/database.rules.json) to Firebase
Console → Realtime Database → Rules, and turn on _Anonymous_ in Authentication → Sign-in method. The database for development
can stay open: the script with example data doesn't sign in.

### Nginx

The [nginx](nginx) folder has a file for each domain:

| File | Domain | Sends to |
| --- | --- | --- |
| [api-gateway.conf](nginx/api-gateway.conf) | `shopping-list.example.com` | the API gateway, on port 8000 |
| [storage.conf](nginx/storage.conf) | `storage.example.com` | the storage service, on port 8010 |

1. Get a certificate for each domain, also for `www`:

    ```bash
    sudo certbot certonly --nginx -d shopping-list.example.com -d www.shopping-list.example.com
    ```

2. The files limit the number of requests with `api_limit`. Add it to the `http` part of `/etc/nginx/nginx.conf`, for example
   with 10 requests per second for each visitor:

    ```nginx
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    ```

3. Put your own domains in the files, and copy them to `/etc/nginx/sites-enabled`.
4. Check the files and load them:

    ```bash
    sudo nginx -t && sudo systemctl reload nginx
    ```

### Secrets for GitHub Actions

Add them in your repository, at _Settings → Secrets and variables → Actions_.

| Secret | |
| --- | --- |
| `EXPO_TOKEN` | [Access token](https://docs.expo.dev/accounts/programmatic-access/) of Expo |
| `EXPO_ASC_API_KEY` | Content of the App Store Connect API key (`.p8`) |
| `EXPO_ASC_KEY_ID` | ID of that key |
| `EXPO_ASC_ISSUER_ID` | Issuer ID of App Store Connect |
| `EXPO_APPLE_TEAM_ID` | ID of your Apple Developer team |
| `EXPO_APPLE_TEAM_TYPE` | Type of that team, such as `INDIVIDUAL` |
| `EXPO_APPLE_ID` | Email address of your Apple Developer account |
| `SSH_HOST` | Address of your server |
| `SSH_USER` | User on your server |
| `SSH_PRIVATE_KEY` | Private SSH key of that user |
| `GHCR_PAT` | GitHub token with `read:packages`, so the server can download the images |

The [README of the app](app/README.md#apple) explains where to find the Apple ones.
