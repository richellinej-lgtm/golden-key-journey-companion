import { Redirect, Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePortal } from "../../lib/portal";
import { C } from "../../components/ui";
export default function TabLayout() {
  const p = usePortal();
  if (!p.ready) return null;
  if (!p.session && !p.demo) return <Redirect href="/sign-in" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: C.navy, borderTopColor: C.deep },
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: "#D2D7DE",
        tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Journeys",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="compass-outline"
              size={size}
              color={typeof color === "string" ? color : C.gold}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="calendar-outline"
              size={size}
              color={typeof color === "string" ? color : C.gold}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="experiences"
        options={{
          title: "Experiences",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="sparkles-outline"
              size={size}
              color={typeof color === "string" ? color : C.gold}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="concierge"
        options={{
          title: "Concierge",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="chatbubble-outline"
              size={size}
              color={typeof color === "string" ? color : C.gold}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-circle-outline"
              size={size}
              color={typeof color === "string" ? color : C.gold}
            />
          ),
        }}
      />
    </Tabs>
  );
}
