/**
 * ROADGUARD — duplicate detection (haversine distance)
 *
 * Two reports within DUPLICATE_RADIUS_METERS of each other are treated as the
 * SAME road damage, so a single pothole is not reported 50 times.
 */

/**
 * Haversine distance between two lat/lng points, in meters.
 */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Find the nearest existing report within `radiusMeters`.
 * Returns the report object, or null if none is near enough.
 */
function findDuplicate(reports, latitude, longitude, radiusMeters) {
  let best = null;
  let bestDist = Infinity;

  for (const report of reports) {
    if (report.latitude == null || report.longitude == null) continue;
    const d = haversineMeters(latitude, longitude, report.latitude, report.longitude);
    if (d <= radiusMeters && d < bestDist) {
      best = report;
      bestDist = d;
    }
  }

  if (!best) return null;
  return { report: best, distanceMeters: Math.round(bestDist) };
}

module.exports = { haversineMeters, findDuplicate };
