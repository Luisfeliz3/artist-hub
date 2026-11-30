# Artist Hub

**The music. The culture. The community.**

Artist Hub is a web application that brings artist discovery, music, merchandise, community, and connected platform information into one place. Fans explore the hub and visit individual artists. Artists connect accounts and manage the information on their own pages.

Artist Hub is a **multi-artist platform**. MellaVoss is the first real featured artist with a connected YouTube channel and a saved public profile. MellaVoss does not replace the rest of the hub.

This guide describes the implementation on the `master` branch as of November 30, 2026. Some screens are interactive previews; the status table below identifies those clearly.

## Contents

- [Open the app](#open-the-app)
- [What works today](#what-works-today)
- [How the pieces connect](#how-the-pieces-connect)
- [Run locally](#run-locally)
- [Environment settings](#environment-settings)
- [Set up Google sign-in and YouTube](#set-up-google-sign-in-and-youtube)
- [Artist walkthrough](#artist-walkthrough)
- [Spotify and Apple Music / iTunes](#spotify-and-apple-music--itunes)
- [API reference](#api-reference)
- [Database and privacy](#database-and-privacy)
- [Render hosting](#render-hosting)
- [Tests and build checks](#tests-and-build-checks)
- [Troubleshooting](#troubleshooting)
- [Project map](#project-map)
- [What comes next](#what-comes-next)

## Open the app

| Destination | Address |
| --- | --- |
| Artist Hub | https://artist-hub-frontend.onrender.com |
| Backend health check | https://artist-hub-api.onrender.com/api/health |
| Connected accounts, after signing in | https://artist-hub-frontend.onrender.com/connections |
| MellaVoss public artist profile | https://artist-hub-frontend.onrender.com/artist/mellavoss |
| Source code | https://github.com/Luisfeliz3/artist-hub/tree/master |

The backend uses Render's free hosting. If it has been idle, allow **three to five minutes** for it to wake up before treating a timeout as a deployment failure. The static frontend can load while backend features are still waking up.

## What works today

| Feature | Current behavior |
| --- | --- |
| Home, Music, Shop, Social Feed | The multi-artist layouts include labeled sample artists and content. |
| Homepage search | Searches saved MongoDB artists, artist pages, releases/products, and eligible public posts. It is separate from Spotify or iTunes search. |
| Email registration and sign-in | Backend account creation and JWT authentication are implemented. |
| Google sign-in | Implemented for login and sign-up when OAuth is configured. |
| YouTube connection | Signed-in users can authorize a channel with read-only access and see real channel totals and recent uploads privately. |
| MellaVoss profile | Saved in MongoDB, featured in the hub, searchable, and editable by its owner. |
| Public YouTube display | The artist page filters recent uploads to public videos. |
| Spotify player | Loads supported Spotify links in the official embedded player without backend Spotify credentials. |
| Spotify catalog API | Implemented, but requires eligible developer access and credentials. It is not configured for the current no-Premium setup. |
| Apple Music / iTunes | Live song/album search, store links, and available song previews. No API key is required for this search integration. |
| Sample audio and merchandise bag | Interactive previews. The sample soundtrack is SoundHelix audio, not a recording by the displayed sample artist. The bag does not place an order. |
| Sample community posts | Posts, likes, and comments in the layout preview are session interactions, not a completed persistent social network. |
| MellaVoss releases, merchandise, community | Separate pages exist with empty states. Publishing/managing these catalogs and persistent community interactions still need implementation. |
| YouTube Analytics, revenue, ticket sales, social analytics | Not connected. Do not interpret placeholder figures elsewhere in older screens as verified external analytics. |

**Connecting a social account, creating an Artist Hub login, and publishing a public artist page are separate actions.** Google sign-in alone does not connect a YouTube channel.

## How the pieces connect

```mermaid
flowchart LR
    Browser[React frontend in the browser] -->|HTTPS API requests| API[Node.js / Express backend]
    API -->|Mongoose| DB[(MongoDB)]
    Browser -->|Sign-in and channel consent| Google[Google OAuth]
    Google -->|Authorization callback| API
    API -->|Authorized read-only requests| YouTube[YouTube Data API v3]
    API -->|Catalog search| Apple[Apple iTunes Search API]
    API -->|Optional client credentials| SpotifyAPI[Spotify Web API]
    Browser -->|Official embedded player| SpotifyPlayer[Spotify embeds]
```

- **Frontend:** React 18, React Router, Material UI, Redux Toolkit, and Axios. It draws the pages, handles navigation, and sends requests to the backend.
- **Backend:** Node.js, Express, Mongoose, Passport/Google OAuth, and JWTs. It handles accounts, database queries, platform authorization, and external API requests.
- **MongoDB:** Stores application data. It is the database, not the web server. The browser talks to Express; Express talks to MongoDB.
- **External platforms:** Google handles consent, YouTube supplies channel data, Apple supplies catalog results/previews, and Spotify supplies embeds or optional API data.

The backend's address ends in `/api`, for example `http://localhost:3001/api`. A MongoDB connection begins with `mongodb://` or `mongodb+srv://`. These addresses have different purposes and cannot replace one another.

## Run locally

### 1. Prerequisites

Have these available:

- Node.js **22** and npm. Node 22 is the runtime used for this project's setup.
- Git.
- A running MongoDB server, either local MongoDB or an Atlas development database.
- A Google OAuth web client if you want Google sign-in or YouTube connection. You can start the app without it and use email/password accounts.

Check your tools:

```bash
node --version
npm --version
git --version
```

Keep a development database separate from the live database. Development sign-ins, profile edits, and seed scripts write to whichever database `MONGO_URI` selects.

### 2. Get the master branch

For a **new checkout** on the external drive:

```bash
cd /Volumes/lefty/leftyDevelopment
git clone --branch master https://github.com/Luisfeliz3/artist-hub.git
cd artist-hub
```

For the **existing checkout**, open its folder instead:

```bash
cd /Volumes/lefty/leftyDevelopment/artist-hub
git status
git switch master
git pull --ff-only luisfeliz3 master
```

The existing development checkout uses a remote named `luisfeliz3`. A fresh clone normally calls that remote `origin`; use `git pull --ff-only origin master` there. Run `git remote -v` to confirm. The intended repository is **Luisfeliz3/artist-hub**, not the older `loudadevv` remote.

Commit or safely set aside your own unfinished changes before switching branches or pulling.

### 3. Install the frontend and backend dependencies

From the repository root:

```bash
npm ci --prefix backend --ignore-scripts
npm ci --prefix frontend
```

The backend has a legacy `install` lifecycle script that installs the frontend automatically. `--ignore-scripts` avoids that extra installation and makes this two-folder setup explicit.

The commands below start each service directly. You do not need a root dependency installation just to use this quick start.

### 4. Create backend/.env

Create a file called `.env` **inside `backend`**, using this template:

```dotenv
NODE_ENV=development
PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/artist-hub-development
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_PRIVATE_VALUE
CLIENT_URL=http://localhost:3000

# Optional: Google sign-in and YouTube connection
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback
YOUTUBE_CALLBACK_URL=http://localhost:3001/api/youtube/callback

# Optional: Spotify catalog API; not needed for embedded players
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
# SPOTIFY_FEATURED_ARTIST_ID=
```

Replace the signing-secret placeholder with a random value. You can generate one locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep the value private and stable. The current implementation also derives the YouTube token encryption key from `JWT_SECRET`. Changing it invalidates login tokens and prevents existing YouTube credentials from decrypting; affected users must reconnect their channels unless a token migration is implemented.

For Atlas, replace `MONGO_URI` with the connection for your **development** database. Configure an Atlas database user and network access for the machine running the backend. URL-encode reserved characters in credentials when constructing a connection string.

For local MongoDB, make sure `mongod` is running. If it is already installed and you want its data on `lefty`, this optional command uses a sibling data folder, outside the Git repository:

```bash
# Run from the artist-hub repository root, in a separate terminal.
mkdir -p ../artist-hub-mongodb
mongod --dbpath ../artist-hub-mongodb --bind_ip 127.0.0.1
```

Leave that terminal open while using local MongoDB. This command starts an installed MongoDB server; it does not install MongoDB.

### 5. Create frontend/.env

Create `.env` **inside `frontend`**:

```dotenv
REACT_APP_API_URL=http://localhost:3001/api
```

Only put browser-safe configuration here. Anything prefixed with `REACT_APP_` can be included in the browser bundle. MongoDB credentials, Google secrets, Spotify secrets, and `JWT_SECRET` belong on the backend.

### 6. Start the backend

From the repository root, in terminal one:

```bash
NODE_ENV=development node backend/server.js
```

Expected messages include `MongoDB Connected` and a server listening on port `3001`. The backend exits if its database connection fails.

Open http://localhost:3001/api/health. A working HTTP server responds with JSON containing `success: true`. This endpoint is a server check; it does not run a fresh database query on every request.

### 7. Start the frontend

In terminal two, from the repository root:

```bash
npm --prefix frontend start
```

Open **http://localhost:3000**. Keep both terminals running. Use `Ctrl+C` in each terminal to stop the app.

Restart the relevant service after changing its `.env`. A deployed frontend also needs rebuilding when its API address changes.

### 8. Check the first run

1. Open the homepage and confirm the hub layout appears.
2. Register an account or use Google after completing the setup below.
3. Search for an artist already saved in this database.
4. Open the homepage's **Spotify & iTunes** tab and try an iTunes song search.
5. Visit `/connections` while signed in to connect YouTube.

A new local database will not contain the live MellaVoss profile or its credentials. Those records are stored in the live database; cloning the code does not copy them. Labeled layout samples can still appear because their data is bundled with the frontend.

### Optional sample database data

`backend/data/seed.js` contains demonstration database records, but it **deletes existing User, Product, SocialPost, and Order records** before inserting sample data. It is not part of normal startup and must not run against the live database.

If you deliberately want to reset a disposable development database, first confirm `backend/.env` targets that database, then run:

```bash
cd backend
node data/seed.js
```

The seeder does not provision the Google/YouTube connection or create the separate MellaVoss `ArtistPage`. Some older package scripts reference missing or legacy seed/build paths; use the explicit commands in this guide instead.

## Environment settings

| Variable | Where | Purpose |
| --- | --- | --- |
| `MONGO_URI` | Backend only | MongoDB connection string. Required for the backend. |
| `JWT_SECRET` | Backend only | Signs login tokens and protects encrypted YouTube credentials. Required for authentication and YouTube. |
| `PORT` | Backend | HTTP port; defaults to `3001` locally. Render supplies its service port. |
| `NODE_ENV` | Backend | Use `development` locally and `production` on Render. Production does not load `backend/.env` automatically. |
| `CLIENT_URL` | Backend | Frontend origin, such as `http://localhost:3000`; used for CORS and redirects. |
| `GOOGLE_CLIENT_ID` | Backend | Full OAuth client ID, **including `.apps.googleusercontent.com`**. |
| `GOOGLE_CLIENT_SECRET` | Backend only | Secret for that Google OAuth web client. |
| `GOOGLE_CALLBACK_URL` | Backend | Google login callback, ending in `/api/auth/google/callback`. Set it explicitly when frontend and backend are separate. |
| `YOUTUBE_CALLBACK_URL` | Backend | YouTube channel callback, ending in `/api/youtube/callback`. Set it explicitly for each environment. |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Backend only | Optional Spotify Web API credentials. |
| `SPOTIFY_FEATURED_ARTIST_ID` | Backend | Optional 22-character Spotify artist ID for the featured catalog endpoint. |
| `REACT_APP_API_URL` | Frontend | Backend API base address, **including `/api`**. Required for separate static frontend hosting. |

The frontend defaults to `http://localhost:3001/api` in development and `/api` in production when no explicit address is supplied. `/api` only works in production if requests really reach the backend on that same origin; a standalone static site does not run Express.

## Set up Google sign-in and YouTube

### Google Cloud administrator setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select the Artist Hub project, or create a project for your own installation.
2. Configure Google Auth Platform branding and audience.
3. Create or select an OAuth client of type **Web application**.
4. Copy its full client ID and secret into the backend environment, not the frontend.
5. Register the exact callback addresses for the environment you will use.

| Purpose | Local callback | Current Render callback |
| --- | --- | --- |
| Sign-in | `http://localhost:3001/api/auth/google/callback` | `https://artist-hub-api.onrender.com/api/auth/google/callback` |
| YouTube connection | `http://localhost:3001/api/youtube/callback` | `https://artist-hub-api.onrender.com/api/youtube/callback` |

Keep the login and YouTube callbacks as separate entries. There is no trailing slash in these examples. Do not enter the frontend address as the backend callback.

6. In the Google API Library, enable **YouTube Data API v3** for the same project.
7. If the audience is **External / Testing**, add the Google accounts that will authorize channels under **Audience → Test users**. Being the project developer does not automatically add every artist account as a test user.
8. Save the settings and restart/redeploy the backend. Google changes may take time to propagate.

Google login requests basic profile/email access. Connecting YouTube separately requests:

```text
https://www.googleapis.com/auth/youtube.readonly
```

This permission allows reading YouTube account information, including private video metadata. It does not allow Artist Hub to upload, edit, or delete videos.

In Google's external Testing mode, refresh tokens for scopes such as YouTube can expire after seven days. Reconnection during testing can therefore be expected. Public rollout and any required verification are separate launch tasks. See [Google OAuth documentation](https://developers.google.com/identity/protocols/oauth2) and [Google's audience settings guidance](https://support.google.com/cloud/answer/15549945).

### How authorization travels through the app

1. The artist signs into Artist Hub.
2. The frontend creates a browser-session verifier and sends its hash to the authenticated YouTube connect endpoint.
3. The backend records a short-lived authorization attempt and returns a Google consent address.
4. The artist chooses a Google/Brand Account and approves read-only access.
5. Google returns an authorization code to the backend callback. The backend checks the one-use state and exchanges the Google code server-side.
6. Artist Hub returns a short-lived completion code to the browser. The signed-in user exchanges it with the original verifier.
7. The backend saves the channel connection and encrypted credentials for that user.
8. Later requests refresh expired access tokens server-side when Google permits it.

The YouTube state lasts ten minutes and the completion code lasts one minute. Start again from `/connections` if a flow expires; do not reuse an old callback URL.

## Artist walkthrough

### Connect a YouTube channel

1. Sign in at `/login`. Google sign-in is available on both login and sign-up screens when configured.
2. Open the account menu and choose **Connected accounts**, or visit `/connections`.
3. Click **Connect YouTube channel**.
4. Choose the Google account that owns or manages the channel. Select the relevant Brand Account/channel if Google offers that choice.
5. Review and approve read-only YouTube access.
6. Return to Artist Hub and wait for the connection dashboard to load.

The private dashboard shows channel views, subscribers, public video count, and up to eight recent uploads with available video views, likes, and comment counts. It can include private/unlisted upload metadata visible to the authorized account. It does not display comment text, watch time, revenue, or audience demographics.

Use **Reconnect / change channel** to authorize again or choose another channel. One YouTube connection is stored per Artist Hub user. Use the same Artist Hub login when returning to manage it.

Use **Refresh** to request the overview again. Server caching can retain a result for roughly one minute, and YouTube itself may update statistics later. Subscriber counts may be rounded or hidden. A channel with no uploads can correctly show zero counts.

### Manage the MellaVoss artist page

The first public artist-page implementation is specifically configured for MellaVoss and the verified channel `UCWLSsMmy8cgs_7aId-tm4Kw`.

1. Sign in with the Artist Hub account that connected that channel.
2. If the public page has not been created in this database, `/connections` shows **Create MellaVoss artist profile** for the matching channel. Create it once.
3. Open `/artist/mellavoss` and choose **Edit artist profile**.
4. Add the bio, genre, and an optional complete HTTPS website address. Save the form.
5. Share the public artist-page address. Visitors do not need to sign in to view it.

The displayed artist name is currently fixed to **MellaVoss**. The initial profile image comes from the connected channel when the artist page is created. This editor does not yet upload a replacement image or rename the artist.

The artist's public profile is separate from the login account and does not change the developer's identity or elevate an account's role. Editing requires the profile owner's authenticated account.

**Current onboarding limit:** YouTube connection supports other users/channels, but creating arbitrary public artist pages is not a general self-service feature yet. Another artist cannot create a page simply by replacing `mellavoss` in the URL. A generic slug, ownership, and publishing workflow still needs to be built.

### Explore the hub versus an individual artist

| Page | What it opens |
| --- | --- |
| `/` | Multi-artist homepage, sample featured content, featured MellaVoss profile, search, and music integrations. |
| `/artists` | Artist discovery and a featured MellaVoss profile card. |
| `/music`, `/shop`, `/feed` | Original multi-artist preview layouts and interactions. |
| `/artist/mellavoss` | Real MellaVoss public profile. |
| `/artist/mellavoss/music` | MellaVoss's music/video section. |
| `/artist/mellavoss/shop` | MellaVoss's merchandise section. |
| `/artist/mellavoss/community` | MellaVoss's community section. |
| `/music?artist=mellavoss` and equivalent shop/feed selections | Artist-specific view selected from the hub's artist picker. |
| `/profile` | Signed-in user's account profile; different from the public artist page. |

MellaVoss's separate releases, merchandise, and posts currently return empty catalogs. Use YouTube to publish videos; eligible public uploads can then appear in the artist's public video section. Album/single publishing, real merchandise management, and persistent community posting are future work. The original sample collection is not MellaVoss's catalog.

### Disconnect and privacy

**Disconnect** removes stored YouTube access and pending authorizations from Artist Hub. To revoke Google's permission as well, use [Google Account connections](https://myaccount.google.com/connections). Disconnecting does not delete the saved public artist page or its existing basic profile fields.

The public profile returns selected profile fields, public channel totals, and only videos whose YouTube visibility is `public`. Private and unlisted videos are excluded. It checks up to eight recent uploads, so an older public video may not appear if newer non-public uploads fill that window.

## Spotify and Apple Music / iTunes

Open **Spotify & iTunes** on the homepage to use the listening integrations.

### Spotify without Premium

Paste a supported `https://open.spotify.com/` track, album, artist, or playlist link and load the official player. The embedded player does not require Artist Hub to hold Spotify API credentials. Playback availability and limits are controlled by Spotify and the listener's account.

These embeds are separate from catalog API search. The current project intentionally keeps embeds and links available without setting up a paid Spotify account.

### Optional Spotify catalog API

The backend implements the Spotify **Client Credentials** flow for public catalog queries. It does not connect a listener's private account or provide artist stream totals, royalties, or Spotify for Artists analytics.

To enable it, use an eligible app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), configure `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` on the backend, and restart/redeploy. Development-mode API access currently requires the app owner to have Premium; check [Spotify's current requirements](https://developer.spotify.com/documentation/web-api/concepts/quota-modes) before setting it up.

Without credentials, `/api/music/status` reports Spotify catalog search as false and API search returns `SPOTIFY_NOT_CONFIGURED`. Embedded players still work. Some Spotify endpoints, such as artist top tracks, can be unavailable under the app's access mode.

### Apple Music / iTunes

The backend calls Apple's iTunes Search API for US music catalog results. Search for songs or albums and open official store links; play a preview where Apple supplies a `previewUrl`.

This is catalog search with promotional previews. It does not connect an artist's Apple account, import their library, provide full-song streaming, or report plays/revenue. Album results may have no playable preview. Results are cached for about five minutes to reduce repeated requests.

## API reference

Local base: `http://localhost:3001/api`  
Hosted base: `https://artist-hub-api.onrender.com/api`

Authenticated requests use `Authorization: Bearer <Artist Hub JWT>`. The frontend's shared Axios client adds the saved login token. OAuth callbacks are public entry points protected by state/completion checks rather than a browser-supplied bearer header.

| Method and path, after `/api` | Authentication | Purpose |
| --- | --- | --- |
| `GET /health` | Public | Server health response. |
| `POST /auth/register` | Public | Register an email/password account. |
| `POST /auth/login` | Public | Sign in and return an application JWT. |
| `GET /auth/google` | Public | Start Google sign-in. |
| `GET /auth/google/callback` | OAuth state | Finish Google's server callback. |
| `POST /auth/google/complete` | Completion proof | Exchange a temporary login completion credential. |
| `GET /auth/me` | Signed in | Current account. |
| `GET /users/profile` | Signed in | Account profile. |
| `PUT /users/profile` | Signed in | Legacy account-profile update endpoint. |
| `GET /artists` | Public | Legacy artist-account catalog. |
| `GET /products` | Public | Saved products/catalog data. |
| `GET /search?q=MellaVoss` | Public | Search saved database content, including public artist pages. |
| `GET /music/status` | Public | Integration configuration flags, without secrets. |
| `GET /music/itunes/search?query=Sade&kind=album` | Public | Live Apple catalog lookup; `kind` is `song` or `album`. |
| `GET /music/search?query=Sade&type=track` | Public | Optional Spotify catalog search. |
| `GET /music/spotify/artist/:id` | Public | Optional Spotify artist catalog. |
| `GET /music/spotify/featured` | Public | Optional configured featured Spotify artist. |
| `POST /youtube/connect` | Signed in | Begin channel authorization with a browser challenge. |
| `GET /youtube/callback` | OAuth state | Google's YouTube authorization callback. |
| `POST /youtube/complete` | Signed in + verifier | Finish linking the channel to the initiating account. |
| `GET /youtube/connection` | Signed in | Private connected channel overview. |
| `DELETE /youtube/connection` | Signed in | Remove that user's connection. |
| `GET /artist-pages/mellavoss` | Public | Public MellaVoss profile and safe public video data. |
| `POST /artist-pages/mellavoss` | Matching connected-channel owner | Create the first artist page. |
| `GET /artist-pages/mellavoss/owner` | Signed in | Check whether the current user manages the page. |
| `PUT /artist-pages/mellavoss` | Page owner | Save `bio`, `genre`, and `website`. |

These examples make read-only requests:

```bash
curl http://localhost:3001/api/health
curl 'http://localhost:3001/api/search?q=MellaVoss'
curl 'http://localhost:3001/api/music/itunes/search?query=Sade&kind=album'
curl http://localhost:3001/api/music/status
```

An empty local database can legitimately return no search results. A local artist-page request returns 404 until that page is created in the local database.

## Database and privacy

Main Mongoose models live in `backend/models`:

| Model | Stores |
| --- | --- |
| `User` | Login accounts and legacy profile/catalog relationships. |
| `Product`, `SocialPost`, `Order` | Existing commerce and community data structures. Their presence does not mean every related frontend action persists or completes checkout. |
| `ArtistPage` | Separate public artist identity, owner reference, bio, genre, website, channel ID, and initial profile image. |
| `YouTubeConnection` | Per-user channel reference and encrypted Google access/refresh credentials. |
| `YouTubeAuthorization` | One-use state/completion records with expiration and browser challenge. |
| `GoogleLoginCode` | Short-lived Google login completion records. |

YouTube credentials are stored separately from public user/artist responses and encrypted with AES-256-GCM. Authorization records expire and are checked for expiration even before database TTL cleanup. Callback codes are excluded from the server's normal request logger.

The private connection overview and public artist overview use separate response shapes. Public artist responses do not include owner account identifiers, account email, or Google credentials. Changes to credential storage, profile projections, or video visibility should preserve that separation.

## Render hosting

The current deployment has two services connected to **master**:

| Setting | Static frontend | Web-service backend |
| --- | --- | --- |
| Service name | `artist-hub` | `artist-hub-api` |
| Root directory | Repository root | Repository root |
| Build command | `npm ci --prefix frontend && npm run build --prefix frontend` | `npm ci --prefix backend --ignore-scripts` |
| Publish directory | `frontend/build` | Not applicable |
| Start command | Not applicable | `node backend/server.js` |
| Main configuration | `REACT_APP_API_URL=https://artist-hub-api.onrender.com/api` | Backend environment variables below |

For the backend, set `NODE_ENV=production`, `NODE_VERSION=22`, `CLIENT_URL=https://artist-hub-frontend.onrender.com`, the production `MONGO_URI`, and a stable private `JWT_SECRET`. Add the Google credentials and both Render callback URLs shown earlier. Spotify credentials are optional.

Set secrets in Render's environment settings. Production does not automatically read the local `backend/.env`. Never put database credentials or provider secrets in the static frontend's environment.

For React deep links, configure a frontend rewrite from `/*` to `/index.html` with action **Rewrite**. This lets a direct visit to `/artist/mellavoss` or `/connections` load the React router. It does not turn `/api` into a backend proxy; the frontend still needs its explicit backend API URL.

Push changes to the correct remote and `master`. Auto-deploy builds the new commit. Check Render's Events/Deploys until the deployment is **live**, then verify the homepage and backend health response. A queued or building deployment is not a finished release.

When a free backend is waking up, wait three to five minutes and retry. Some frontend requests can time out sooner than that. Changing `REACT_APP_API_URL` requires a new frontend build because the address is bundled at build time.

The earlier `artist-hub-ebw6.onrender.com` address remains in legacy code as an allowed origin; the addresses at the top of this README describe the current split deployment.

## Tests and build checks

From the repository root after dependency installation:

```bash
# Focused backend tests with mocked providers/database models.
node --test backend/test/youtube.test.js backend/test/artistPages.test.js

# Frontend production build.
npm --prefix frontend run build

# Whitespace/conflict-marker check on your working changes.
git diff --check
```

The current backend suite contains 14 tests covering encrypted credentials, authorization ownership, state/completion replay, expiration, refresh behavior, disconnect behavior, artist-page ownership, link validation, and public/private video separation. These tests do not make a real Google authorization request or require a production database.

The legacy `npm test` script in `backend/package.json` is a placeholder that exits with an error. Use the explicit `node --test` command above. Existing frontend lint warnings may appear during a successful build; review newly introduced warnings separately.

For a combined dependency installation and frontend production build, the root `npm run build` script installs both folders and builds the frontend. For local development, keep using the two-terminal startup above.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| External drive path does not exist | Mount `lefty` in Finder, then open `/Volumes/lefty/leftyDevelopment/artist-hub`. |
| Backend exits immediately | Check `backend/.env`, `MONGO_URI`, whether MongoDB is running, and Atlas database credentials/network access. |
| Health responds but search fails | The HTTP health response is not a complete database readiness check. Inspect backend logs and test a database-backed endpoint. |
| Homepage loads but API features fail | Confirm the backend is running and `REACT_APP_API_URL` includes the correct origin and `/api`. |
| Render API request returns HTML instead of JSON | The request may be hitting the static frontend or its SPA rewrite. Use the backend URL. |
| Browser reports a CORS error | Set backend `CLIENT_URL` to the frontend origin. The code also explicitly permits `http://localhost:3000`; a different development port/origin needs an allowed-origin change. |
| Google says `redirect_uri_mismatch` | Register the exact callback for the correct OAuth web client and check which callback the backend is using. Login and YouTube use different paths. |
| Google says the developer has not given access | In External / Testing mode, add the selected channel's Google account to Audience → Test users. |
| Google sign-in says unavailable | Check the full Google client ID, Google client secret, and signing secret on the backend, then restart/redeploy. |
| YouTube says the API is disabled | Enable YouTube Data API v3 in the project that owns the OAuth client. |
| No YouTube channel is found | Choose the account or Brand Account that actually manages a YouTube channel. |
| YouTube asks to reconnect | A grant may have expired or been revoked; Testing mode can expire refresh tokens after seven days. Changing `JWT_SECRET` also breaks existing encrypted credentials. |
| Connection expires during setup | Restart with Connect/Reconnect from the same browser session; avoid old authorization URLs. |
| Channel shows zero videos | Confirm there are uploads on that channel. Public artist pages exclude private/unlisted videos and check only the recent upload window. |
| Counts do not update instantly | Allow for the app's roughly one-minute cache and YouTube's own reporting delays. |
| Edit artist profile is missing | Sign in as the account that created the public artist page. A matching email on another account does not transfer ownership. |
| A different artist cannot create a public page | Generic artist-page onboarding is not implemented; public publishing is currently specific to MellaVoss. |
| Spotify search is unavailable | Use the embedded player, or configure eligible Spotify developer credentials. Premium/developer access is a separate Spotify requirement. |
| iTunes result has no audio | Apple did not provide a preview for that item; use the store link. Album results often lack previews. |
| Sample post/bag changes disappear | Preview interactions are not the real persistent catalog or checkout. |
| A fresh local database has no MellaVoss page | Production records are not in the code checkout. Connect/create against the local database, or use the hosted profile. |

Do not post `.env` contents, database connection strings, access tokens, or client secrets in issues, screenshots, or chat. Share error messages with credential values removed.

## Project map

```text
artist-hub/
├── README.md
├── package.json                    # Root build and legacy convenience scripts
├── frontend/
│   ├── public/                     # Icons, studio artwork, static assets
│   ├── src/
│   │   ├── App.js                  # Hub and artist-specific route selection
│   │   ├── components/discover/
│   │   │   ├── ArtistProvider.js   # Loads the saved MellaVoss public profile
│   │   │   ├── DiscoverProvider.js # Sample audio, preview bag/community state
│   │   │   └── MusicIntegrations.js
│   │   ├── components/layout/Layout.js
│   │   ├── pages/
│   │   │   ├── HomePage.js
│   │   │   ├── DiscoverPages.js    # Multi-artist preview pages and search
│   │   │   ├── ArtistPages.js      # Separate real artist pages and feature card
│   │   │   ├── ConnectionsPage.js  # Private YouTube connection UI
│   │   │   ├── LoginPage.js
│   │   │   └── GoogleCallbackPage.js
│   │   ├── data/discover.js        # Sample artists/releases/products/posts
│   │   ├── redux/                  # Shared application/account state
│   │   └── services/api.js         # Backend API address and request client
│   └── .env                        # Local browser-safe configuration; ignored
└── backend/
    ├── server.js                   # Express routes, CORS, startup
    ├── config/database.js          # MongoDB connection
    ├── controllers/authController.js
    ├── middleware/auth.js          # Application JWT authentication
    ├── models/                     # MongoDB schemas
    ├── routes/
    │   ├── auth.js
    │   ├── search.js
    │   ├── music.js                # Spotify and iTunes integrations
    │   ├── youtube.js              # Private channel authorization/overview
    │   └── artistPages.js          # Public artist page and owner updates
    ├── services/youtube.js         # Google tokens, encryption, API requests
    ├── test/                       # Focused Node test suites
    ├── data/seed.js                # Destructive sample-data reset
    └── .env                        # Local backend secrets; ignored
```

## What comes next

The product direction is to help artists review and share their work while fans find everything in one place. The next implementation steps are:

1. General self-service public artist-page creation, with per-artist slugs and ownership.
2. Release management for real albums/singles, artwork, and verified streaming links.
3. Real merchandise management, inventory, checkout, and fulfillment connections.
4. Persistent community posts, comments, likes, moderation, and authorization.
5. A separate YouTube Analytics integration for watch time and audience reports, with appropriate consent.
6. Instagram, Facebook, TikTok, ticketing, and other provider integrations based on their actual APIs and permissions.
7. Public-launch preparation for Google OAuth, with required branding/verification and provider policy review.

The existing site is a web app hosted with a static frontend and an API backend. A mobile app can be a later client of the same backend; Expo is not required to run this version.
