import { useState } from "react";
import { Alert, Modal, ScrollView, Text, TextInput, View } from "react-native";
import { usePortal } from "../../lib/portal";
import type { Experience } from "../../lib/model";
import { dateLabel, formatMoney, localDate } from "../../lib/model";
import {
  Body,
  Button,
  C,
  Card,
  DataGate,
  Empty,
  Eyebrow,
  Heading,
  Photo,
  Screen,
  Section,
  styles,
} from "../../components/ui";
export default function Experiences() {
  const p = usePortal();
  const [selected, setSelected] = useState<Experience | null>(null),
    [date, setDate] = useState(""),
    [guests, setGuests] = useState("2"),
    [notes, setNotes] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function select(e: Experience) {
    setSelected(e);
    setDate("");
    setGuests("2");
    setNotes("");
    setError("");
  }
  async function submit() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      if (date && date < localDate()) throw new Error("Choose a future date.");
      await p.requestExperience(selected.id, null, date || null, Number(guests), notes.trim());
      setSelected(null);
      Alert.alert(
        p.demo ? "Demo request saved" : "Request received",
        p.demo
          ? "This request is fictional and was not sent."
          : "Your concierge will confirm availability and pricing.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to submit.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <DataGate>
        <Section>
          <Eyebrow>Curated for you</Eyebrow>
          <Heading>Additional experiences</Heading>
          <Body>
            Request an experience and your concierge will personally confirm availability and
            pricing.
          </Body>
          {(p.data?.experiences ?? []).map((e) => (
            <Card key={e.id}>
              <Photo url={e.image_url} height={190} />
              <View style={{ padding: 17, gap: 9 }}>
                <Eyebrow>
                  {e.destination} · {e.category}
                </Eyebrow>
                <Heading style={{ fontSize: 25, lineHeight: 30 }}>{e.title}</Heading>
                <Body>{e.description ?? "Your concierge will arrange the details."}</Body>
                <Text style={{ color: C.navy, fontWeight: "600" }}>
                  {e.price_from !== null
                    ? `From ${formatMoney(e.price_from, e.currency)}`
                    : "Price on request"}
                </Text>
                <Button title="Request experience" onPress={() => select(e)} />
              </View>
            </Card>
          ))}
          {!p.data?.experiences.length && <Empty text="New curated experiences are coming soon." />}
          {p.data && p.data.requests.length > 0 && (
            <>
              <Heading>My requests</Heading>
              {p.data.requests.map((r) => (
                <Card key={r.id}>
                  <View style={{ padding: 15, gap: 5 }}>
                    <Text style={{ color: C.navy, fontWeight: "600" }}>
                      {p.data?.experiences.find((e) => e.id === r.experience_id)?.title ??
                        "Experience request"}
                    </Text>
                    <Eyebrow>{r.status.replace("_", " ")}</Eyebrow>
                    <Body>{dateLabel(r.created_at.slice(0, 10))}</Body>
                  </View>
                </Card>
              ))}
            </>
          )}
        </Section>
      </DataGate>
      <Modal
        visible={!!selected}
        animationType="slide"
        onRequestClose={() => {
          if (!busy) setSelected(null);
        }}
        presentationStyle="pageSheet"
      >
        <ScrollView
          style={{ flex: 1, backgroundColor: C.ivory }}
          contentContainerStyle={{ padding: 24, paddingTop: 55, gap: 14 }}
          keyboardShouldPersistTaps="handled"
        >
          <Eyebrow>Experience request</Eyebrow>
          <Heading>{selected?.title}</Heading>
          <Body>Preferred date (optional)</Body>
          <TextInput
            value={date}
            onChangeText={setDate}
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={C.muted}
            accessibilityLabel="Preferred date"
          />
          <Body>Number of guests</Body>
          <TextInput
            value={guests}
            onChangeText={setGuests}
            style={styles.input}
            keyboardType="number-pad"
            accessibilityLabel="Guests"
          />
          <Body>Special requests</Body>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            style={[styles.input, { height: 100, textAlignVertical: "top" }]}
            placeholder="Tell us what you have in mind"
            placeholderTextColor={C.muted}
            accessibilityLabel="Special requests"
          />
          {!!error && <Text style={{ color: "#A12D2D" }}>{error}</Text>}
          <Button
            title={busy ? "Submitting…" : "Send request"}
            disabled={busy}
            onPress={() => void submit()}
          />
          <Button title="Cancel" outline onPress={() => setSelected(null)} disabled={busy} />
        </ScrollView>
      </Modal>
    </Screen>
  );
}
