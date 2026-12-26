import { useCallback, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  ImageBackground,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type TextStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { usePortal } from "../lib/portal";
import { signedFile } from "../lib/backend";
import { isExternalHttpsLink } from "../lib/payment-access";
import { isSyncTestOnly } from "../lib/security-policy";
export const C = {
  navy: "#10213C",
  deep: "#0C1830",
  gold: "#D9B66E",
  goldDark: "#8C632B",
  ivory: "#FAF7EF",
  paper: "#FFFFFF",
  muted: "#6B707A",
  line: "#E4DED1",
  green: "#37644D",
};
export const serif =
  Platform.OS === "ios" ? "Georgia" : Platform.OS === "android" ? "serif" : "Georgia";
const img: Record<string, ImageSourcePropType> = {
  "sxm-bay.jpg": require("../../assets/journeys/sxm-bay.jpg"),
  "villa.jpg": require("../../assets/journeys/villa.jpg"),
  "catamaran.jpg": require("../../assets/journeys/catamaran.jpg"),
  "dining.jpg": require("../../assets/journeys/dining.jpg"),
  "amalfi.jpg": require("../../assets/journeys/amalfi.jpg"),
  "kyoto.jpg": require("../../assets/journeys/kyoto.jpg"),
};
export function usePhoto(url: string | null | undefined) {
  const [remote, setRemote] = useState<{ path: string; uri: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => {
    setRemote(null);
    setFailed(false);
    if (!url?.startsWith("private:")) return;
    const path = url.slice(8);
    let active = true;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      ++generation;
      if (timer) clearTimeout(timer);
      setRemote(null);
    };
    const renew = async () => {
      const g = ++generation;
      if (timer) clearTimeout(timer);
      try {
        const uri = await signedFile(path, "image");
        if (!active || g !== generation) return;
        setRemote({ path, uri });
        setFailed(false);
        timer = setTimeout(() => void renew(), 240000);
      } catch {
        if (active && g === generation) setRemote(null);
      }
    };
    if (AppState.currentState !== "background") void renew();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void renew();
      else stop();
    });
    return () => {
      active = false;
      stop();
      sub.remove();
    };
  }, [url]));
  const asset = url?.startsWith("/images/") ? img[url.split("/").pop() ?? ""] : null;
  const source: ImageSourcePropType = failed
    ? img["sxm-bay.jpg"]!
    : (asset ??
      (remote && remote.path === url?.slice(8)
        ? { uri: remote.uri }
        : url && isExternalHttpsLink(url)
          ? { uri: url }
          : img["sxm-bay.jpg"]!));
  return { source, onError: () => setFailed(true) };
}
export function Photo({ url, height = 180 }: { url: string | null | undefined; height?: number }) {
  const photo = usePhoto(url);
  return <Image {...photo} style={{ width: "100%", height }} resizeMode="cover" />;
}
export function Hero({
  url,
  children,
  height = 350,
}: {
  url: string | null | undefined;
  children: ReactNode;
  height?: number;
}) {
  const photo = usePhoto(url);
  return (
    <ImageBackground
      {...photo}
      resizeMode="cover"
      style={{ minHeight: height, justifyContent: "flex-end" }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: "rgba(8,21,42,0.43)",
        }}
      />
      <View style={{ padding: 24, gap: 10 }}>{children}</View>
    </ImageBackground>
  );
}
export function Brand({ back = false }: { back?: boolean }) {
  return (
    <View style={styles.brand}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))}
          style={{ padding: 8 }}
        >
          <Ionicons name="chevron-back" color={C.ivory} size={22} />
        </Pressable>
      )}
      <Image
        source={require("../../assets/brand-logo.jpg")}
        style={{ width: 42, height: 42, borderRadius: 21 }}
        resizeMode="cover"
      />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: serif, color: C.gold, fontSize: 22 }}>Golden Key Privé</Text>
        <Text style={{ fontSize: 9, letterSpacing: 2, color: C.ivory, marginTop: 3 }}>
          BY GOLDEN KEY CONCIERGE
        </Text>
      </View>
    </View>
  );
}
export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 2.2,
        color: light ? C.gold : C.goldDark,
        textTransform: "uppercase",
      }}
    >
      {children}
    </Text>
  );
}
export function Heading({
  children,
  light = false,
  style,
}: {
  children: ReactNode;
  light?: boolean;
  style?: TextStyle;
}) {
  return (
    <Text
      style={[
        {
          fontFamily: serif,
          color: light ? C.ivory : C.navy,
          fontSize: 31,
          lineHeight: 38,
          fontWeight: "400",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Body({
  children,
  light = false,
  style,
}: {
  children: ReactNode;
  light?: boolean;
  style?: TextStyle;
}) {
  return (
    <Text style={[{ fontSize: 15, lineHeight: 22, color: light ? C.ivory : C.muted }, style]}>
      {children}
    </Text>
  );
}
export function Button({
  title,
  onPress,
  outline = false,
  disabled = false,
  icon,
}: {
  title: string;
  onPress: () => void;
  outline?: boolean;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        outline
          ? { backgroundColor: "transparent", borderWidth: 1, borderColor: C.goldDark }
          : { backgroundColor: C.navy },
        (pressed || disabled) && { opacity: 0.55 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={outline ? C.navy : C.gold} />}
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          color: outline ? C.navy : C.ivory,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function GoldButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: C.gold, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={{ fontSize: 14, color: C.deep, fontWeight: "700" }}>{title}</Text>
      <Ionicons name="arrow-forward" size={18} color={C.deep} />
    </Pressable>
  );
}
export function Section({ children }: { children: ReactNode }) {
  return <View style={{ paddingHorizontal: 20, paddingVertical: 18, gap: 14 }}>{children}</View>;
}
export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.75 : 1 }]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={styles.card}>{children}</View>
  );
}
export function Screen({
  children,
  back = false,
  refreshable = true,
}: {
  children: ReactNode;
  back?: boolean;
  refreshable?: boolean;
}) {
  const p = usePortal();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: C.navy }}>
      <Brand back={back} />
      {isSyncTestOnly && (
        <Text style={{ textAlign: "center", padding: 6, backgroundColor: "#EAE0C7", color: C.navy, fontSize: 11 }}>
          INTERNAL TEST · PRIVATE REFRESH SIGNAL
        </Text>
      )}
      {p.demo && (
        <Text
          style={{
            textAlign: "center",
            padding: 6,
            backgroundColor: "#EAE0C7",
            color: C.navy,
            fontSize: 11,
            letterSpacing: 1,
          }}
        >
          DEMO · FICTIONAL BOOKINGS
        </Text>
      )}
      <ScrollView
        style={{ flex: 1, backgroundColor: C.ivory }}
        contentContainerStyle={{ paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          refreshable && !p.demo ? (
            <RefreshControl
              refreshing={p.loading}
              onRefresh={() => void p.refresh()}
              tintColor={C.goldDark}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Empty({ text }: { text: string }) {
  return (
    <View style={{ padding: 25, borderColor: C.line, borderWidth: 1, backgroundColor: C.paper }}>
      <Body style={{ textAlign: "center" }}>{text}</Body>
    </View>
  );
}
export function DataGate({ children }: { children: ReactNode }) {
  const p = usePortal();
  if (p.error)
    return (
      <Section>
        <Heading>Unable to open your journey</Heading>
        <Body>{p.error}</Body>
        <Button title="Try again" onPress={() => void p.refresh()} />
      </Section>
    );
  if (!p.data)
    return (
      <Section>
        <ActivityIndicator size="large" color={C.goldDark} />
        <Body style={{ textAlign: "center" }}>Preparing your private portal…</Body>
      </Section>
    );
  return <>{children}</>;
}
export async function openHttps(url: string) {
  if (!isExternalHttpsLink(url)) throw new Error("The link is not available.");
  await Linking.openURL(url);
}
export const styles = StyleSheet.create({
  brand: {
    backgroundColor: C.navy,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  button: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderRadius: 3,
  },
  card: {
    backgroundColor: C.paper,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 3,
    overflow: "hidden",
  },
  input: {
    padding: 13,
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.paper,
    color: C.navy,
    borderRadius: 3,
    fontSize: 15,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  divider: { height: 1, backgroundColor: C.line },
});
