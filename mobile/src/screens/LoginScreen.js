/**
 * ROADGUARD — Login / Sign up screen (improved UI)
 */

import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { colors } from "../lib/theme";

export default function LoginScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Please enter email and password.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password);
        Alert.alert(
          "Check your email",
          "A confirmation link was sent (unless email confirmation is disabled)."
        );
      }
    } catch (err) {
      Alert.alert("Error", err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.logoCircle}>
        <Text style={styles.logoEmoji}>🚧</Text>
      </View>
      <Text style={styles.logo}>ROADGUARD</Text>
      <Text style={styles.tagline}>Report road damage. Help your city.</Text>

      <View style={styles.card}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, mode === "login" && styles.tabActive]}
            onPress={() => setMode("login")}
          >
            <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>
              Login
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === "signup" && styles.tabActive]}
            onPress={() => setMode("signup")}
          >
            <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>
              Sign up
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="••••••••"
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={busy}
        >
          <Text style={styles.buttonText}>
            {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>A civic-tech project · AI-powered road safety</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logoEmoji: { fontSize: 42 },
  logo: { fontSize: 32, fontWeight: "800", color: colors.text, letterSpacing: 1 },
  tagline: { fontSize: 15, color: colors.textMuted, marginTop: 8, marginBottom: 28 },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabs: {
    flexDirection: "row",
    marginBottom: 20,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.cardAlt,
  },
  tab: { flex: 1, paddingVertical: 11, alignItems: "center" },
  tabActive: { backgroundColor: colors.accentDark },
  tabText: { color: colors.textMuted, fontWeight: "600" },
  tabTextActive: { color: "#fff" },
  label: { color: colors.textMuted, fontSize: 12, marginBottom: 6, fontWeight: "600" },
  input: {
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    color: colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  button: {
    backgroundColor: colors.accentDark,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: { backgroundColor: colors.border },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  footer: { color: colors.textMuted, fontSize: 12, marginTop: 24 },
});
