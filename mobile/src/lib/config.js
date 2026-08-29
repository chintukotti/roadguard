/**
 * ROADGUARD — app configuration
 *
 * Edit these values before running.
 */

// ===========================================================================
// BACKEND URL — this is the MOST IMPORTANT setting.
//
// Your phone runs the app, but the backend runs on your LAPTOP.
// So "localhost" will NOT work from the phone — you must use your laptop's
// LAN IP address (e.g. http://10.0.4.70:4000).
//
// HOW TO FIND IT:
//   On your laptop, open a terminal and run:  ipconfig
//   Look for "IPv4 Address" under your Wi-Fi adapter (e.g. 10.0.4.70).
//
// IMPORTANT: phone and laptop must be on the SAME Wi-Fi network.
// ===========================================================================
export const API_URL = "http://10.0.4.70:4000"; // <-- CHANGE THIS (Node backend)

// The AI detection service (FastAPI). Used to detect damage BEFORE submitting.
// Same laptop, different port (8000).
export const DETECTION_URL = "http://10.0.4.70:8000"; // <-- CHANGE THIS (FastAPI)

// ===========================================================================
// SUPABASE — same values you put in backend-node/.env
// (Supabase dashboard -> Project Settings -> API)
// ===========================================================================
export const SUPABASE_URL = "https://rcrxoxrusfyuxlecpwor.supabase.co"; // <-- CHANGE THIS
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJjcnhveHJ1c2Z5dXhsZWNwd29yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwNzQ4MTgsImV4cCI6MjEwMjY1MDgxOH0.kxLbFljRX5alqcsjL1Bjdl36hlh_UFDnHKOR2zQ18p4"; // <-- CHANGE THIS
