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
directly, so all phones see a change right away. Everything from the internet comes in through **Traefik**, which also shows the
photos straight from the storage service.

```mermaid
flowchart LR
    App(["App"]) <-->|shopping list| Firebase[("Firebase")]
    App --> Traefik
    Traefik -->|requests with a token| Gateway["API gateway"]
    Traefik -->|photos| Storage

    subgraph Services
        Gateway --> Products
        Gateway --> Recipes
        Gateway --> Storage
        Gateway --> Notifications
        Gateway --> Logs
        Products -->|weekly list, reminder| Notifications
    end

    Gateway -->|assistant| AI["Groq or OpenRouter"]
    Products -->|weekly list| Firebase
    Recipes -->|online recipes| Website["Recipe website"]
    Notifications --> Expo["Expo push"]
```

All services also send their logs to the logs service.

| Part | What it does |
| --- | --- |
| [App](app/README.md) | The iPhone app, made with Expo and React Native. |
| [Services](services/README.md) | The API gateway and the services behind it, made with Go. |
| [Traefik](traefik) | The entry from the internet: HTTPS, the domains and a limit on the number of requests. Other projects on the server can use it too. |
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
    A(["Push to main"]) --> B{"Tests pass?"}
    G(["Deploy<br/>Microservice"]) --> B
    B -->|No| X["Stop"]
    B -->|Yes| C["Raise the<br/>version"]
    C --> D["Build the image and<br/>push it to GHCR"]
    D --> E["Start it on<br/>the server"]
    E --> H{"Does it<br/>answer?"}
    H -->|Yes| F(["Commit<br/>.version"])
    H -->|No| I["Go back to the<br/>previous version"]
```

A deploy waits until the service answers. When it doesn't within 90 seconds, the previous version comes back and the workflow
fails. To go back yourself, deploy with a version of your own that exists already: that image isn't built again. The images are
made for ARM servers (`linux/arm64`).

A changed `docker-compose.yml` isn't copied to the server, also not the one of Traefik. Do that yourself, before you push. All services are in the Docker group
`shopping-list`, so don't use `--remove-orphans` with one of those files: that removes the other services.

### Checks

**App Checks** runs for every push that changes the app: types, mistakes, formatting, tests, and whether the types of the
services are up to date. A new build of the app also waits for it. **Dependabot** opens a pull request every month for newer Go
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

1. Create the networks once: `docker network create shopping-list-network` and `docker network create traefik`.
2. For each service, put its `docker-compose.yml` and `.env` in `~/projects/shopping-list/services/<service>`. The rest of the
   repository isn't needed.
3. Put the files that the [products service](services/products/README.md#files) needs in its folder.
4. Set up Traefik, see below.
5. Deploy each service with **Deploy Microservice**.

### Firebase

Only the app may read and change the list. Copy [firebase/database.rules.json](firebase/database.rules.json) to Firebase
Console → Realtime Database → Rules, and turn on _Anonymous_ in Authentication → Sign-in method. The database for development
can stay open: the script with example data doesn't sign in.

### Traefik

[Traefik](https://traefik.io/traefik) sends the requests from the internet to the right service. It finds the services by the
`labels` in their `docker-compose.yml`, and gets and renews the HTTPS certificates itself.

| Domain | Service | What gets through |
| --- | --- | --- |
| `shopping-list.example.com` | API gateway | `/api/`, only with a token, and `/admin/` |
| `storage.example.com` | storage | `/storage/` |

```mermaid
flowchart LR
    Internet(["Internet"]) -->|ports 80 and 443| Traefik
    Traefik -->|/api/ and /admin/| Gateway["API gateway"]
    Traefik -->|/storage/| Storage
    Traefik -.-> Other["Other projects"]
    Traefik -->|finds the containers| Socket["docker-socket"]
    Socket -->|only reads| Docker

    subgraph Network["Docker network: traefik"]
        Gateway
        Storage
        Other
    end
```

Everything else gets a 404, also a request to `/api/` without a token. HTTP always goes to HTTPS, and each visitor can only send a
number of requests per second. The other services can't be reached from the internet.

1. Let both domains point to your server, and open ports 80 and 443.
2. Put your own domain as `DOMAIN` in the `.env` of the API gateway, and the one for the images in the `.env` of storage.
3. Put [traefik/docker-compose.yml](traefik/docker-compose.yml) in `~/projects/traefik`, and start it there with
   `docker compose up -d`. The certificates are there within a minute. If not, look at `docker logs traefik`.

To try it next to another web server, give it other ports with an [.env](traefik/.env.example). It can't get certificates then.

Traefik isn't part of the deploys. To update it, now and then:

```bash
cd ~/projects/traefik && docker compose pull && docker compose up -d
```

#### Another project

Other projects on the server can use the same Traefik. Add this to the service in its `docker-compose.yml`, with a name of its own
instead of `my-app`, and the port inside the container:

```yaml
    labels:
      traefik.enable: true
      traefik.http.routers.my-app.rule: Host(`my-app.example.com`)
      traefik.http.routers.my-app.entrypoints: https
      traefik.http.services.my-app.loadbalancer.server.port: 3000
    networks:
      - default
      - traefik

networks:
  traefik:
    external: true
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
