import { Alert, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePortal } from "../../lib/portal";
import { daysUntil, dateLabel, formatMoney, localDate } from "../../lib/model";
import { ConciergeButton } from "../../components/concierge-button";
import { isExternalHttpsLink } from "../../lib/payment-access";
import {
  Body,
  Button,
  C,
  Card,
  DataGate,
  Empty,
  Eyebrow,
  GoldButton,
  Heading,
  Hero,
  Photo,
  Screen,
  Section,
  serif,
  openHttps,
} from "../../components/ui";
export default function Journeys() {
  const { data } = usePortal();
  const trips = data?.journeys ?? [];
  const upcoming = trips.filter((t) => !t.end_date || t.end_date >= localDate());
  const past = trips.filter((t) => t.end_date && t.end_date < localDate());
  const next = upcoming[0];
  const countdown = daysUntil(next?.start_date ?? null);
  const open = (id: string) => router.push({ pathname: "/journey/[id]", params: { id } });
  return (
    <Screen>
      <DataGate>
        {next ? (
          <Hero url={next.cover_image_url} height={390}>
            <Eyebrow light>Good to see you, {data?.name.split(" ")[0]}</Eyebrow>
            <Heading light style={{ fontSize: 39, lineHeight: 44 }}>
              {next.title}
            </Heading>
            <Body light>
              {next.destination} · {dateLabel(next.start_date)} – {dateLabel(next.end_date)}
            </Body>
            <View
              style={{ flexDirection: "row", gap: 12, alignItems: "center", marginVertical: 8 }}
            >
              <Text style={{ fontSize: 54, fontFamily: serif, color: C.gold }}>
                {countdown !== null && countdown > 0 ? countdown : "✦"}
              </Text>
              <Eyebrow light>
                {countdown !== null && countdown > 0 ? "Days until departure" : "Your journey"}
              </Eyebrow>
            </View>
            <GoldButton title="View itinerary" onPress={() => open(next.id)} />
          </Hero>
        ) : (
          <Section>
            <Heading>Welcome, {data?.name.split(" ")[0]}</Heading>
            <Empty text="Your concierge is preparing your next journey." />
            {!data?.lockedJourneys.length && <ConciergeButton />}
          </Section>
        )}
        <Section>
          <View>
            <Eyebrow>Your reservations</Eyebrow>
            <Heading>Upcoming journeys</Heading>
          </View>
          {upcoming.map((t) => (
            <Card key={t.id} onPress={() => open(t.id)}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{ width: 100 }}>
                  <Photo url={t.cover_image_url} height={110} />
                </View>
                <View style={{ padding: 13, gap: 5, flex: 1 }}>
                  <Eyebrow>{t.destination}</Eyebrow>
                  <Text style={{ fontSize: 17, fontWeight: "600", color: C.navy }}>{t.title}</Text>
                  <Body style={{ fontSize: 12 }}>{dateLabel(t.start_date)}</Body>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={C.goldDark}
                  style={{ marginRight: 12 }}
                />
              </View>
            </Card>
          ))}
          {!upcoming.length && <Empty text="No upcoming journeys." />}
        </Section>
        {!!data?.lockedJourneys.length && (
          <Section>
            <Heading>Awaiting confirmation</Heading>
            {data.lockedJourneys.map((t) => (
              <Card key={`${t.trip_id}-${t.currency}`}>
                <View style={{ padding: 18, gap: 9 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                    <Ionicons name="lock-closed-outline" size={17} color={C.goldDark} />
                    <Eyebrow>Private journey · Locked</Eyebrow>
                  </View>
                  <Heading style={{ fontSize: 25 }}>{t.title}</Heading>
                  <Body>{t.destination} · {dateLabel(t.start_date)} – {dateLabel(t.end_date)}</Body>
                  {Number(t.amount_due) > 0 && t.currency ? <>
                    <Body>Verified payment: {formatMoney(Number(t.amount_verified), t.currency)} of {formatMoney(Number(t.amount_due), t.currency)}</Body>
                    <Body>Deposit still needed: {formatMoney(Number(t.deposit_needed), t.currency)}</Body>
                  </> : <Body>Your concierge is preparing your invoice.</Body>}
                  <Body>Your itinerary becomes available once your concierge verifies payment or grants access.</Body>
                  {t.payment_link && isExternalHttpsLink(t.payment_link) ? (
                    <Button title="Open secure payment link" icon="open-outline" onPress={() => void openHttps(t.payment_link!).catch(() => Alert.alert("Payment link unavailable", "Please contact your concierge."))} />
                  ) : <Body style={{ fontSize: 13 }}>Contact your concierge for payment instructions.</Body>}
                  <ConciergeButton />
                </View>
              </Card>
            ))}
          </Section>
        )}
        {past.length > 0 && (
          <Section>
            <Heading>Past journeys</Heading>
            {past.map((t) => (
              <Card key={t.id} onPress={() => open(t.id)}>
                <Photo url={t.cover_image_url} height={170} />
                <View style={{ padding: 16, gap: 6 }}>
                  <Eyebrow>{t.destination}</Eyebrow>
                  <Heading style={{ fontSize: 24, lineHeight: 30 }}>{t.title}</Heading>
                  <Body>
                    {dateLabel(t.start_date)} – {dateLabel(t.end_date)}
                  </Body>
                </View>
              </Card>
            ))}
          </Section>
        )}
      </DataGate>
    </Screen>
  );
}
