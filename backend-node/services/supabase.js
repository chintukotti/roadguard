/**
 * ROADGUARD — Supabase client (single shared instance).
 */

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("\n❌ Missing Supabase config.");
  console.error("   Copy .env.example to .env and fill in SUPABASE_URL + SUPABASE_ANON_KEY.\n");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

module.exports = { supabase };
