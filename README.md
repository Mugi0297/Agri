# THENI UZHAVU – AI SMART AGRICULTURE

> **Smart Farming. Smarter Theni.** | **நவீன வேளாண்மை. வளமான தேனி.**

A bilingual (**English & தமிழ்**) smart agriculture web platform built exclusively for farmers in **Theni District, Tamil Nadu**. Built with **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js**, JSON reference data and MySQL-backed Export & Import enquiry management (no React/Angular/Vue or IoT dependencies).

---

## Key Features

- **100% Bilingual (English ↔ தமிழ்):** Centralized dictionary (`public/js/i18n.js`) switches all menus, forms, buttons, placeholders, alerts, and dynamic results between English and Tamil without reloading the page (`localStorage` persists choice).
- **Tamil & English Voice Assistance (`public/js/voice.js`):**
  - Speech-to-Text microphone input (`ta-IN` and `en-IN`) with editable transcript before sending.
  - Text-to-Speech **Read Page**, **Pause**, **Resume**, and **Stop** controls.
  - **Global Voice Drawer** accessible across all 15 pages for spoken navigation and assistance.
- **3 Selectable Green Themes:** Switch globally between **Emerald Harvest**, **Forest Pine**, and **Paddy Olive** in the navigation topbar.
- **10 Covered Theni Localities:** Theni (Allinagaram), Periyakulam, Bodinayakanur, Cumbum, Uthamapalayam, Andipatti, Chinnamanur, Veerapandi, Megamalai (Highwavys), and Kadamalaikundu - Myladumparai.
- **Honest Live vs Demo Reference Modes:** Never fabricates AI diagnoses, weather telemetry, or live market prices. Clearly indicates when live keys (`GEMINI_API_KEY`, `DATA_GOV_API_KEY`) or internet access are unavailable and switches cleanly to local Reference Library / Demo Reference modes.
- **13 Local Agricultural Assets:** Custom crop, soil, and Theni valley photos stored locally under `public/images/`.

---

## Included Modules (15 Complete Pages)

| Category | Page | Description |
|---|---|---|
| **Core** | `index.html` | Bilingual overview, Theni highlights, and quick module navigation |
| | `login.html` | Farmer registration & 1-click Demo Role Login (`farmer`, `officer`, `admin`) |
| | `farmer-dashboard.html` | Saved crops, farm profile summary, quick shortcuts, and recent tickets |
| **AI & Soil** | `crop-recommendation.html` | Locality, soil, season, water & farm-size scoring across **35 Theni crops** |
| | `disease-detection.html` | Leaf photo upload (`JPG/PNG/WEBP <= 5 MB`) with **Gemini 2.5 Flash** Vision + 6 Reference Guides fallback |
| | `soil-fertilizer.html` | **5 Theni soil types**, NPK nutrient plans, 3 organic amendments & 2 district soil labs |
| | `chatbot.html` | Multi-turn natural AI Agriculture Assistant with Tamil & English voice input/output |
| **District Info** | `weather.html` | Locality-wise Open-Meteo coordinates forecast + rain/wind/humidity spraying alerts |
| | `market.html` | Live Agmarknet support (`DATA_GOV_API_KEY`) + 7-market / 13-commodity Demo Reference board |
| | `major-crops.html` | Searchable encyclopedia of all **35 regional crops** in English & Tamil |
| | `schemes.html` | **7 Tamil Nadu & Central schemes** with benefits, eligibility & documents checklist |
| | `export-import.html` | Separate export/import dashboards, searchable bilingual product catalogues, destination/origin references, official-document guides, private MySQL enquiries, farmer status tracking and administrator review |
| **Support & Admin** | `farmer-assistance.html` | Submit & track farmer support requests |
| | `officer-dashboard.html` | Agricultural Officer workspace to review & respond to farmer queries |
| | `admin-dashboard.html` | Manage schemes, notifications, and reference mandi rates |

---

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (Responsive Mobile / Tablet / Desktop)
- **Backend:** Node.js, Express.js (`4.x`), Multer (`1.4.x`), dotenv (`16.x`)
- **Storage:** Server-side JSON reference data (`data/` + `utils/jsonStore.js`); MySQL for Export & Import products, country profiles, documentation, enquiries and status history; `localStorage` for theme, language, saved crops and signed demo session only (no passwords)
- **Security:** Password hashing via Node.js `crypto.scrypt`, 10-digit phone normalization, Multer file type/size validation, environment keys isolated in `.env`
- **External APIs (Optional / Key-Gated):**
  - Google Gemini (`gemini-2.5-flash`) for AI Vision & Chatbot
  - Open-Meteo for locality weather
  - `data.gov.in` Agmarknet API for live mandi rates
  - Browser Web Speech API (`SpeechRecognition` & `speechSynthesis`)

---

## Project Structure

```text
THENI-UZHAVU-AI-SMART-AGRICULTURE/
├── server.js                  # Express entry point & REST route mounting
├── package.json               # Project dependencies & npm scripts
├── START.bat                  # Windows one-click launcher
├── .env.example               # Sample environment configuration
├── .gitignore                 # Excludes node_modules, .env, uploads, runtime state, archives
├── routes/
│   ├── auth.js                # Login, registration & 1-click demo accounts
│   ├── theniData.js           # Localities, 35 crops, soil, schemes, notifications, guides
│   ├── ai.js                  # Crop recommendation, Gemini Vision disease detect & AI chat
│   ├── weather.js             # Open-Meteo locality weather & spray advisory
│   ├── market.js              # Live Agmarknet feed & demo market rates
│   ├── exportImport.js        # Agricultural export-import guide & enquiries
│   ├── requests.js            # Farmer assistance ticket lifecycle
│   └── admin.js               # Admin scheme, notification & market reference controls
├── utils/
│   ├── authHelper.js          # crypto.scrypt password hashing & sanitization
│   └── jsonStore.js           # Atomic JSON read/write helper
├── data/                      # Local JSON datasets (crops, localities, schemes, soil, guides, market, export-import)
└── public/
    ├── *.html                 # 15 responsive frontend pages
    ├── css/styles.css         # Emerald Harvest, Forest Pine & Paddy Olive themes + voice UI
    ├── images/                # 13 local agricultural & crop reference JPG images
    └── js/
        ├── app.js             # Shared shell, sidebar, theme switcher, global voice bar
        ├── i18n.js            # Centralized English <-> Tamil dictionary
        ├── voice.js           # Tamil/English SpeechRecognition & speechSynthesis controls
        └── pages/*.js         # Page-specific controllers (15 modules)
```

---

## Getting Started (Local Setup)

### Option 1: Windows One-Click (`START.bat`)
1. Extract the ZIP archive or clone the repository.
2. Double-click **`START.bat`**. It automatically runs `npm install` (if `node_modules` is missing), creates `.env` from `.env.example` if needed, starts the server on port `3000` (or the next free port), and opens your browser.

### Option 2: VS Code / Terminal
1. Install **Node.js 18+**.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add optional API keys:
   ```env
   PORT=3000
   GEMINI_API_KEY=your_gemini_api_key_here
   DATA_GOV_API_KEY=your_data_gov_api_key_here
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=theni_app
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DATABASE=theni_uzhavu
   SESSION_SECRET=use-a-long-random-secret
   ADMIN_INITIAL_PASSWORD=use-a-unique-password-of-at-least-12-characters
   ```
   - `GEMINI_API_KEY`: Required for live Gemini AI Crop Disease Detection & live AI Assistant ([Google AI Studio](https://aistudio.google.com/apikey)).
   - `DATA_GOV_API_KEY`: Optional, for live Theni District Agmarknet market prices ([data.gov.in](https://data.gov.in/)).
   - MySQL 8 is required for Export & Import. Create the database and an application user with permission to create/alter tables and read/write rows in that database. The application creates and seeds its Export & Import tables on first API use; it does not create the MySQL server or database.
   - Set `SESSION_SECRET` to a random secret of at least 32 characters for stable signed sessions. Production startup rejects a missing/short secret. A random development-only secret is generated when omitted; sessions then expire when the process restarts.
   - In production, set `ADMIN_INITIAL_PASSWORD` (12+ characters). The seeded demo admin is disabled in production; this password provisions the administrator identity. Public demo-admin login works only in development and must not be used to protect a production deployment.
4. Start the server:
   ```bash
   npm start
   ```
   *(Or `npm run dev` for watch mode during development.)*
5. Open **`http://localhost:3000`** in **Google Chrome** or **Microsoft Edge** (recommended for Tamil & English Web Speech voice support).
   - **Demo Login Passcode:** `Theni@2026` (or use the 1-click Demo Sign-In cards on `login.html`).

---

## Deploy to Vercel

1. Create a database on a hosted MySQL 8 server that accepts connections from Vercel. Give the app user permission to create tables and read and write rows in that database. The app creates its tables on first use.
2. From this project folder in PowerShell, sign in and link the folder. Select your Vercel scope and create or select the project. The framework preset is **Express** and the project root is this folder.

   ```powershell
   npx.cmd vercel login
   npx.cmd vercel link
   ```

3. In the Vercel project, open **Settings ? Environment Variables**. Add these to **Production**, and to **Preview** if you plan to test a preview deployment. Use a separate database for previews if you want to keep their records separate.

   | Variable | Value |
   | --- | --- |
   | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` | Hosted MySQL connection details. MySQL port defaults to `3306`. |
   | `MYSQL_SSL`, `MYSQL_SSL_CA` | Set `MYSQL_SSL=true` when your provider requires TLS. Set `MYSQL_SSL_CA` to the provider's CA certificate if required. |
   | `SESSION_SECRET` | Random secret of at least 32 characters. Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` to generate one locally. |
   | `ADMIN_INITIAL_PASSWORD` | A unique password of at least 12 characters for `admin@theniagri.demo`. |
   | `OFFICER_INITIAL_PASSWORD` | A unique password of at least 12 characters for `officer@theniagri.demo`. Set this if you need officer access. |
   | `GEMINI_API_KEY` | Enables live AI chat and leaf image analysis. |
   | `DATA_GOV_API_KEY` | Enables live Agmarknet market prices when available. |

4. Deploy, then open the URL printed by the CLI. Check `/api/health`, sign in at `/login.html`, and submit a test assistance request or trade enquiry.

   ```powershell
   npx.cmd vercel deploy --prod
   ```

   For a preview, run `npx.cmd vercel deploy`. Vercel serves the frontend from `public/` and runs the Express API in a function. [Vercel Express deployment guide](https://vercel.com/docs/frameworks/backend/express).

Vercel starts from the bundled reference and seed data. Existing local accounts, assistance requests, and dashboard edits are stored in `data/runtime-*.json` and require a separate migration if you want them in the hosted database. Those files and local environment settings are excluded from uploads. Initial passwords apply when the seeded accounts are provisioned. Leaf photo uploads accept files up to 4 MB.

## REST API Overview

- `GET /api/health` — Server status check
- `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/demo-login`, `GET /api/auth/demo-accounts`
- `GET /api/localities`, `GET /api/crops`, `GET /api/soil-fertilizer`, `GET /api/schemes`, `GET /api/notifications`, `GET /api/disease-guides`
- `GET /api/ai-status`, `POST /api/recommend-crop`, `POST /api/disease-detect`, `POST /api/chat`
- `GET /api/weather?locality=theni`
- `GET /api/market-prices`
- `GET /api/export-import?q=&category=&country=` — MySQL-backed product, country and documentation catalogue
- `POST /api/export-import/enquiries/export`, `POST /api/export-import/enquiries/import` — Authenticated enquiry creation with unique references and initial status history
- `GET /api/export-import/enquiries/export`, `GET /api/export-import/enquiries/import` — Signed-in farmer’s own enquiries; administrators can add `?scope=all`
- `GET /api/export-import/enquiries/{export|import}/{referenceNumber}` — Owner/admin enquiry detail and status history
- `PATCH /api/export-import/enquiries/{export|import}/{referenceNumber}/status` — Administrator-only status updates
- `/api/requests` & `/api/admin` — Ticket & administration workflows

Export/import catalogue notes are general guidance, not verified current admissibility requirements. Product readiness, permits, certification, market access, tariff classification and labelling vary by shipment. Confirm the current rules with the linked Indian and destination-country authorities before committing to a transaction. An enquiry is not an export/import order. The built-in demo accounts are for local testing only, not production administrator identities.

---

## Pushing to GitHub

To upload this project to your own GitHub repository:

```bash
git init
git add .
git commit -m "Initial commit: Theni Uzhavu AI Smart Agriculture platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

> `.gitignore` automatically keeps `node_modules/`, `.env`, `uploads/`, runtime JSON state, and `.zip`/`.pptx`/`.pdf` exports out of your repository.

---

## License

MIT License
