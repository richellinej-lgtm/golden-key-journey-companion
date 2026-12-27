import { Alert } from "react-native";
import { usePortal } from "../lib/portal";
import { conciergeLink } from "../lib/concierge-contact";
import { Button, openHttps } from "./ui";

export function ConciergeButton({
  phone,
  title = "WhatsApp Golden Key Concierge",
  outline = true,
}: { phone?: string | null; title?: string; outline?: boolean }) {
  const { demo } = usePortal();
  return (
    <Button
      title={title}
      icon="logo-whatsapp"
      outline={outline}
      onPress={() => {
        if (demo) {
          Alert.alert("Demo mode", "No message will be sent from this fictional journey.");
          return;
        }
        void openHttps(conciergeLink(phone)).catch(() => Alert.alert("Unable to open WhatsApp."));
      }}
    />
  );
}
