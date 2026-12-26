import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { usePortal } from "../../lib/portal";
import { dateLabel, localDate, sortedBookings, categoryNames, type Booking } from "../../lib/model";
import { Body, C, DataGate, Empty, Eyebrow, Heading, Screen, Section } from "../../components/ui";
import { BookingCard } from "../../components/bookings";
export default function Bookings() {
  const { data } = usePortal();
  const [filter, setFilter] = useState<"upcoming" | "all" | "past">("upcoming");
  const items =
    data?.journeys.flatMap((t) => t.bookings.map((b) => ({ ...b, journey: t.title }))) ?? [];
  const list = sortedBookings(items).filter(
    (b) =>
      filter === "all" ||
      (filter === "upcoming"
        ? !b.day_date || b.day_date >= localDate()
        : !!b.day_date && b.day_date < localDate()),
  );
  return (
    <Screen>
      <DataGate>
        <Section>
          <Eyebrow>At a glance</Eyebrow>
          <Heading>My bookings</Heading>
          <Body>Your reservations and local destination times, all in one place.</Body>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["upcoming", "all", "past"] as const).map((f) => (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === f }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderWidth: 1,
                  borderColor: C.line,
                  backgroundColor: filter === f ? C.navy : C.paper,
                  borderRadius: 2,
                }}
              >
                <Text
                  style={{
                    textTransform: "capitalize",
                    color: filter === f ? C.ivory : C.navy,
                    fontWeight: "600",
                  }}
                >
                  {f}
                </Text>
              </Pressable>
            ))}
          </View>
          {!list.length && <Empty text="No bookings to display." />}
          {list.map((b, i) => (
            <View style={{ gap: 10 }} key={b.id}>
              {(i === 0 || list[i - 1]?.day_date !== b.day_date) && (
                <Heading style={{ fontSize: 23, lineHeight: 28, marginTop: 6 }}>
                  {dateLabel(b.day_date, true)}
                </Heading>
              )}
              <BookingCard booking={b} journey={items.find((x) => x.id === b.id)?.journey} />
            </View>
          ))}
        </Section>
      </DataGate>
    </Screen>
  );
}
