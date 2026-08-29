/**
 * ROADGUARD — calls the FastAPI detection service (Phase 2).
 *
 * Sends the photo to DETECTION_URL/predict and returns the JSON result.
 * If the detection service is offline, returns null (the report is still
 * stored with just GPS + photo, and can be scored later).
 */

const DETECTION_URL = process.env.DETECTION_URL || "http://localhost:8000";

async function detectDamage(fileBuffer, originalName) {
  try {
    const form = new FormData();
    const blob = new Blob([fileBuffer], { type: "image/jpeg" });
    form.append("file", blob, originalName || "photo.jpg");

    const res = await fetch(`${DETECTION_URL}/predict`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      console.error(`Detection service error: ${res.status}`);
      return null;
    }

    return await res.json();
  } catch (err) {
    console.error(`Detection service unreachable: ${err.message}`);
    return null;
  }
}

module.exports = { detectDamage };
