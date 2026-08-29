/**
 * ROADGUARD — Main backend (Node.js + Express + Supabase)
 *
 * Phase 3. This is the service your mobile app and dashboard talk to.
 * It stores reports, calls the AI detection service, handles duplicate
 * merging, and serves dashboard data.
 *
 * Run:
 *   npm install
 *   npm start
 *
 * Endpoints:
 *   POST /reports             -> create a report (multipart: photo, lat, lng)
 *   GET  /reports             -> list all reports (for dashboard/heatmap)
 *   GET  /reports/:id         -> single report
 *   PATCH /reports/:id/status -> update repair status
 *   GET  /health              -> service status
 */

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const { supabase } = require("./services/supabase");
const { detectDamage } = require("./services/detection");
const { findDuplicate } = require("./services/duplicate");

const app = express();
app.use(cors());
app.use(express.json());

// Serve the municipal dashboard (static files)
app.use(express.static(path.join(__dirname, "dashboard")));

// Accept photo uploads in memory (photos are small; no need for disk)
const upload = multer({ storage: multer.memoryStorage() });

const PORT = process.env.PORT || 4000;
const DUPLICATE_RADIUS = Number(process.env.DUPLICATE_RADIUS_METERS || 50);

// ---------------------------------------------------------------------------
// Helper: pick the most severe detection (the "primary" damage)
// ---------------------------------------------------------------------------
function pickPrimaryDetection(detections) {
  if (!detections || detections.length === 0) return null;
  // detections are already sorted most-severe-first by the detection service
  return detections[0];
}

// ---------------------------------------------------------------------------
// Helper: reverse geocode lat/lng -> human-readable place name
// Uses OpenStreetMap Nominatim (free, no API key).
// ---------------------------------------------------------------------------
async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16`;
    const res = await fetch(url, {
      headers: { "User-Agent": "RoadGuard-Project/1.0 (student project)" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.display_name || null;
  } catch (err) {
    console.error("Reverse geocode failed:", err.message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// POST /reports — the core flow
// ---------------------------------------------------------------------------
app.post("/reports", upload.single("photo"), async (req, res) => {
  try {
    const { lat, lng, user_id, reporter_email } = req.body;
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return res.status(400).json({ error: "Valid lat and lng are required." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Photo is required." });
    }

    // Resolve the place name from the coordinates (for the dashboard)
    const placeName = await reverseGeocode(latitude, longitude);

    // 1. Run AI detection
    const detection = await detectDamage(req.file.buffer, req.file.originalname);

    let damageClass = null;
    let confidence = null;
    let severityScore = null;
    let severityLabel = null;

    if (detection && detection.detections && detection.detections.length > 0) {
      const primary = pickPrimaryDetection(detection.detections);
      damageClass = primary.class;
      confidence = primary.confidence;
      severityScore = primary.severity.score;
      severityLabel = primary.severity.label;
    }

    // 2. Duplicate check: find existing report within the radius.
    //    IMPORTANT: skip reports that are already resolved/dismissed —
    //    if a road is damaged AGAIN after being fixed, it's a NEW report,
    //    not a duplicate of the old (closed) one.
    const CLOSED_STATUSES = ["resolved", "dismissed", "completed", "closed"];
    const { data: nearby, error: nearbyErr } = await supabase
      .from("reports")
      .select("*");

    if (nearbyErr) throw nearbyErr;

    const activeReports = (nearby || []).filter(
      (r) => !CLOSED_STATUSES.includes(r.status)
    );

    const duplicate = findDuplicate(activeReports, latitude, longitude, DUPLICATE_RADIUS);

    if (duplicate) {
      // Merge: bump the existing report's count instead of creating a new one
      const existing = duplicate.report;
      const newCount = (existing.report_count || 1) + 1;

      const { data: updated, error: updErr } = await supabase
        .from("reports")
        .update({ report_count: newCount, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select()
        .single();

      if (updErr) throw updErr;

      return res.status(200).json({
        merged: true,
        report: updated,
        duplicate_distance_meters: duplicate.distanceMeters,
        detection: detection,
      });
    }

    // 3. Upload photos to Supabase Storage (original + annotated)
    let photoUrl = null;
    let annotatedUrl = null;
    try {
      const ext = (req.file.originalname.split(".").pop() || "jpg").toLowerCase();
      const stem = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      // original photo
      const path = `reports/${stem}.${ext}`;
      const { error: storageErr } = await supabase.storage
        .from("reports")
        .upload(path, req.file.buffer, { contentType: req.file.mimetype });
      if (storageErr) throw storageErr;
      const { data: pubData } = supabase.storage.from("reports").getPublicUrl(path);
      photoUrl = pubData.publicUrl;

      // annotated (predicted) photo, returned by the detection service as base64
      if (detection && detection.annotated_image) {
        const b64 = detection.annotated_image.split(",")[1];
        const buf = Buffer.from(b64, "base64");
        const aPath = `annotated/${stem}.jpg`;
        const { error: aErr } = await supabase.storage
          .from("reports")
          .upload(aPath, buf, { contentType: "image/jpeg" });
        if (aErr) throw aErr;
        const { data: aPub } = supabase.storage.from("reports").getPublicUrl(aPath);
        annotatedUrl = aPub.publicUrl;
      }
    } catch (e) {
      console.error("Photo upload failed (continuing without photo URL):", e.message);
    }

    // 4. Insert the new report
    const { data: created, error: insertErr } = await supabase
      .from("reports")
      .insert({
        user_id: user_id || null,
        reporter_email: reporter_email || null,
        photo_url: photoUrl,
        annotated_url: annotatedUrl,
        damage_class: damageClass,
        confidence,
        severity_score: severityScore,
        severity_label: severityLabel,
        latitude,
        longitude,
        place_name: placeName,
        report_count: 1,
        status: "reported",
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    return res.status(201).json({
      merged: false,
      report: created,
      detection,
    });
  } catch (err) {
    console.error("POST /reports error:", err);
    return res.status(500).json({ error: err.message || "Internal error" });
  }
});

// ---------------------------------------------------------------------------
// GET /reports — list all reports (dashboard heatmap data)
// ---------------------------------------------------------------------------
app.get("/reports", async (req, res) => {
  try {
    let query = supabase.from("reports").select("*");

    // Optional filter: ?user_id=xxx returns only that user's reports
    if (req.query.user_id) {
      query = query.eq("user_id", req.query.user_id);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) throw error;
    return res.json({ reports: data, count: data.length });
  } catch (err) {
    console.error("GET /reports error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /reports/:id — single report
// ---------------------------------------------------------------------------
app.get("/reports/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Report not found" });
    return res.json(data);
  } catch (err) {
    console.error("GET /reports/:id error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// PATCH /reports/:id/status — update repair status
//   body: { status: "assigned", assigned_team: "Team 7" }
// ---------------------------------------------------------------------------
app.patch("/reports/:id/status", async (req, res) => {
  try {
    const { status, assigned_team, notes, admin_message } = req.body;
    const update = { status, updated_at: new Date().toISOString() };
    if (assigned_team !== undefined) update.assigned_team = assigned_team;
    if (notes !== undefined) update.notes = notes;
    if (admin_message !== undefined) update.admin_message = admin_message;

    const { data, error } = await supabase
      .from("reports")
      .update(update)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error("PATCH status error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /health
// ---------------------------------------------------------------------------
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    duplicate_radius_meters: DUPLICATE_RADIUS,
    detection_url: process.env.DETECTION_URL || "http://localhost:8000",
  });
});

// ---------------------------------------------------------------------------
// GET /api/env — exposes Supabase config to the dashboard (anon key is public)
// ---------------------------------------------------------------------------
app.get("/api/env", (req, res) => {
  res.json({
    SUPABASE_URL: process.env.SUPABASE_URL || "",
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
  });
});

// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n🚧 ROADGUARD backend running on http://localhost:${PORT}`);
  console.log(`   Detection service: ${process.env.DETECTION_URL || "http://localhost:8000"}`);
  console.log(`   Duplicate radius : ${DUPLICATE_RADIUS}m\n`);
});
