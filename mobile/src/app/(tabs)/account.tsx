import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { usePortal } from "../../lib/portal";
import { DELETED_ITEMS, KEPT_ITEMS, PRIVACY_URL, DELETION_URL, RESTRICTED_NOTE, canRequestDeletion } from "../../lib/account-deletion";
import { Body, Button, C, Card, Eyebrow, Heading, Screen, Section, styles, openHttps } from "../../components/ui";

const formatDate = (value: string) => new Date(value).toLocaleDateString("en-US", {
  year: "numeric", month: "long", day: "numeric"
});
export default function Account() {
  const p = usePortal();
  const [expanded, setExpanded] = useState(false);
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const uid = p.session?.user.id;
  useFocusEffect(useCallback(() => {
    if (uid) void p.refreshDeletion();
    return () => { setPassword(""); setReason(""); setExpanded(false); };
  }, [uid, p.refreshDeletion]));
  useEffect(() => {
    if (p.deletion?.status === "pending") { setExpanded(false); setPassword(""); setReason(""); }
  }, [p.deletion?.status]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => { if (state === "background") setPassword(""); });
    return () => sub.remove();
  }, []);
  const row = p.deletion;
  async function submit() {
    if (busyRef.current || !password || !p.deletionReady) return;
    busyRef.current = true;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await p.requestDeletion(password, reason);
      setExpanded(false); setReason("");
      setMessage(result === "received" ? "Your deletion request has been received." : "A deletion request is already pending.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your request could not be recorded. Please try again or contact your concierge.");
    } finally {
      busyRef.current = false; setPassword(""); setBusy(false);
    }
  }
  async function withdraw() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setError(""); setMessage("");
    try {
      const withdrawn = await p.withdrawDeletion();
      setMessage(withdrawn ? "Your deletion request has been withdrawn." : "No pending request remains.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your request could not be withdrawn. Please try again.");
    } finally { busyRef.current = false; setBusy(false); }
  }
  return (
    <Screen refreshable={false}>
      <Section>
        <Eyebrow>Private client</Eyebrow>
        <Heading>My account</Heading>
        <Card>
          <View style={{ padding: 20, gap: 8 }}>
            <Text style={{ fontSize: 21, color: C.navy, fontWeight: "600" }}>{p.data?.name ?? "Private client"}</Text>
            <Body>{p.data?.email ?? p.session?.user.email ?? ""}</Body>
            {p.demo && <Body>Fictional demonstration account.</Body>}
          </View>
        </Card>
        <Button title="Privacy policy" outline icon="shield-checkmark-outline"
          onPress={() => void openHttps(PRIVACY_URL).catch(() => Alert.alert("Unable to open privacy policy."))} />
        {!p.demo && <>
          {!!message && <Text accessibilityRole="alert" style={{ color: C.green }}>{message}</Text>}
          {!!error && !expanded && <Text accessibilityRole="alert" style={{ color: "#A12D2D" }}>{error}</Text>}
          {!p.deletionReady ? <>
            <Body>{p.deletionError ?? "Checking account deletion status…"}</Body>
            {!!p.deletionError && <Button title="Try again" outline onPress={() => void p.refreshDeletion()} />}
          </> : row?.status === "pending" ? (
            <Card>
              <View style={{ padding: 20, gap: 12 }}>
                <Heading style={{ fontSize: 25 }}>Deletion requested</Heading>
                <Body>Deletion requested on {formatDate(row.requested_at)}. Your concierge will complete it within 30 days. Until then your account stays open and you can withdraw the request. When it is completed, we confirm it by email.</Body>
                <Button title={busy ? "Withdrawing…" : "Withdraw my request"} outline disabled={busy} onPress={() => void withdraw()} />
              </View>
            </Card>
          ) : canRequestDeletion(row?.status ?? null) ? <>
            {row?.status === "declined" && <Card><View style={{ padding: 20, gap: 8 }}>
              <Body>Your request of {formatDate(row.requested_at)} was not completed: {row.admin_note || "No reason provided"}. You can ask again or contact your concierge.</Body>
            </View></Card>}
            {!expanded ? <Button title="Delete my account" outline icon="trash-outline" disabled={busy} onPress={() => { setError(""); setMessage(""); setExpanded(true); }} /> :
              <Card>
                <View style={{ padding: 20, gap: 12 }}>
                  <Heading style={{ fontSize: 26 }}>Delete my account</Heading>
                  <Body>Nothing is deleted straight away. Your concierge completes your request within 30 days. You can withdraw it until then. When the deletion is completed, one confirmation email is sent to the address your account used.</Body>
                  <Eyebrow>What is deleted</Eyebrow>
                  {DELETED_ITEMS.map(item => <Body key={item}>• {item}</Body>)}
                  <Eyebrow>What we must keep</Eyebrow>
                  {KEPT_ITEMS.map(item => <Body key={item}>• {item}</Body>)}
                  <Body>Private documents of a journey on which you were the only traveller may be kept only for one of these reasons: a booking record needed for a contract with a supplier; an open dispute, claim or refund; an accounting, tax or other legal requirement. The reason is recorded with your request and named in your confirmation email. Golden Key Concierge reviews kept documents and deletes them by hand when the reason no longer applies; deletion is not automatic.</Body>
                  <Body>An open balance does not by itself stop your request from being completed. If you have a journey in progress or an open balance, your concierge will contact you before completing the deletion; unpaid invoices are kept with your other invoices.</Body>
                  <Body>Backups, security logs and email records held by our hosting provider, and emails or WhatsApp conversations with your concierge, are not removed straight away. The full account deletion policy explains this.</Body>
                  <Button title="Full account deletion policy" outline onPress={() => void openHttps(DELETION_URL).catch(() => Alert.alert("Unable to open the policy."))} />
                  <Body>Reason (optional)</Body>
                  <Body>You do not have to give a reason. If you give one, it is your own statement and cannot be rewritten by your concierge or an administrator. {RESTRICTED_NOTE}</Body>
                  <TextInput style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]} multiline maxLength={1000} value={reason} onChangeText={setReason} editable={!busy} accessibilityLabel="Reason (optional)" />
                  <Body>Your password, to confirm it is you</Body>
                  <TextInput style={styles.input} secureTextEntry autoComplete="current-password" autoCapitalize="none" value={password} onChangeText={setPassword} editable={!busy} accessibilityLabel="Confirm your password" />
                  <Body>Signed in with Google and never set a password? Use Forgot password on the sign-in screen first, or contact your concierge.</Body>
                  {!!error && <Text accessibilityRole="alert" style={{ color: "#A12D2D" }}>{error}</Text>}
                  <Button title={busy ? "Sending…" : "Send deletion request"} disabled={busy || !password} icon="trash-outline" onPress={() => void submit()} />
                  <Button title="Cancel" outline disabled={busy} onPress={() => { setExpanded(false); setPassword(""); setReason(""); setError(""); }} />
                </View>
              </Card>}
          </> : null}
        </>}
        <Button title={p.demo ? "Exit demo" : "Sign out"} icon="log-out-outline" disabled={busy}
          onPress={() => void p.signOut().then(() => router.replace("/sign-in")).catch(() => Alert.alert("Could not clear the saved sign-in. Please retry."))} />
      </Section>
    </Screen>
  );
}
