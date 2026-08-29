# ROADGUARD — Phase 3: Main Backend (Node + Express + Supabase)

This is the service your **mobile app** and **dashboard** talk to. It stores
reports, calls the AI detection service, merges duplicates, and serves data.

```
backend-node/
├── server.js              <- Express app (all endpoints)
├── services/
│   ├── supabase.js        <- shared Supabase client
│   ├── detection.js       <- calls your FastAPI detection service
│   └── duplicate.js       <- haversine-based duplicate detection
├── schema.sql             <- paste into Supabase SQL Editor
├── .env.example           <- copy to .env and fill in
└── package.json
```

---

## SETUP (one time)

### 1. Create a free Supabase project

1. Go to https://supabase.com → **Sign up** (GitHub is easiest).
2. Click **New project** → pick a name (e.g. `roadguard`) → set a DB password → region `ap-south-1 (Mumbai)` → **Create**.
3. Wait ~2 min for it to provision.

### 2. Run the schema

1. In your Supabase dashboard, open **SQL Editor** (left sidebar).
2. Click **New query**.
3. Paste the entire contents of `schema.sql`.
4. Click **Run**.

### 3. Create the photo storage bucket

1. Go to **Storage** (left sidebar) → **New bucket**.
2. Name it exactly: `reports`
3. Set it to **Public bucket** → **Create**.

### 4. Get your API keys

1. Go to **Project Settings** (gear icon) → **API**.
2. Copy the **Project URL** and the **anon public** key.

### 5. Configure this backend

```
copy .env.example .env
```

Then open `.env` and paste your values:

```
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
```

---

## RUN IT

```
npm install
npm start
```

You should see:

```
🚧 ROADGUARD backend running on http://localhost:4000
```

> Make sure your **FastAPI detection service** (Phase 2) is also running on
> http://localhost:8000 first, so detection works.

---

## TEST IT (PowerShell)

First start the FastAPI service in another terminal (`cd backend && python main.py`),
then:

```powershell
# Create a report (photo + GPS)
curl.exe -X POST http://localhost:4000/reports `
  -F "photo=@C:\path\to\pothole.jpg" `
  -F "lat=17.7123" -F "lng=83.3012"

# List all reports
curl.exe http://localhost:4000/reports

# Update repair status
curl.exe -X PATCH http://localhost:4000/reports/<REPORT_ID>/status `
  -H "Content-Type: application/json" `
  -d '{\"status\":\"assigned\",\"assigned_team\":\"Team 7\"}'
```

---

## How duplicate detection works

When a new report comes in, the backend finds any existing report within
`DUPLICATE_RADIUS_METERS` (default 50m) using the haversine distance. If found,
it **merges** — it increments that report's `report_count` instead of creating
a new row, and returns `merged: true`.

---

## Status flow

```
reported -> verified -> assigned -> in_progress -> completed -> closed
```

---

## Next (Phase 4)

Build the Expo mobile app that:
1. Opens the camera
2. Captures GPS via Expo Location
3. POSTs to `http://<your-ip>:4000/reports`
4. Shows the detection + severity result
