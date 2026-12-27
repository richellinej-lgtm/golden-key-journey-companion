import { Alert, View } from "react-native";
import { ConciergeButton } from "../../components/concierge-button";
import { usePortal } from "../../lib/portal";
import {
  Body,
  Button,
  C,
  Card,
  DataGate,
  Eyebrow,
  Heading,
  Hero,
  Screen,
  Section,
  openHttps,
} from "../../components/ui";
export default function Concierge() {
  const p = usePortal();
  const trip = p.data?.journeys.find((t) => t.concierge_whatsapp);

  return (
    <Screen>
      <DataGate>
        <Hero url="/images/dining.jpg" height={260}>
          <Eyebrow light>A personal touch</Eyebrow>
          <Heading light>Your concierge</Heading>
          <Body light>One key. Endless experiences.</Body>
        </Hero>
        <Section>
          <Heading>We're here for your journey.</Heading>
          <Card>
            <View style={{ padding: 20, gap: 14 }}>
              <Eyebrow>Golden Key Concierge</Eyebrow>
              <Body>
                Need to update a pickup, ask about a reservation, or arrange something special? Your
                concierge is just a message away.
              </Body>
              <ConciergeButton phone={trip?.concierge_whatsapp} title="Contact via WhatsApp" outline={false} />
            </View>
          </Card>
          <Button
            title="Visit Golden Key Journey"
            outline
            icon="open-outline"
            onPress={() =>
              void openHttps("https://goldenkeyjourney.com").catch(() =>
                Alert.alert("Unable to open the website."),
              )
            }
          />
        </Section>
      </DataGate>
    </Screen>
  );
}
