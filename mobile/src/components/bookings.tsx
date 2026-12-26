import { Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Body, C, Card, Eyebrow, Photo, styles } from "./ui";
import { categoryNames, dateLabel, timeLabel, type Booking } from "../lib/model";
const icons: Record<Booking["category"], React.ComponentProps<typeof Ionicons>["name"]> = {
  flight: "airplane-outline",
  accommodation: "bed-outline",
  excursion: "boat-outline",
  transfer: "car-outline",
  car_rental: "car-sport-outline",
  chauffeur: "car-outline",
  dining: "restaurant-outline",
  other: "sparkles-outline",
};
export function BookingCard({ booking: b, journey }: { booking: Booking; journey?: string }) {
  return (
    <Card>
      {b.image_url && <Photo url={b.image_url} height={135} />}
      <View style={{ padding: 16, gap: 10 }}>
        <View style={styles.row}>
          <View style={{ backgroundColor: "#F5ECD9", padding: 12, borderRadius: 4 }}>
            <Ionicons name={icons[b.category]} size={22} color={C.goldDark} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Eyebrow>{categoryNames[b.category]}</Eyebrow>
            <Text style={{ fontSize: 18, fontWeight: "600", color: C.navy }}>{b.title}</Text>
            {journey && <Body style={{ fontSize: 12 }}>{journey}</Body>}
          </View>
        </View>
        <Text style={{ color: C.navy, fontWeight: "600" }}>
          {dateLabel(b.day_date, true)} · {timeLabel(b.start_time)}
          {b.end_time ? " – " + timeLabel(b.end_time) : ""}
        </Text>
        {b.location && <Body>{b.location}</Body>}
        {b.description && <Body>{b.description}</Body>}
        {b.meeting_point && <Info label="Meeting point" value={b.meeting_point} />}
        {b.provider && <Info label="Service provider" value={b.provider} />}
        {b.confirmation_code && <Info label="Confirmation" value={b.confirmation_code} />}
        {b.instructions && <Info label="Instructions" value={b.instructions} />}
      </View>
    </Card>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 3 }}>
      <Text style={{ color: C.goldDark, fontSize: 12, fontWeight: "600" }}>{label}</Text>
      <Text style={{ color: C.navy, fontSize: 14, lineHeight: 19 }}>{value}</Text>
    </View>
  );
}
