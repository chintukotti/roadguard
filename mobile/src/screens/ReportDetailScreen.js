/**
 * ROADGUARD — Report detail screen
 * Shows the ORIGINAL uploaded image and the PREDICTED (annotated) image
 * side by side, plus the report metadata.
 */

import React from "react";
import { View, Text, Image, StyleSheet, ScrollView } from "react-native";
import { colors, severityColors } from "../lib/theme";

export default function ReportDetailScreen({ route }) {
  const { report } = route.params;

  const sev = severityColors[report.severity_label] || severityColors.LOW;
  const hasDamage = report.damage_class === "pothole" || report.damage_class === "crack";
  const status = report.status || "reported";

  const statusColor =
    status === "resolved" ? "#4ade80" : status === "dismissed" ? "#f87171" : "#8aa0bd";

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      {/* Status banner (resolved / dismissed) */}
      {(status === "resolved" || status === "dismissed") && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: status === "resolved" ? "#123524" : "#3f1212" },
          ]}
        >
          <Text style={[styles.statusBannerTitle, { color: statusColor }]}>
            {status === "resolved" ? "✅ Resolved" : "🚫 Dismissed"}
          </Text>
          {report.admin_message ? (
            <Text style={styles.statusBannerMsg}>{report.admin_message}</Text>
          ) : null}
        </View>
      )}

      {/* Severity hero */}
      {hasDamage ? (
        <View style={[styles.hero, { backgroundColor: sev.bg }]}>
          <Text style={[styles.heroLabel, { color: sev.fg }]}>
            {report.severity_label || "LOW"} SEVERITY
          </Text>
          <Text style={styles.heroClass}>{report.damage_class.toUpperCase()}</Text>
          <Text style={styles.heroScore}>
            Score {report.severity_score ?? "—"}/100 · Confidence{" "}
            {report.confidence ? Math.round(report.confidence * 100) : "—"}%
          </Text>
        </View>
      ) : (
        <View style={[styles.hero, { backgroundColor: "#1e293b" }]}>
          <Text style={[styles.heroLabel, { color: "#94a3b8" }]}>MANUAL INSPECTION</Text>
          <Text style={styles.heroClass}>No damage detected</Text>
          <Text style={styles.heroScore}>This report needs a human review.</Text>
        </View>
      )}

      {/* Original vs Predicted side by side — only show predicted if damage detected */}
      {hasDamage && report.annotated_url ? (
        <>
          <Text style={styles.sectionTitle}>Original vs Prediction</Text>
          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <Image
                source={{ uri: report.photo_url }}
                style={styles.compareImg}
                resizeMode="cover"
              />
              <Text style={styles.caption}>📷 Original</Text>
            </View>
            <View style={styles.compareCol}>
              <Image
                source={{ uri: report.annotated_url }}
                style={styles.compareImg}
                resizeMode="cover"
              />
              <Text style={styles.caption}>🤖 Predicted</Text>
            </View>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Uploaded Image</Text>
          <Image
            source={{ uri: report.photo_url }}
            style={styles.singleImg}
            resizeMode="cover"
          />
        </>
      )}

      {/* Details */}
      <Text style={styles.sectionTitle}>Details</Text>
      <View style={styles.detailCard}>
        <DetailRow label="Status" value={status} />
        <DetailRow label="Reports" value={String(report.report_count ?? 1)} />
        <DetailRow
          label="Location"
          value={
            report.latitude != null
              ? `${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}`
              : "—"
          }
        />
        {report.assigned_team ? (
          <DetailRow label="Assigned" value={report.assigned_team} />
        ) : null}
        <DetailRow
          label="Reported"
          value={report.created_at ? new Date(report.created_at).toLocaleString() : "—"}
        />
      </View>
    </ScrollView>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 20 },
  statusBanner: {
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusBannerTitle: { fontWeight: "800", fontSize: 17 },
  statusBannerMsg: { color: colors.text, fontSize: 13, marginTop: 6, lineHeight: 19 },
  hero: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 22,
  },
  heroLabel: { fontWeight: "800", fontSize: 14, letterSpacing: 1 },
  heroClass: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 6 },
  heroScore: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 6 },

  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    marginTop: 4,
  },

  compareRow: { flexDirection: "row", marginBottom: 20 },
  compareCol: { flex: 1, marginHorizontal: 4 },
  compareImg: {
    width: "100%",
    height: 150,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noImg: { alignItems: "center", justifyContent: "center" },
  noImgText: { color: colors.textMuted },
  singleImg: {
    width: "100%",
    height: 260,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
    fontWeight: "600",
  },

  detailCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { color: colors.textMuted, fontSize: 14 },
  detailValue: { color: colors.text, fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" },
});
