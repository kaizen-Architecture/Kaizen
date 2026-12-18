# <img width="32px" src="./public/kaizen.png" alt="Kaizen"></img> Kaizen

### 🚀 Created and Maintained by [d4nj3s](https://github.com/danjes)

**Kaizen** is a modern, premium self-hosted **manga downloader** and **manga manager**. Acting as the ultimate **Kaizoku alternative** and successor, this project was born to continue the legacy of the original **Kaizoku** codebase, which was abandoned by its creator. Kaizen introduces a complete visual overhaul, advanced responsiveness, and a smart scheduling system to keep your library always up to date.

![Kaizen Dashboard](./screenshots/dashboard.png)

## 🌐 Kaizen Ecosystem & Official Repositories

The Kaizen architecture is composed of open-source repositories designed to work seamlessly together:

| Repository | Description | Type |
|---|---|---|
| 🏠 **[Kaizen](https://github.com/kaizen-Architecture/Kaizen)** | Main application: web dashboard, scraper orchestration, multi-user management, and high-speed REST API. | Core Server |
| ⚙️ **[kaizen-mangal](https://github.com/kaizen-Architecture/kaizen-mangal)** | **Kaizen Core**: the scraping & download engine. Pure-Go static fork of the discontinued `metafates/mangal` v4.0.6 with browser TLS impersonation, persistent cookies, challenge solvers with circuit breaker, fail-closed CBZ integrity, and JSON automation contracts. | Scraping Engine |
| 📲 **[Kaizen iOS App](https://github.com/kaizen-Architecture/Kaizen-iOS-App)** | Native SwiftUI client (iOS 26+) to browse, read, and manage your Kaizen library. Distributed as an `.ipa` for sideloading (AltStore / Sideloadly / SideStore). | Native iOS Client |
| 📱 **[Kaizen Manga Paperback Integration](https://github.com/kaizen-Architecture/Kaizen-Manga-Paperback-Integration)** | Official [Paperback (iOS)](https://paperback.moe) extension. Stream `.cbz` chapters directly, read on iPhone/iPad, and synchronize reading progress in real time. | iOS Reader Extension |
| 🤖 **[kaizen-ai-gateway](https://github.com/kaizen-Architecture/kaizen-ai-gateway)** | Multi-LLM gateway (OpenAI, Anthropic, Gemini, DeepSeek, Azure, Ollama, Bedrock) powering AI scraper generation and diagnostics. | AI Gateway |

```mermaid
flowchart LR
  iOS["Kaizen iOS App"] -->|REST v1| K["Kaizen Server"]
  PB["Paperback Extension"] -->|REST v1| K
  K -->|CLI + JSON contracts| C["Kaizen Core (kaizen-mangal)"]
  K --> AI["kaizen-ai-gateway"]
  C -->|Lua scrapers| S["Manga sources"]
```

## ✨ Features

- **⚙️ Kaizen Core (kaizen-mangal)**: Since v2.0.0 Kaizen runs exclusively on [kaizen-mangal](https://github.com/kaizen-Architecture/kaizen-mangal) (legacy `mangal` v4.0.6 retired). Managed from **Settings > Kaizen Core** with:
  - **Autonomous in-place updater**: SHA-256 + contract-verified binary updates into `/config/bin/kaizen-mangal` (no image rebuild needed).
  - **Periodic compatibility checker** against the core's `version --json` contract, plus ISP-block self-healing.
  - **TLS fingerprint profile selector** (`chrome_133`, `chrome_131`, `firefox_135`, `safari_16_0`, `none`) and configurable export format.
- **📲 Native iOS App**: Dedicated REST v1 endpoints power the [Kaizen iOS App](https://github.com/kaizen-Architecture/Kaizen-iOS-App) (library, reader, CBZ download, reading progress, Better Source Advisor progress).
- **🧭 Better Source Advisor**: Under **Settings > Maintenance**, compares the effective max chapter across sources (prioritizing series you are reading) and suggests better/releasing sources with live background progress.
- **📦 Batch Chapter Operations**: Range / multi-select actions in the Web UI with REST v1 + tRPC parity, and per-chapter download source tracking.
- **🧹 Orphaned Manga Tools**: Orphaned filter, batch migration to new sources, and automatic pruning of removed scrapers on sync.
- **🛡️ Deterministic Circuit Breaker**: Halts retry loops after 3 consecutive failures with a 24h cooldown and 1-click Reset & Retry.

- **🚀 Premium UI/UX**: A stunning "Glassmorphism" interface based on Mantine UI v5, featuring curated themes, responsive design, and fully localized elements.
- **🎨 Modular Theme System & Anti-Flicker Hydration**: Customizable themes (Kaizen vs. Default) with zero-flicker SSR hydration, pre-render blocking background scripts, and automatic system color scheme detection.
- **📖 Integrated Web Reader**: Read your downloaded manga directly in your browser with support for LTR, RTL, and Vertical/Cascade reading directions, image fitting modes (fit to screen, fit to width, original), continuous gapless scroll, and immersive fullscreen view (toggleable via double-click, hotkeys, or dedicated controls). Settings are automatically saved across chapters for a seamless reading experience.
- **👤 Dedicated Per-User Settings**: Global server configuration is restricted to Management (`SUPERADMIN` / `MANAGER`), while all user roles access a personal **User Settings** modal to customize appearance, API tokens, and account security.
- **🔌 Per-User AniList & Multi-Tracker Sync**: Connect personal AniList accounts per user to automatically scrobble read chapters in real-time, import existing reading progress, and export local library progress.
- **✦ Modular Reading List Recommendations**: Cross-references external reading lists (AniList today, extensible to MangaBaka, MyAnimeList, Kitsu) with your local Kaizen library and presents unadded titles with cover art, progress badges, and 1-click **"Add & Download"** actions.
- **🔍 Automated Chapter Integrity Auditing & BullMQ Queue**: Non-blocking background worker audit (`auditIntegrityQueue`) with low CPU concurrency limits that detects corrupted `.cbz` archives or HTML 403/404 error pages, purges bad disk files, and schedules automatic clean re-downloads.
- **🔄 Surgical Chapter Deletion & Range Redownload**: Manage individual chapters or select a custom range (e.g., Ch. 132 to 145) from the manga details view to purge disk files and re-trigger clean downloads.
- **🛡️ Instant Post-Download Validation Guard**: Real-time validation after `mangal` downloads that verifies archive structure and image integrity before committing chapters to the database.
- **📊 Advanced Analytics**: Real-time donut chart visualization of storage distribution by source, along with total library size tracking.
- **🔍 Intelligent Metadata Search**: Automated fallback search logic that leverages alternative titles (synonyms) from AniList and MangaDex to maximize matching success across all providers.
- **⚙️ Configurable Fallback Architecture**: Seamlessly switch or prioritize sequential API providers (**AniList First** vs. **MangaDex First**) dynamically directly from the user Settings menu.
- **✏️ Manual Metadata Control**: Surgical editing capabilities for covers (URLs or local uploads) and custom synopses with automated disk-level persistence.
- **📱 Ultra-Stable Layout Integration**: Verified horizontal and vertical viewport rendering logic to prevent mobile rotation panics.
- **🔗 Universal Reader Interoperability**: Automatic `cover.jpg` extraction for absolute native compatibility with **Kavita**, **Komga**, and other media servers.
- **📁 Extensible REST API**: Premium HTTP REST endpoints supporting advanced filtering (`genre`, `author`, `status`), real-time computed read progress states, secure transaction-level updates (`PATCH` actions) via Bearer tokens, and in-memory direct reading page extraction from `.cbz` files (fully optimized for integrations like **Paperback**). Features an interactive Swagger API playground and query builder at `/api-docs`.
- **🖥️ Real-time Server Log Viewer**: Integrated terminal under **Settings > Maintenance** allowing users to query, search, and live-filter server logs by level or preset tags, with dynamic runtime log-level switching.
- **📅 Smart Background Scheduler**: Optimized asynchronous concurrency checks preventing database saturation or rate-limiting.

## 📸 Interface Previews

| Dashboard | Library | Planner |
| :---: | :---: | :---: |
| ![Dashboard](./screenshots/dashboard.png) | ![Library](./screenshots/library.png) | ![Planner](./screenshots/planner.png) |

## 🔌 API Integration

Kaizen exposes a modular REST API that allows other applications to integrate with it. The API is documented interactively using Swagger.

### Getting Started

1. **Enable the API**: Log in to Kaizen, go to **Settings > Access Control**, and toggle **External REST API** to "On".
2. **Generate a Token**: Go to the **Accounts** (Users) page and generate an API Token for your specific user account.
3. **Authenticate**: Provide this Bearer token in the `Authorization` header of your HTTP requests.

```bash
curl -H "Authorization: Bearer YOUR_USER_API_TOKEN" http://localhost:3000/api/v1/mangas
```

### Documentation

You can view the full interactive OpenAPI (Swagger) documentation, test endpoints, and explore the schema by navigating to `/api-docs` on your Kaizen instance (e.g., `http://localhost:3000/api-docs`).

### 📖 Direct Reading & Page Streaming (Paperback Integration)

Kaizen supports extracting pages on-the-fly directly from downloaded `.cbz` files in local storage without extracting them to disk. 

📲 **Kaizen iOS App (native):** 👉 **[Kaizen-iOS-App](https://github.com/kaizen-Architecture/Kaizen-iOS-App)** — download the `.ipa` from Releases, sideload it, and log in with your server URL (e.g. `http://192.168.1.XX:3000`, Tailscale IP, or your HTTPS domain) and API token.

📱 **Paperback (iOS) Extension:** You can connect your library directly to the Paperback app on iOS using our official source extension:
👉 **[Kaizen Manga Paperback Integration](https://github.com/kaizen-Architecture/Kaizen-Manga-Paperback-Integration)**

* **Download Chapter (CBZ):** `GET /api/v1/mangas/{id}/chapters/{chapterId}/download`
* **Batch Chapter Operations:** `POST /api/v1/mangas/{id}/chapters/batch` (see `/api-docs` for supported actions).

* **List Pages (JSON):**
  `GET /api/v1/mangas/{id}/chapters/{chapterId}/pages`
  *Returns an ordered list of all pages in the chapter along with their direct image URLs.*
  
* **Stream Image (Binary):**
  `GET /api/v1/mangas/{id}/chapters/{chapterId}/pages?pageIndex={index}`
  *Streams the raw binary image (JPEG/PNG/WebP/GIF/BMP) with highly optimized cache headers directly to the reader.*

### 🖥️ Integrated Web Reader Controls

The built-in web reader supports advanced configuration for the ultimate reading experience:

* **Reading Direction**: Switch between LTR (Left-to-Right), RTL (Right-to-Left), and Vertical/Cascade (infinite scroll).
* **Fitting Modes**: 
  * *Fit Screen*: Automatically scale pages to fit the height of your viewport.
  * *Fit Width*: Scale pages to match the width of your screen (great for high-res screens and vertical reading).
  * *Original*: Display images in their original resolution.
* **Continuous Scroll (Gapless)**: When reading in Vertical mode, toggle gapless scrolling to join pages seamlessly.
* **Immersive Fullscreen View**: Toggle browser fullscreen mode cleanly (hiding the sidebars and headers) using:
  * The **Pantalla Completa** button in the sidebar or bottom navigation bar.
  * A **Double Click / Double Tap** anywhere on the reading canvas.
  * The **`F` / `f`** hotkey on your keyboard.
* **Settings Persistence**: All your preferences are stored locally in the browser and automatically applied to any chapter or manga you open next.

## 🚧 Features Currently in Staging (Preview)

The following features are active or currently being validated in the **Staging environment** (`docker pull d4nj3s/kaizen:staging-latest`):

* **🔔 Multi-Channel Notifications & Mobile Push (WhatsApp, Discord, Telegram)**: Modular provider-based notification system (`src/server/utils/notifications/`) supporting **WhatsApp (CallMeBot)**, **Discord Webhooks**, and **Telegram**. Dispatches real-time alerts when sources auto-deactivate after 5 consecutive failures (`SOURCE_DEACTIVATED`) or chapter downloads fail (`CHAPTER_DOWNLOAD_FAILED`), and alerts readers when requested series are ready or new favorite chapters arrive.
* **👥 Per-User Notification Preferences & Library Assignment**: Dedicated Notifications tab in User Settings allowing each user to configure their personal channels and subscription events. Added granular library assignment per account in `/users` with multi-tenant isolation support.
* **🧪 Isolated Scraper Test & Validation Suite**: Live test runner in the Fuentes (Sources) page that tests any scraper against a custom manga query, discovers chapters, downloads 1 sample chapter to a temporary folder (`os.tmpdir()`), validates CBZ archive image integrity, and automatically purges test files without cluttering the library or queues.
* **🤖 Seamless Error-Triggered AI Refinement**: Direct integration between the Scraper Test suite and the AI Refinement engine. If a test fails at any phase (Search, Chapters, or Pages), a 1-click **"Corregir con IA"** action feeds the error context to the AI generator to repair the `.lua` code and auto-retests the scraper upon completion.
* **🌐 Full i18n Localization for Scrapers & Testing**: Complete Spanish (`es`) and English (`en`) localization for all scraper creation, phase refinement, testing, and diagnostic workflows.
* **🤖 3-Phase Incremental AI Scraper Generator (v2.1.0)**: Advanced interactive scraper synthesizer that generates scrapers incrementally (`SearchManga` → `MangaChapters` → `ChapterPages`) using real HTML extraction, live progress checklists, automatic Lua syntax/runtime validation, and Dean Edwards JS unpacker injection.
* **🎯 Surgical Scraper Refinement Engine**: Single-phase scraper regenerator allowing users to selectively repair failing scraper phases without generating entire scrapers from scratch.
* **📂 Dynamic Tri-Tab Source Management**: Clean UI categorization separating sources into **Active Sources**, **Failed Sources**, and **Blacklist** tabs with dynamic visibility and automated retry workflows.
* **📊 Real-time BullMQ Dashboard & Queue Job Inspector**: Interactive monitoring for all 9 BullMQ system queues with drill-down modals, status filtering, job retry, and individual force-kill actions for stuck download tasks.
* **⚡ High-Speed Cover Disk-Caching & ETag 304 (Paperback Integration)**: Sub-millisecond thumbnail loading and cached 304 response streaming for remote readers and mobile apps.
* **🔒 Multi-LLM Cloud & Local Provider Gateway**: Native support for OpenAI, Anthropic, DeepSeek, Gemini, Azure AI Foundry/OpenAI, Ollama, and AWS Bedrock via Kaizen AI Gateway.
* **💾 Persistent Recent Downloads Queue**: Named Redis volume protection (`redis_data`) and database-backed fallback ensuring completed download history and stats survive container recreations.
* **🔗 Direct Manga Navigation**: Interactive links from download queues, failed job modals, and recent activity cards directly to manga detail pages.
* **🔮 AI Diagnostics & Self-Healing Engine (Roadmap Staging - Layer 2)**: Automated root-cause analysis for failed downloads and corrupted archives leveraging configured AI providers (OpenAI, Gemini, Anthropic, DeepSeek, Ollama). Features 1-click intelligent source migration and automatic title discrepancy fixing.

## 🔄 Migration & Compatibility

Kaizen is fully backward compatible with existing Kaizoku deployments. 

- **Environment Variables**: Use `KAIZEN_` as a prefix for all variables. If not found, the app automatically falls back to `KAIZOKU_` prefixes.
  - `KAIZEN_PORT` (falls back to `KAIZOKU_PORT`)
  - `KAIZEN_LOG_PATH` (falls back to `KAIZOKU_LOG_PATH`)
- **Database & Data**: All existing data and configurations from Kaizoku are preserved and fully compatible.
- **Persistent Volumes**: Two Docker Compose layouts are provided:
  - **Fresh Installations**: Use the default `docker-compose.yml` for pure brand consistency (uses `./kaizen/` or custom folders).
  - **Upgrading Legacy Kaizoku**: Use `docker-compose.kaizoku-upgrade.yml` to launch with existing `./kaizoku/` host mappings.

## 🚀 Quick Start & Deployment

Setting up Kaizen takes less than 2 minutes. Follow these 3 simple steps:

### Step 1: Create your `docker-compose.yml`

Create a new directory for Kaizen and save the following `docker-compose.yml` file:

```yaml
version: '3'

volumes:
  db:
  redis_data:

services:
  app:
    container_name: kaizen
    image: d4nj3s/kaizen:latest
    # To test preview features from staging, use:
    # image: d4nj3s/kaizen:staging-latest
    restart: unless-stopped
    environment:
      - DATABASE_URL=postgresql://kaizen:kaizen@db:5432/kaizen?connection_limit=25
      - KAIZEN_PORT=3000
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - PUID=1000
      - PGID=1000
      - TZ=Europe/Madrid
    volumes:
      # Map your host directories to the container paths:
      - ./manga:/data      # Where downloaded manga chapters (.cbz) will be stored
      - ./config:/config  # Persistent settings, custom scrapers, and database configs
      - ./logs:/logs      # Real-time server log access
    depends_on:
      db:
        condition: service_healthy
    ports:
      - '3000:3000'

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --save 60 1
    restart: unless-stopped
    volumes:
      - redis_data:/data
    ports:
      - '6379:6379'

  db:
    image: postgres:15-alpine
    restart: unless-stopped
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U kaizen']
      interval: 5s
      timeout: 5s
      retries: 5
    environment:
      - POSTGRES_USER=kaizen
      - POSTGRES_DB=kaizen
      - POSTGRES_PASSWORD=kaizen
    volumes:
      - db:/var/lib/postgresql/data
    ports:
      - '5432:5432'
```

#### 📁 Volume Mappings Explained

| Host Path | Container Path | Purpose |
|---|---|---|
| `./manga` (or `/path/to/your/storage`) | `/data` | **Manga Library**: Where `.cbz` files and series subfolders are stored. Kaizen automatically creates individual manga subfolders here. |
| `./config` (or `/path/to/your/config`) | `/config` | **Configuration**: Application settings, cache, and custom scrapers. |
| `./logs` (or `/path/to/your/logs`) | `/logs` | **Logs**: Live system logs viewable inside the dashboard. |
| `redis_data` *(Docker managed volume)* | `/data` *(inside Redis)* | **Queue State**: Persists recent download history and BullMQ queues across container updates. |

### Step 2: Start the Containers

Run the following command in the directory where your `docker-compose.yml` is located:

```bash
docker compose up -d
```

> [!NOTE]
> On the first run, database migrations and initial configurations run automatically. Wait ~15 seconds for the database and web app to become ready.

### Step 3: Initial Web Setup (Connecting your Library)

1. Open your browser and navigate to **`http://localhost:3000`** (or `http://YOUR_SERVER_IP:3000`).
2. Go to **Library** (Biblioteca) in the sidebar. You will be greeted with:
   > **"No library found — To be able to add new manga, you need to create a library"**
3. Click the **"Create a Library"** button.
4. In the **Library path** input, enter:
   ```text
   /data
   ```
   *(Since `/data` is the container directory mapped to your host's `./manga` folder).*
5. Click **Create**.
6. **(Optional) Bring Your Existing Library:** If you already have existing manga `.cbz` files inside that folder, click **"Import local library" (Bring Your Library)** on the Library page to automatically scan and index all your existing titles with metadata and covers.
7. Head to **Sources** or use the search bar to find any series and click **"Add & Download"**!

---

### Upgrading from Legacy Kaizoku

For existing Kaizoku deployments, launch directly using the dedicated backward-compatible layout to keep your existing `./kaizoku/` folders:

```bash
docker compose -f docker-compose.kaizoku-upgrade.yml up -d
```

## 🛠️ Development

### Requirements

- Node.js 18
- pnpm
- Docker
- [kaizen-mangal](https://github.com/kaizen-Architecture/kaizen-mangal) (Kaizen Core) available in `PATH`

### Getting Started

```bash
git clone https://github.com/kaizen-Architecture/Kaizen.git
cd Kaizen
cp .env.example .env
pnpm i
docker compose up -d redis db
pnpm prisma migrate deploy
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

## 🙏 Credits

Kaizen is a complete evolution of the original [Kaizoku](https://github.com/oae/kaizoku) by [@oae](https://github.com/oae), created and maintained by [d4nj3s](https://github.com/danjes). Following the archiving of the original project, Kaizen maintains and improves the codebase for the community.

Special thanks to [@metafates](https://github.com/metafates) for the original [mangal](https://github.com/metafates/mangal) engine, from which [kaizen-mangal](https://github.com/kaizen-Architecture/kaizen-mangal) is derived (MIT).
