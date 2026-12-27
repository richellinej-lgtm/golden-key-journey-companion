import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePortal } from "../../lib/portal";
import { dateLabel, formatMoney, sortedBookings } from "../../lib/model";
import { signedFile } from "../../lib/backend";
import { isExternalHttpsLink, paymentBalance, summarizePayments } from "../../lib/payment-access";
import {
  Body,
  Button,
  C,
  Card,
  DataGate,
  Empty,
  Eyebrow,
  Heading,
  Hero,
  Screen,
  Section,
  openHttps,
} from "../../components/ui";
import { ConciergeButton } from "../../components/concierge-button";
import { BookingCard } from "../../components/bookings";
const tabs = [
  "Itinerary",
  "Travel",
  "Stays",
  "Dining",
  "Experiences",
  "Payments",
  "Documents",
] as const;
export default function Journey() {
  const p = usePortal(),
    { id } = useLocalSearchParams<{ id: string }>();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Itinerary");
  const journey = p.data?.journeys.find((j) => j.id === id);
  if (p.ready && !p.session && !p.demo) return <Redirect href="/sign-in" />;
  const show = (message: string) => Alert.alert("Golden Key Privé", message);
  async function openDoc(path: string) {
    if (p.demo) {
      show("Sample document — the live app will open a secure, short-lived link.");
      return;
    }
    const uid = p.session?.user.id;
    if (!uid) return;
    try {
      const link = await signedFile(path, "document");
      // A sign-out or completed deletion can occur while the request is in flight.
      if (p.isCurrentUser(uid)) await openHttps(link);
    } catch {
      show("Unable to open this private document. Please contact your concierge.");
    }
  }
  if (!journey)
    return (
      <Screen back>
        <DataGate>
          <Section>
            <Empty text="This journey is not currently available to your account." />
            <Button title="Back to journeys" onPress={() => router.replace("/(tabs)")} />
          </Section>
        </DataGate>
      </Screen>
    );
  const bookings = sortedBookings(journey.bookings).filter(
    (b) =>
      tab === "Itinerary" ||
      (tab === "Travel" &&
        ["flight", "transfer", "car_rental", "chauffeur"].includes(b.category)) ||
      (tab === "Stays" && b.category === "accommodation") ||
      (tab === "Dining" && b.category === "dining") ||
      (tab === "Experiences" && ["excursion", "other"].includes(b.category)),
  );
  const summary = summarizePayments(journey.payments);
  return (
    <Screen back>
      <Hero url={journey.cover_image_url} height={250}>
        <Eyebrow light>{journey.destination}</Eyebrow>
        <Heading light>{journey.title}</Heading>
        <Body light>
          {dateLabel(journey.start_date)} – {dateLabel(journey.end_date)}
        </Body>
      </Hero>
      <Section>
        {!!journey.summary && <Body>{journey.summary}</Body>}
        <ConciergeButton phone={journey.concierge_whatsapp} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {tabs.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === t }}
              style={{
                paddingVertical: 10,
                paddingHorizontal: 13,
                backgroundColor: t === tab ? C.navy : C.paper,
                borderBottomWidth: 2,
                borderColor: t === tab ? C.gold : C.line,
              }}
            >
              <Text style={{ color: t === tab ? C.ivory : C.navy, fontWeight: "600" }}>{t}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {tab === "Payments" ? (
          <>
            <Heading>Payment overview</Heading>
            {summary.currencies.map((c) => (
              <Card key={c.currency}>
                <View style={{ padding: 18, gap: 8 }}>
                  <Eyebrow>{c.currency} · Outstanding</Eyebrow>
                  <Heading style={{ fontSize: 30 }}>
                    {formatMoney(c.outstanding, c.currency)}
                  </Heading>
                  <Body>
                    Total {formatMoney(c.total, c.currency)} · Received{" "}
                    {formatMoney(c.received, c.currency)}
                  </Body>
                  <Body style={{ color: c.depositMet ? C.green : C.goldDark }}>
                    {c.depositMet ? "Required deposit recorded" : "Deposit pending"}
                  </Body>
                </View>
              </Card>
            ))}
            {!summary.currencies.length && <Empty text="No payments scheduled." />}
            {!summary.valid && <Body>Please contact your concierge to verify the balance.</Body>}
            {journey.payments.map((pay) => (
              <Card key={pay.id}>
                <View style={{ padding: 16, gap: 10 }}>
                  <Text style={{ fontSize: 17, fontWeight: "600", color: C.navy }}>
                    {pay.description}
                  </Text>
                  <Body>Due: {dateLabel(pay.due_date)}</Body>
                  <Body>Received {formatMoney(pay.amount_paid, pay.currency)}</Body>
                  <Body>
                    Balance {formatMoney(paymentBalance(pay.amount, pay.amount_paid), pay.currency)}
                  </Body>
                  {pay.payment_link &&
                    isExternalHttpsLink(pay.payment_link) &&
                    paymentBalance(pay.amount, pay.amount_paid) > 0 && (
                      <Button
                        title="Open secure payment link"
                        onPress={() =>
                          void openHttps(pay.payment_link!).catch(() =>
                            show("The payment link could not be opened."),
                          )
                        }
                        icon="open-outline"
                      />
                    )}
                </View>
              </Card>
            ))}
            <Body style={{ fontSize: 12 }}>
              Payments are completed externally. Golden Key Privé never collects card details.
            </Body>
          </>
        ) : tab === "Documents" ? (
          <>
            <Heading>Travel documents</Heading>
            {journey.documents.map((d) => (
              <Card key={d.id} onPress={() => void openDoc(d.storage_path)}>
                <View style={{ padding: 16, flexDirection: "row", gap: 12, alignItems: "center" }}>
                  <Ionicons name="document-text-outline" color={C.goldDark} size={27} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, color: C.navy, fontWeight: "600" }}>
                      {d.title}
                    </Text>
                    <Body>{d.kind}</Body>
                  </View>
                  <Ionicons name="download-outline" size={20} color={C.goldDark} />
                </View>
              </Card>
            ))}
            {!journey.documents.length && (
              <Empty text="Your travel confirmations will appear here." />
            )}
          </>
        ) : (
          <>
            <Heading>{tab === "Itinerary" ? "Day by day" : tab}</Heading>
            {bookings.map((b, i) => (
              <View key={b.id} style={{ gap: 8 }}>
                {(i === 0 || bookings[i - 1]?.day_date !== b.day_date) && (
                  <Eyebrow>{dateLabel(b.day_date, true)}</Eyebrow>
                )}
                <BookingCard booking={b} />
              </View>
            ))}
            {!bookings.length && (
              <Empty text="Your concierge is still curating this part of your journey." />
            )}
          </>
        )}
      </Section>
    </Screen>
  );
}
