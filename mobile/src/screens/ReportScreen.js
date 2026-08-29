/**
 * ROADGUARD — Report screen
 * Camera / gallery -> DETECT damage -> show original vs predicted.
 * Submit is only allowed if a pothole or crack is detected.
 */

import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useAuth } from "../context/AuthContext";
import { API_URL, DETECTION_URL } from "../lib/config";
import { colors } from "../lib/theme";

// Damage classes that are considered "real damage" (manhole is NOT damage)
const DAMAGE_CLASSES = ["pothole", "crack"];

export default function ReportScreen({ navigation }) {
  const { user } = useAuth();
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const [detection, setDetection] = useState(null); // full detection response
  const [predictedUri, setPredictedUri] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const pickImage = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert(
        "Permission needed",
        `Please allow ${fromCamera ? "camera" : "photo library"} access.`
      );
      return;
    }

    const options = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 };
    const picked = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!picked.canceled && picked.assets?.length) {
      setImage(picked.assets[0]);
      setDetection(null);
      setPredictedUri(null);
      setResult(null);
      getLocation();
      runDetection(picked.assets[0]);
    }
  };

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location off", "GPS is needed to map the damage.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch (err) {
      console.log("Location error:", err.message);
    }
  };

  // Run AI detection on the chosen photo BEFORE allowing submit
  const runDetection = async (img) => {
    setDetecting(true);
    setDetection(null);
    setPredictedUri(null);
    try {
      const form = new FormData();
      const filename = img.fileName || `photo-${Date.now()}.jpg`;
      form.append("file", {
        uri: img.uri,
        name: filename,
        type: "image/jpeg",
      });

      const res = await fetch(`${DETECTION_URL}/predict`, {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Detection failed");

      setDetection(data);
      if (data.annotated_image) {
        setPredictedUri(data.annotated_image);
      }
    } catch (err) {
      Alert.alert(
        "Detection error",
        err.message || "Could not reach the AI service. Is the backend running?"
      );
    } finally {
      setDetecting(false);
    }
  };

  // The detections that count as real damage
  const damageDetected = (detection?.detections || []).filter((d) =>
    DAMAGE_CLASSES.includes(d.class)
  );
  const hasDamage = damageDetected.length > 0;
  const primary = damageDetected[0] || null;

  const submit = async () => {
    if (!image) return Alert.alert("No photo", "Take or upload a photo first.");
    if (!location) return Alert.alert("No location", "GPS not available yet. Try again.");
    if (!hasDamage) return Alert.alert("No damage", "Only potholes and cracks can be reported.");

    setSubmitting(true);
    setResult(null);

    try {
      const form = new FormData();
      const filename = image.fileName || `photo-${Date.now()}.jpg`;
      form.append("photo", {
        uri: image.uri,
        name: filename,
        type: "image/jpeg",
      });
      form.append("lat", String(location.lat));
      form.append("lng", String(location.lng));
      form.append("user_id", user.id);
      form.append("reporter_email", user.email || "");

      const res = await fetch(`${API_URL}/reports`, {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");

      setResult(data);

      // Navigate back to Home after a short delay (report already saved).
      // Use navigate("Home") instead of goBack() to avoid the "GO_BACK was
      // not handled" error that happens when goBack() has nothing to pop.
      if (!data.merged) {
        setTimeout(() => {
          if (navigation.isFocused && navigation.isFocused()) {
            navigation.navigate("Home");
          }
        }, 2000);
      }
    } catch (err) {
      Alert.alert("Error", err.message || "Could not submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setImage(null);
    setDetection(null);
    setPredictedUri(null);
    setResult(null);
  };

  return (
    <View style={styles.container}>
      {!image && (
        <>
          <Text style={styles.title}>Report Road Damage</Text>
          <Text style={styles.subtitle}>Choose how you'd like to add a photo</Text>
          <View style={styles.options}>
            <TouchableOpacity style={styles.option} onPress={() => pickImage(true)}>
              <View style={styles.optionIcon}>
                <Text style={styles.optionEmoji}>📷</Text>
              </View>
              <Text style={styles.optionText}>Take Photo</Text>
              <Text style={styles.optionHint}>Use your camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.option} onPress={() => pickImage(false)}>
              <View style={styles.optionIcon}>
                <Text style={styles.optionEmoji}>🖼️</Text>
              </View>
              <Text style={styles.optionText}>Upload Image</Text>
              <Text style={styles.optionHint}>From your gallery</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {image && !result && (
        <>
          <Text style={styles.title}>Review & Submit</Text>

          {/* Original vs Predicted */}
          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <Image source={{ uri: image.uri }} style={styles.compareImg} resizeMode="cover" />
              <Text style={styles.caption}>📷 Original</Text>
            </View>
            <View style={styles.compareCol}>
              {predictedUri ? (
                <Image source={{ uri: predictedUri }} style={styles.compareImg} resizeMode="cover" />
              ) : (
                <View style={[styles.compareImg, styles.noImg]}>
                  {detecting ? (
                    <ActivityIndicator color={colors.accent} />
                  ) : (
                    <Text style={styles.noImgText}>—</Text>
                  )}
                </View>
              )}
              <Text style={styles.caption}>🤖 Predicted</Text>
            </View>
          </View>

          {/* Detection status */}
          <View style={styles.metaRow}>
            <Text style={styles.meta}>
              📍{" "}
              {location
                ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
                : "Getting GPS..."}
            </Text>
          </View>

          {detecting && (
            <View style={styles.statusBox}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.statusText}>Detecting damage...</Text>
            </View>
          )}

          {!detecting && detection && (
            hasDamage ? (
              <View style={[styles.statusBox, styles.statusOk]}>
                <Text style={styles.statusOkText}>
                  ✅ {primary.class.toUpperCase()} detected — {primary.severity.label} severity
                </Text>
              </View>
            ) : (
              <View style={[styles.statusBox, styles.statusBad]}>
                <Text style={styles.statusBadText}>
                  ⚠️ No pothole or crack detected.{"\n"}You can only report real road damage.
                </Text>
              </View>
            )
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.retake} onPress={reset}>
              <Text style={styles.retakeText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.submit,
                (submitting || !location || !hasDamage || detecting) && styles.disabled,
              ]}
              onPress={submit}
              disabled={submitting || !location || !hasDamage || detecting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>Submit Report</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      {result && (
        <View style={styles.resultWrap}>
          <Text style={styles.title}>
            {result.merged ? "Merged with existing report" : "Report Submitted!"}
          </Text>

          {primary ? (
            <View style={styles.resultCard}>
              <Text style={styles.resultClass}>
                {primary.class.toUpperCase()} · {primary.severity.label} ({primary.severity.score}/100)
              </Text>
              <Text style={styles.resultConf}>
                AI confidence {Math.round(primary.confidence * 100)}%
              </Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.navigate("Home")}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 20 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text, marginTop: 8 },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 6, marginBottom: 22 },

  options: { flexDirection: "row", justifyContent: "space-between" },
  option: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingVertical: 30,
    alignItems: "center",
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  optionEmoji: { fontSize: 30 },
  optionText: { color: colors.text, fontWeight: "700", marginTop: 12, fontSize: 16 },
  optionHint: { color: colors.textMuted, fontSize: 12, marginTop: 4 },

  compareRow: { flexDirection: "row", marginTop: 16 },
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
  noImgText: { color: colors.textMuted, fontSize: 24 },

  caption: { color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 6, fontWeight: "600" },

  metaRow: { marginTop: 14 },
  meta: { color: colors.textMuted, fontSize: 14 },

  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusText: { color: colors.textMuted, marginLeft: 10, fontSize: 14 },
  statusOk: { backgroundColor: "#123524", borderColor: "#1d5c3a" },
  statusOkText: { color: "#4ade80", fontWeight: "700", fontSize: 14, textAlign: "center" },
  statusBad: { backgroundColor: "#3a1a12", borderColor: "#5c2a1d" },
  statusBadText: { color: "#fb923c", fontWeight: "700", fontSize: 14, textAlign: "center" },

  actions: { flexDirection: "row", marginTop: 18 },
  retake: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retakeText: { color: colors.text, fontWeight: "700" },
  submit: {
    flex: 2,
    backgroundColor: colors.accentDark,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { backgroundColor: colors.border },
  submitText: { color: "#fff", fontWeight: "800", fontSize: 16 },

  resultWrap: { flex: 1 },
  resultCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultClass: { color: colors.text, fontWeight: "800", fontSize: 17 },
  resultConf: { color: colors.textMuted, fontSize: 13, marginTop: 4 },

  doneBtn: {
    backgroundColor: colors.accentDark,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  doneBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
