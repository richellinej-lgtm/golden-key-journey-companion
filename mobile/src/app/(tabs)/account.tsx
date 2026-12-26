import { Alert, Text, View } from "react-native";
import { router } from "expo-router";
import { usePortal } from "../../lib/portal";
import {
  Body,
  Button,
  C,
  Card,
  Eyebrow,
  Heading,
  Screen,
  Section,
  openHttps,
} from "../../components/ui";
export default function Account() {
  const p = usePortal();
  return (
    <Screen refreshable={false}>
      <Section>
        <Eyebrow>Private client</Eyebrow>
        <Heading>My account</Heading>
        <Card>
          <View style={{ padding: 20, gap: 8 }}>
            <Text style={{ fontSize: 21, color: C.navy, fontWeight: "600" }}>
              {p.data?.name ?? "Private client"}
            </Text>
            <Body>{p.data?.email ?? p.session?.user.email ?? ""}</Body>
            {p.demo && <Body>Fictional demonstration account.</Body>}
          </View>
        </Card>
        <Button
          title="Privacy policy"
          outline
          icon="shield-checkmark-outline"
          onPress={() =>
            void openHttps("https://goldenkeyjourney.com/privacy").catch(() =>
              Alert.alert("Unable to open privacy policy."),
            )
          }
        />
        <Button
          title={p.demo ? "Exit demo" : "Sign out"}
          icon="log-out-outline"
          onPress={() =>
            void p
              .signOut()
              .then(() => router.replace("/sign-in"))
              .catch(() => Alert.alert("Could not sign out. Please retry."))
          }
        />
      </Section>
    </Screen>
  );
}
