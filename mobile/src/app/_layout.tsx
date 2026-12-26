import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PortalProvider } from "../lib/portal";
export default function Layout() {
  return (
    <PortalProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="journey/[id]" />
      </Stack>
    </PortalProvider>
  );
}
