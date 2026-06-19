# AddressIQ — US Address Validator

A full-stack web app that autocompletes and validates US addresses using the Smarty API, stores user records in SQLite, and lets users choose between their entered address and the standardized USPS version.

## Features

- **Address autocomplete** — suggestions appear as you type using Smarty Autocomplete Pro
- **Address validation** — verifies the address against the USPS database via Smarty Street Address API
- **Side-by-side comparison** — shows entered address vs. USPS-standardized address
- **User records** — saves name, age, and chosen address to a local SQLite database
- **Saved records table** — view all previously submitted records

## Tech stack

- **Backend** — Node.js, Express
- **Database** — SQLite via built-in `node:sqlite` (no compilation required)
- **Frontend** — plain HTML, CSS, JavaScript (no framework)
- **APIs** — Smarty US Autocomplete Pro + Smarty US Street Address

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/nehalakshme/form-address-validator-.git
cd form-address-validator-
```

### 2. Install dependencies

```bash
npm install
```

### 3. Get Smarty API credentials

1. Register for a free account at [smarty.com](https://www.smarty.com)
2. Go to **API Keys** in your dashboard
3. Copy your **Auth ID** and **Auth Token**

### 4. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your credentials:

```
SMARTY_AUTH_ID=your_auth_id_here
SMARTY_AUTH_TOKEN=your_auth_token_here
PORT=3000
```

### 5. Start the server

```bash
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Enter your **name** and **age**
2. Start typing a street address — autocomplete suggestions will appear
3. Click a suggestion or finish typing, then fill in city, state, and ZIP
4. Click **Validate Address**
5. If the USPS version differs from what you entered, both are shown — pick which one to save
6. Click **Save** to store the record
7. Click **View Saved Records** to see all submissions

## Project structure

```
address-validator/
├── server.js        # Express server — autocomplete + validation + DB routes
├── database.js      # SQLite setup and query helpers (node:sqlite)
├── package.json
├── .env             # Your credentials (git-ignored)
├── .env.example     # Credential template
├── .gitignore
├── README.md
└── public/
    └── index.html   # Single-page UI (HTML/CSS/JS)
```

## API routes

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/autocomplete?search=` | Proxy to Smarty Autocomplete Pro |
| POST | `/validate-address` | Validate address via Smarty Street API |
| POST | `/save-user` | Save user record to SQLite |
| GET | `/users` | Fetch all saved records |

## Notes

- The `users.db` SQLite file is created automatically on first run and is git-ignored
- API credentials are never exposed to the browser — all Smarty calls go through the Express backend
- Node.js v22 or later required (uses built-in `node:sqlite`)
