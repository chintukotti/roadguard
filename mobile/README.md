# ROADGUARD — Mobile App (Expo / React Native)

The citizen-facing app: login → report road damage (camera or gallery) →
see your reports.

```
mobile/
├── App.js                    <- entry + navigation
├── package.json
└── src/
    ├── lib/
    │   ├── config.js         <- EDIT THIS: backend URL + Supabase keys
    │   └── supabase.js       <- Supabase client
    ├── context/
    │   └── AuthContext.js    <- login/logout/session
    └── screens/
        ├── LoginScreen.js    <- email/password login + signup
        ├── HomeScreen.js     <- "Report Damage" button + my reports list
        └── ReportScreen.js   <- camera/upload -> GPS -> submit -> result
```

---

## 0. PREREQUISITES (backend must be running first)

1. **FastAPI detection** running on http://localhost:8000  (`cd backend && python main.py`)
2. **Node backend** running on http://localhost:4000  (`cd backend-node && npm start`)
3. **Supabase** configured (schema + bucket + auth — see below)

---

## 1. Enable email auth in Supabase (one time)

1. Supabase dashboard → **Authentication** → **Providers** → **Email**.
2. Make sure **"Enable Email provider"** is ON.
3. For easy testing, turn OFF "Confirm email" (so sign-up works instantly).

---

## 2. Edit your config (MOST IMPORTANT)

Open `src/lib/config.js` and set:

```js
export const API_URL = "http://192.168.1.5:4000";      // your laptop's LAN IP
export const SUPABASE_URL = "https://xxxx.supabase.co"; // from Supabase
export const SUPABASE_ANON_KEY = "eyJ...";              // anon key
```

**Find your laptop's IP:** run `ipconfig` in a terminal → look for the
"IPv4 Address" of your Wi-Fi adapter (e.g. 192.168.1.5).

⚠️ Phone and laptop must be on the **same Wi-Fi**.

---

## 3. Install & run

```
cd mobile
npm install
npx expo start
```

Then:
- **On your phone:** install the **Expo Go** app (Play Store / App Store),
  scan the QR code shown in the terminal.
- Make sure your phone is on the same Wi-Fi as the laptop.

---

## 4. Test the flow

1. **Sign up** with any email + password (6+ chars).
2. Tap **Report Damage**.
3. Choose **Take Photo** or **Upload Image**.
4. Allow camera + location permissions.
5. Tap **Submit Report**.
6. You should see "Report submitted!" with the detected class + severity.
7. Go back — your report appears under **My Reports**.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Network request failed" | Your phone can't reach the laptop. Check: same Wi-Fi, correct IP in config.js, Windows Firewall allows Node (allow node.exe / port 4000). |
| Can't log in / sign up | Enable Email provider in Supabase Auth; disable "Confirm email" for testing. |
| Camera/photo doesn't open | Allow permissions in the Expo Go app (phone Settings → Expo Go → Permissions). |
| No GPS | Allow location permission; try outdoors (GPS needs open sky). |
| FormData upload fails | Make sure Node backend has `multer` installed (it does via package.json). |

---

## Windows Firewall (if "Network request failed")

If your phone can't reach the laptop, allow port 4000 through Windows Firewall:

```
netsh advfirewall firewall add rule name="Roadguard 4000" dir=in action=allow protocol=TCP localport=4000
```

(run in an Administrator terminal)
