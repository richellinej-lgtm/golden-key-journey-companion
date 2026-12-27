import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { usePortal } from "../lib/portal";
import { allowDemo, configured } from "../lib/backend";
import { PRIVACY_URL, DELETION_URL } from "../lib/account-deletion";
import {
  Brand,
  Body,
  Button,
  C,
  Eyebrow,
  Heading,
  Hero,
  styles,
  openHttps,
} from "../components/ui";
export default function SignIn() {
  const p = usePortal();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (!p.ready)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.navy, justifyContent: "center" }}>
        <ActivityIndicator color={C.gold} />
      </SafeAreaView>
    );
  if (p.session || p.demo) return <Redirect href="/(tabs)" />;
  async function login() {
    setBusy(true);
    setError("");
    try {
      await p.signIn(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.navy }} edges={["top", "left", "right"]}>
      <Brand />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView style={{ backgroundColor: C.ivory }} keyboardShouldPersistTaps="handled">
          <Hero url="/images/sxm-bay.jpg" height={280}>
            <Eyebrow light>Private · By invitation only</Eyebrow>
            <Heading light style={{ fontSize: 36, lineHeight: 42 }}>
              Every journey, beautifully held in one place.
            </Heading>
            <Body light>Your personal travel concierge, wherever the world takes you.</Body>
          </Hero>
          <View style={{ padding: 24, gap: 14 }}>
            <Eyebrow>Private access</Eyebrow>
            <Heading>Welcome back</Heading>
            <Body>Sign in with the email invited by your concierge.</Body>
            <TextInput
              style={styles.input}
              placeholder="Email address"
              placeholderTextColor={C.muted}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              accessibilityLabel="Email address"
              editable={configured}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={C.muted}
              secureTextEntry
              autoComplete="current-password"
              value={password}
              onChangeText={setPassword}
              accessibilityLabel="Password"
              editable={configured}
            />
            {!!error && (
              <Text style={{ color: "#A12D2D" }} accessibilityRole="alert">
                {error}
              </Text>
            )}
            <Button
              title={busy ? "Signing in…" : "Sign in"}
              icon="lock-closed-outline"
              disabled={!configured || busy || !email.trim() || !password}
              onPress={() => void login()}
            />
            {configured && (
              <Button
                title="Set or reset password on the portal"
                outline
                onPress={() =>
                  void openHttps("https://goldenkeyjourney.com/auth").catch(() =>
                    setError("Unable to open the website."),
                  )
                }
              />
            )}
            {allowDemo && (
              <View style={{ gap: 10, paddingTop: 10 }}>
                <View style={styles.divider} />
                <Body>This preview uses fictional trips, not your real clients.</Body>
                <Button
                  title="Explore demo journey"
                  outline
                  icon="compass-outline"
                  onPress={p.enterDemo}
                />
              </View>
            )}
            {!configured && !allowDemo && (
              <Body>Live access has not been configured for this build.</Body>
            )}
            <Button title="Privacy policy" outline onPress={() => void openHttps(PRIVACY_URL).catch(() => setError("Unable to open the website."))} />
            <Button title="Account deletion" outline onPress={() => void openHttps(DELETION_URL).catch(() => setError("Unable to open the website."))} />
            <Body style={{ fontSize: 12 }}>
              Golden Key Privé is available by personal invitation only.
            </Body>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
