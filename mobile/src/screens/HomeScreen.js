/**
 * ROADGUARD — Home screen
 * Greeting header, report button, and "My Reports" with status + admin message.
 * Refreshes automatically on focus AND via a manual refresh button.
 */

import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  RefreshControl,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../lib/config";
import { colors, severityColors } from "../lib/theme";

function SeverityBadge({ label }) {
  const c = severityColors[label] || severityColors.LOW;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{label || "LOW"}</Text>
    </View>
  );
}

function StatusPill({ status }) {
  let color = colors.textMuted;
  if (status === "resolved") color = colors.success;
  else if (status === "dismissed") color = colors.danger;

  return (
    <View style={[styles.statusPill, { borderColor: color }]}>
      <Text style={[styles.statusText, { color }]}>{status || "reported"}</Text>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [reports, setReports] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadReports = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`${API_URL}/reports?user_id=${user.id}`);
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      setReports(data.reports || []);
      setError(null);
    } catch (err) {
      console.log("loadReports error:", err.message);
      setError("Could not load your reports. Check that the backend is running.");
    }
  }, [user]);

  // Reload on focus (after submit / navigation) — bulletproof
  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  // Also reload once when the user first becomes available
  useEffect(() => {
    if (user) loadReports();
  }, [user, loadReports]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.email?.[0] || "U").toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.hello}>Road Watcher</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logout} onPress={signOut}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Report CTA */}
      <TouchableOpacity
        style={styles.reportButton}
        onPress={() => navigation.navigate("Report")}
        activeOpacity={0.85}
      >
        <Text style={styles.reportEmoji}>📸</Text>
        <Text style={styles.reportTitle}>Report Damage</Text>
        <Text style={styles.reportSub}>Spot a pothole? Photo it in seconds.</Text>
      </TouchableOpacity>

      {/* My Reports */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>My Reports</Text>
        <View style={styles.sectionRight}>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{reports.length}</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh}>
            <Text style={styles.refreshBtnText}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>🛣️</Text>
            <Text style={styles.empty}>
              No reports yet.{"\n"}Tap "Report Damage" to add your first one.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isDamage = item.damage_class === "pothole" || item.damage_class === "crack";
          return (
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ReportDetail", { report: item })}
            >
              {item.photo_url ? (
                <Image source={{ uri: item.photo_url }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]}>
                  <Text style={styles.thumbPlaceholderText}>🚧</Text>
                </View>
              )}

              <View style={styles.rowBody}>
                <Text style={styles.rowClass}>
                  {isDamage ? item.damage_class.toUpperCase() : "MANUAL INSPECTION"}
                </Text>
                <View style={styles.rowMeta}>
                  <StatusPill status={item.status} />
                  <Text style={styles.rowCount}>👥 {item.report_count}</Text>
                </View>
                {item.admin_message ? (
                  <Text style={styles.adminMsg} numberOfLines={2}>
                    💬 {item.admin_message}
                  </Text>
                ) : null}
              </View>

              {isDamage ? (
                <SeverityBadge label={item.severity_label} />
              ) : (
                <SeverityBadge label="LOW" />
              )}
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={{ paddingBottom: 30 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 20 },
  hello: { fontSize: 18, fontWeight: "800", color: colors.text },
  email: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  logout: { padding: 8 },
  logoutText: { color: colors.danger, fontWeight: "700", fontSize: 14 },

  reportButton: {
    backgroundColor: colors.accentDark,
    borderRadius: 20,
    paddingVertical: 28,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: colors.accent,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  reportEmoji: { fontSize: 42 },
  reportTitle: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 8 },
  reportSub: { color: "#dbeafe", fontSize: 13, marginTop: 4 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  sectionRight: { flexDirection: "row", alignItems: "center" },
  countPill: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  countText: { color: colors.accent, fontWeight: "700", fontSize: 13 },
  refreshBtn: {
    marginLeft: 10,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  refreshBtnText: { color: colors.accent, fontWeight: "700", fontSize: 12 },

  errorBox: {
    backgroundColor: "#3a1a12",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#5c2a1d",
  },
  errorText: { color: "#fb923c", fontSize: 13 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 62, height: 62, borderRadius: 12, backgroundColor: colors.cardAlt },
  thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
  thumbPlaceholderText: { fontSize: 24 },
  rowBody: { flex: 1, marginLeft: 12 },
  rowClass: { color: colors.text, fontWeight: "800", fontSize: 15 },
  rowMeta: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  statusPill: {
    backgroundColor: colors.cardAlt,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
  },
  statusText: { fontSize: 11, fontWeight: "700" },
  rowCount: { color: colors.textMuted, fontSize: 12, marginLeft: 8 },
  adminMsg: { color: colors.textMuted, fontSize: 12, marginTop: 6, fontStyle: "italic" },
  badge: { paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999 },
  badgeText: { fontWeight: "800", fontSize: 12 },

  emptyWrap: { alignItems: "center", marginTop: 40 },
  emptyEmoji: { fontSize: 44 },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 12, lineHeight: 20 },
});
