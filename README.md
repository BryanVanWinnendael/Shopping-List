# <img src="./assets/icon.png" width="40"> Shopping List

A mobile app to manage your shopping list and recipes.

The app is intended for **private use by a family or small group of users**.  
It does not implement authentication and therefore is **not designed for public distribution on the App Store**.
It is only tested and recommended for iOS.

## Features

### For All Users

- **Shopping List Management**
  - Add, edit, and delete products from the shopping list
  - Add images to the shopping list
  - Products are automatically categorized using a prediction model

- **Recipes**
  - Add, edit, and delete recipes
  - Mark recipes as favorites
  - Filter recipes for easier browsing

- **Product Search**
  - Search for products to quickly add them to your list or recipes

- **Weekly Products**
  - Add products to a weekly list
  - These products are automatically added to the shopping list every week

- **Notifications**
  - Receive notifications when someone adds or deletes products from the shopping list
  - Receive notifications when an item from the weekly list is automatically added

- **Customization**
  - Customize the app appearance
    - Dark mode
    - Liquid glass
    - Accent colors
  - Adjust application settings

---

### For Admin Users

- **Logs Management**
  - View all application logs

- **Prediction Model Training**
  - Review items where the predicted category was incorrect
  - Correct the category to improve the prediction model

---

#### Screenshots

<div style="display: flex; flex-wrap: wrap; gap: 10px;">
  <img src="./assets/app/img1.png" width="200">
  <img src="./assets/app/img2.png" width="200">
  <img src="./assets/app/img3.png" width="200">
  <img src="./assets/app/img4.png" width="200">
  <img src="./assets/app/img5.png" width="200">
  <img src="./assets/app/img6.png" width="200">
  <img src="./assets/app/img7.png" width="200">
  <img src="./assets/app/img8.png" width="200">
  <img src="./assets/app/img9.png" width="200">
  <img src="./assets/app/img10.png" width="200">
</div>

---

## Architecture

The application follows a **microservice-based architecture**.  
The mobile app communicates with **Nginx**, which acts as a reverse proxy in front of the **API Gateway**.  
The API Gateway then routes requests to the appropriate backend microservices.

Each microservice manages its own responsibilities and storage.

### Reverse Proxy (Nginx)

**Nginx** is used as the entry point for all API requests and provides several infrastructure-level features:

- **HTTPS termination** – Handles SSL/TLS so all client communication is secure.
- **Domain routing** – Maps the public domain name to the backend services.
- **Rate limiting** – Protects the API from abuse and excessive requests.
- **Reverse proxying** – Forwards incoming requests to the API Gateway running inside the internal Docker network.

### Data Storage

The application uses multiple storage solutions depending on the type of data:

- **Firebase Realtime Database** – Used to store and synchronize **shopping list products** in real time between users and devices.
- **bbolt (embedded database)** – Each microservice manages its own local database for persistent service-specific data such as recipes, notifications, and weekly products.

Using Firebase allows the shopping list to update instantly across devices, while the microservices maintain their own independent storage for backend functionality.

### Shared Contracts and Models

To ensure consistency across all services, the backend uses shared contracts and models.

Contracts define the request and response structures exchanged between the mobile application and the backend services.
Models define the shared domain entities used across the microservices.

By sharing these definitions, all services use the same data structures, reducing duplication and preventing inconsistencies between services.

For the mobile application, TypeScript types are automatically generated from the shared contracts and models with the following command:

```bash
yarn generate
```

### System Architecture

The following diagram shows the overall system architecture, including the mobile app, Nginx reverse proxy, API gateway, microservices, and external services.

![System Architecture](./assets/diagram.png)

### CI/CD Pipelines

The project uses **GitHub Actions** to automate building and deployment.

#### Mobile App Pipelines

The app is built with **EAS Build** and sent to **TestFlight**. There are three ways to start that:

| Workflow           | Starts when                              | Builds              | Tag and release |
| ------------------ | ---------------------------------------- | ------------------- | --------------- |
| **Release App**    | you create a branch like `release/3.1.0` | that branch         | yes, `v3.1.0`   |
| **Deploy App Dev** | you click _Run workflow_                 | the branch you pick | no              |
| **Refresh App**    | every two months, or _Run workflow_      | the latest release  | no              |

```mermaid
flowchart LR

    A(["Create branch<br/>release/3.1.0"]) --> B{"Release notes<br/>of 3.1.0?"}
    B -->|No| X["Stop"]
    B -->|Yes| C["Start the build<br/>at Expo"]
    C --> D(["Tag v3.1.0 and<br/>GitHub release"])

    E(["Deploy App Dev"]) --> F["Start the build<br/>at Expo"]
    G(["Every two months"]) --> H["Take the latest<br/>release"] --> F
```

**Who gets a build**

TestFlight has two internal groups:

- **PRD** (the family) has automatic distribution off. Releases and refreshes are added to it, with `groups` in `app/eas.json`.
- The developer's own group has automatic distribution on, so it gets every build.

Apple only lets you choose automatic distribution while creating a group.

**To release a version**

1. Deploy the services that changed.
2. Add the notes of the new version at the top of `app/assets/updates.json`. The app takes its version from there, and the
   GitHub release shows the same notes.
3. Create the branch `release/x.y.z` from `main`.

The workflows don't wait for the build. Expo sends it to TestFlight by itself, and a failed build shows on
[expo.dev](https://expo.dev).

After the release, new commits on the branch do nothing. When the build of a release fails, remove the release with its tag,
and then push the fix to the same branch:

```bash
gh release delete v3.1.0 --cleanup-tag
```

Expo counts the build numbers, so the workflows don't commit anything. The refresh is there because a TestFlight build stops
working after 90 days.

#### Microservices Pipeline

Overview of the automated deployment workflow for all microservices, including testing, image creation, publication to GHCR, server deployment, and image lifecycle management.

```mermaid
flowchart LR
  A[Trigger Workflow] --> B[Checkout Repository]
  B --> C[Run Tests]
  C --> D{Tests Pass?}

  D -->|No| E[Fail Workflow]

  D -->|Yes| F[Read .version]

  F --> G{Workflow Dispatch?}

  G -->|No| J[Use Current Version]

  G -->|Yes| H{Version Type}

  H -->|Patch| H1[Increment Patch<br/>1.0.0 → 1.0.1]
  H -->|Minor| H2[Increment Minor<br/>1.0.0 → 1.1.0]
  H -->|Major| H3[Increment Major<br/>1.0.0 → 2.0.0]
  H -->|Custom| H4[Use Custom Version Input]

  H1 --> I[Update .version]
  H2 --> I
  H3 --> I
  H4 --> I

  I --> I1[Commit & Push .version]
  I1 --> J

  J --> K[Set VERSION]

  K --> L[Check GHCR for Version]
  L --> M{Image Exists?}

  M -->|Yes| N[Skip Build & Deploy]

  M -->|No| O[Build Docker Image]
  O --> P[Push Image to GHCR]
  P --> Q[SSH to Server]

  Q --> R[Docker Login GHCR]
  R --> S[docker compose pull]
  S --> T[docker compose up -d]

  T --> U{Previous Version Different?}

  U -->|Yes| V[Delete Previous Image]
  U -->|No| W[Skip Cleanup]

  V --> X[Deployment Complete]
  W --> X

  N --> Y[Workflow Complete]
  X --> Y

  E --> Z[Workflow Failed]
```

---

## Installation

### Requirements

#### Development Environment

- [Node.js ≥ v22](https://nodejs.org/en)
- [Yarn](https://classic.yarnpkg.com/lang/en/docs/install/#windows-stable)
- [Go ≥ v1.25.0](https://go.dev/doc/install)
- [Air](https://github.com/air-verse/air)
- [Docker](https://docs.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/install/)
- [Expo Go](https://expo.dev/go)
- [Firebase](https://console.firebase.google.com/u/0/)

#### Expo / App Store

- [Expo Access Token](https://docs.expo.dev/accounts/programmatic-access/)
- App Store Connect API Key (`.p8`)
- Apple Developer Team ID
- Apple Developer Account

### Setup

Clone the repository and follow first the instructions for the API Gateway, all microservices and then the app.

```bash
git clone https://github.com/BryanVanWinnendael/shopping-list
```

#### CI/CD Pipelines

In your repository:

`Settings → Secrets and Variables → Actions → New repository secret`

### Expo

#### EXPO_TOKEN

The Expo access token used by EAS CLI for authentication.

#### EXPO_ASC_API_KEY

The App Store Connect API private key (`.p8` file contents).

#### EXPO_ASC_KEY_ID

The App Store Connect API Key ID.

#### EXPO_ASC_ISSUER_ID

The App Store Connect API Issuer ID.

#### EXPO_APPLE_TEAM_ID

The Apple Developer Team ID.

#### EXPO_APPLE_TEAM_TYPE

The Apple team type (for example: `INDIVIDUAL`).

#### EXPO_APPLE_ID

The Apple Developer account email address.

### Server / Deployment

#### SSH_HOST

The host or IP address of your server.

#### SSH_PRIVATE_KEY

The private SSH key used to connect to your server.

#### SSH_USER

The username used for SSH access to your server.
